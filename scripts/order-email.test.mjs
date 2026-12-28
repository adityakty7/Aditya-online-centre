import assert from 'node:assert/strict';
import {createTransport} from 'nodemailer';
import {orderEmail} from '../api/_orderEmail.js';

const actor={uid:'buyer',verifiedEmail:'buyer@example.org'};
const id='AOC-20261228-TEST';
const order={customerId:actor.uid,customerEmail:actor.verifiedEmail,orderNumber:id,
  status:'Submitted',createdAt:{toMillis:()=>Date.now()},customerName:'PRIVATE',customerPhone:'1234567890'};
const rows=new Map([['orders/'+id,order]]);
const db={
  doc:path=>({path,update:async patch=>Object.assign(rows.get(path),patch)}),
  runTransaction:fn=>fn({
    get:async ref=>({data:()=>rows.get(ref.path)}),
    create:(ref,data)=>{assert(!rows.has(ref.path));rows.set(ref.path,data)},
    set:(ref,data)=>rows.set(ref.path,data),
  }),
};
const sent=[];
async function send(msg){
  const wire=await createTransport({streamTransport:true,buffer:true}).sendMail(msg);
  assert.deepEqual(wire.envelope.to,[actor.verifiedEmail]);
  sent.push(msg);
  return true;
}
const body={id,lang:'hi',to:'other@example.org',subject:'injected'};
for (const bad of [{...actor,uid:'other'},{...actor,verifiedEmail:body.to},null])
  assert.equal(await orderEmail(db,bad,body,send),'unavailable');
assert.equal(await orderEmail(db,actor,{id:'../wrong'},send),'unavailable');
assert.equal(sent.length,0);
for(let i=0;i<2;i++)assert.equal(await orderEmail(db,actor,body,send),'accepted');
assert.equal(sent.length,1);
assert(sent[0].html.includes(id)&&sent[0].text.includes('ऑर्डर'));
assert(!/injected|PRIVATE|1234567890/.test(JSON.stringify(sent)));
const second='AOC-20261228-FAIL';
rows.set('orders/'+second,{...order,orderNumber:second});
assert.equal(await orderEmail(db,actor,{id:second},async()=>{throw Error()}),'unavailable');
assert.equal(await orderEmail(db,actor,{id:second},send),'unavailable');
assert.equal(sent.length,1);
assert.equal(rows.get('orderEmailNotices/'+second).state,'unknown');
console.log('PASS verified order email, MIME, privacy, duplicate and ambiguous failure');
