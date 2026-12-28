import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {preparation} from '../src/data/preparation.ts';
import {rates,publicService,needsQuote,label} from '../api/_pricing.js';
import {withBiharServices} from '../src/data/biharServices.ts';
import {serviceOrderUrl} from '../src/utils/rules.ts';
import {enquiries} from '../src/data/studioServices.ts';
import {syncTotals} from './release-prices.mjs';

const rows = withBiharServices(JSON.parse(readFileSync('scripts/public-catalogue.json')));
assert.deepEqual(new Set(rows.map(s=>s.id)), new Set(Object.keys(rates)));
assert.equal(rows.length,62);
assert.deepEqual(new Set(Object.keys(preparation)),new Set(Object.keys(rates)));
for(const [en,hi] of Object.values(preparation))assert(en.length>20 && /[अ-ह]/.test(hi));
assert.equal(enquiries.length,6);
for(const item of rows) {
  const row=publicService(item);
  const rate=rates[row.id];
  assert.deepEqual(publicService(row),row);
  assert.doesNotMatch(row.instructionsEn || '',/fees.*are separate/i);
  assert.doesNotMatch(row.instructionsHi || '',/सरकारी शुल्क अलग/);
  for(const en of [true,false]){
    const url=new URL(serviceOrderUrl(row,en));
    if(rate.portal){assert.equal(url.href,rate.portal);continue;}
    assert.equal(url.pathname,'/916206800799');
    if(needsQuote(row.id))assert.doesNotMatch(url.searchParams.get('text'),/₹\d+/);
    else assert.ok(url.searchParams.get('text').includes('₹'+row.priceInr));
    if(rate.quote)assert.doesNotMatch(label(row,en),/₹/);
    for(const [index,choice] of (rate.choices||[]).entries()){
      const msg=new URL(serviceOrderUrl(row,en,index)).searchParams.get('text');
      assert.ok(msg.includes(choice[en?0:1])&&msg.includes('₹'+choice[2]));
      assert.equal(msg.match(/₹/g).length,1);
    }
  }
}
assert.deepEqual(rates['srv-pan-new-provider'].choices.map(c=>c[2]),[156,121]);
assert.deepEqual(rates['srv-central-rti-drafting'].choices.map(c=>c[2]),[70,60]);
assert.equal(rates['srv-fssai-new'].choices[0][2],199);
const writes = [];
let exists=false,conflict=true;
const tx={get:async()=>({exists}),getAll:async(...refs)=>refs.map((ref,i)=>{
  const id=ref.split('/')[1];
  return {ref,data:()=>({id,isActive:true,priceInr:conflict&&!i?10001:rates[id].previous})};
}),update:(ref,data)=>writes.push({ref,data}),create:()=>{exists=true}};
const db={doc:r=>r,runTransaction:fn=>fn(tx)};
await assert.rejects(syncTotals(db),/conflict/);
assert.equal(writes.length,0);
conflict=false;
assert.equal(await syncTotals(db),15);
assert.equal(await syncTotals(db),'already applied');
assert.equal(writes.length,15);
for(const {ref,data} of writes){
  assert.match(ref,/^services\/srv-/);
  assert.deepEqual(Object.keys(data),['priceInr','updatedAt']);
  assert.equal(data.priceInr,rates[ref.slice(9)].total);
}
console.log('Price checks passed for 62 services, option totals, links and guarded migration.');

{
 const {mapServiceDoc}=await import('../api/whatsapp-webhook.js')
 const {getServiceDocumentRequirements}=await import('../src/utils/rules.ts')
 const {saathi}=await import('../api/_saathi.js')
 const {readFileSync,existsSync}=await import('node:fs')
 const rows=withBiharServices(JSON.parse(readFileSync('scripts/public-catalogue.json'))).filter(s=>s.isActive!==false)
 const services=rows.map(d=>mapServiceDoc(d.id,d))
 const fields=d=>[d.labelEn,d.required]
 for(const [i,row] of rows.entries()){
 assert.deepEqual(services[i].docs.map(fields),getServiceDocumentRequirements(row).map(fields),row.id)
 for(const lang of ['en','hi','mix']){
 const {replies:[m]}=await saathi({}, {stage:'menu',lang},{selectId:row.id},'demo','',{services})
 assert(existsSync('public/saathi/'+m.art+'.jpg'))
 assert(m.text.includes('https://adityaonlinecentre.dpdns.org'))
 assert(m.text.length<=1024)
 if(row.id==='srv-bihar-caste-certificate')assert.match(m.text,/III/)
 }
 }
 console.log('PASS: WhatsApp and web document lists agree for '+rows.length+' services, three languages and category art')
}
