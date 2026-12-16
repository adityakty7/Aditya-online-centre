import fs from 'node:fs';
const origin='https://aditya-online-centre-jk87.vercel.app';
const encode=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
async function fetchServices() {
  const config=JSON.parse(fs.readFileSync('firebase-applet-config.json'));
  const url='https://firestore.googleapis.com/v1/projects/'+config.projectId+'/databases/'+config.firestoreDatabaseId+'/documents:runQuery';
  const response=await fetch(url,{method:'POST',signal:AbortSignal.timeout(8000),headers:{'Content-Type':'application/json'},body:JSON.stringify({structuredQuery:{
    from:[{collectionId:'services'}],where:{fieldFilter:{field:{fieldPath:'isActive'},op:'EQUAL',value:{booleanValue:true}}},
    select:{fields:['id','titleEn','titleHi'].map(fieldPath=>({fieldPath}))}
  }})});
  if(!response.ok)throw Error('Catalog unavailable');
  return (await response.json()).filter(row=>row.document).map(row=>Object.fromEntries(Object.entries(row.document.fields).map(([k,v])=>[k,v.stringValue])));
}
function render(items){
  const pages=[['/','Home'],['/?view=services','Browse services'],['/?view=contact','Contact'],['/?view=privacy','Privacy'],['/?view=terms','Terms and refunds']];
  const services=items.filter(s=>s.id&&s.titleEn).sort((a,b)=>a.titleEn.localeCompare(b.titleEn)).map(s=>['/?view=service-detail&service='+encodeURIComponent(s.id),s.titleEn+' · '+(s.titleHi||'')]);
  const list=arr=>arr.map(([path,label])=>'<li><a href="'+encode(path)+'">'+encode(label)+'</a></li>').join('\n');
  const urls=[...pages,['/sitemap.html'],...services].map(([path])=>'  <url><loc>'+encode(origin+path)+'</loc></url>');
  fs.writeFileSync('public/sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+urls.join('\n')+'\n</urlset>\n');
  fs.writeFileSync('public/sitemap.html',`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>HTML Sitemap — Aditya Online Centre</title>
<style>body{margin:3rem auto;max-width:65rem;padding:0 1rem;font:1rem/1.5 system-ui;color:#13243c;background:#fffaf3}ul{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,18rem),1fr));padding:0;gap:.6rem;list-style:none}a{display:block;padding:1rem;background:white;border:1px solid #ded8cb;border-radius:.8rem;color:#143b63}a:hover{border-color:#cb4318}</style>
<main><h1>Aditya Online Centre</h1><ul>${list(pages)}</ul><h2>Services · सेवाएँ (${services.length})</h2><ul>${list(services)}</ul></main></html>\n`);
  console.log('Sitemap updated',services.length);
}
try{render(await fetchServices())}catch(err){console.warn('Using checked-in sitemap',err.message)}
