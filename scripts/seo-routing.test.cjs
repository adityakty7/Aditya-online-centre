// Run from the repo root with @vercel/routing-utils 6.6.6 available via NODE_PATH.
const assert=require('node:assert/strict'), fs=require('fs')
const {getTransformedRoutes}=require('@vercel/routing-utils')
const {error,routes}=getTransformedRoutes(require(process.cwd()+'/vercel.json'))
assert.equal(error,null)
const base='aditya-online-centre-jk87.vercel.app', hosts=[base,'adityaonlinecentre.dpdns.org','aditya-online-centre.vercel.app']
const paths=[...fs.readFileSync('public/sitemap.xml','utf8').matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>new URL(m[1]).pathname)
function select(host,path,query={},header=false){
  const check=({type,key,value})=>type==='host'?host===value:query[key]!==undefined&&(!value||new RegExp('^'+value+'$').test(query[key]))
  const r=routes.find(r=>(header?r.headers?.['X-Robots-Tag']:r.headers?.Location)&&new RegExp(r.src).test(path)&&(r.has||[]).every(check)&&!(r.missing||[]).some(check))
  return r&&(header?r.headers['X-Robots-Tag']:[r.status,path.replace(new RegExp(r.src),r.headers.Location)])
}
for(let host of hosts){
 for(let path of paths){
  let dest=host===base?path:'https://'+base+path
  assert.deepEqual(select(host,path),host===base?undefined:[308,dest])
  if(path!=='/')assert.deepEqual(select(host,path+'/'),[308,dest])
  for (const k of ['state','code','oobCode','view'])assert(!select(host,path,{[k]:'test'}))
  for (const view of ['order-form','dashboard','admin','track-order','order-confirmation']){
   if(path==='/'||path==='/hi'){
    assert.deepEqual(select(host,path,{view}),[307,path==='/'?'/app-shell':'/hi/app-shell'])
    if(path==='/hi')assert.deepEqual(select(host,path+'/',{view}),[307,'/hi/app-shell'])
   } else assert.equal(select(host,path,{view},true),'noindex, nofollow')
  }
 }
 for (let path of ['/app-shell','/hi/app-shell','/api/saathi','/api/whatsapp-webhook','/api/wa-file','/__/auth/handler','/assets/index.js','/sw.js','/tools','/hi/tools','/downloads/paper-studio']){
  for(const query of [{},{view:'order-form'}])assert(!select(host,path,query))
 }
}
console.log('OK transformed Vercel routes',paths.length,'paths x',hosts.length,'hosts, query exclusions, 5 private views, API/auth paths')
