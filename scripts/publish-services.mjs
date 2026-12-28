// Only the named main release provisions missing records. Never replace owner edits.
import {pathToFileURL} from 'node:url';
import {getFirestore,FieldValue} from 'firebase-admin/firestore';
import * as admin from 'firebase-admin/app';
import {database,service} from '../api/_firebase.js';
import {biharServices} from '../src/data/biharServices.ts';
import {rates} from '../api/_pricing.js';
import {sanitizeService} from './catalogue-server.mjs';

export async function publishServices(db) {
  const marker=db.doc('catalogueReleases/online62-v1');
  const ids=new Set(biharServices.map(s=>s.id));
  if(ids.size!==22 || ![...ids].every(id=>rates[id]))throw Error('Unexpected catalogue');
  return db.runTransaction(async tx=>{
    if((await tx.get(marker)).exists)return 'already applied';
    const docs=await tx.getAll(...biharServices.map(s=>db.doc('services/'+s.id)));
    const created=[];
    for(const [index,s] of biharServices.entries()){
      if(docs[index].exists)continue;
      sanitizeService({...s,documentId:s.id});
      if(rates[s.id].total!==undefined&&rates[s.id].total!==s.priceInr)throw Error('Unexpected fee');
      tx.create(docs[index].ref,{...s,updatedAt:FieldValue.serverTimestamp()});
      created.push(s.id);
    }
    tx.create(marker,{created,at:FieldValue.serverTimestamp()});
    return created.length;
  });
}
const env=process.env;
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url &&
   env.VERCEL==='1'&&env.VERCEL_ENV==='production'&&env.VERCEL_GIT_COMMIT_REF==='main'&&
   env.VERCEL_GIT_COMMIT_MESSAGE?.trim()==='Enable website checkout for all 62 services (online62-v1)'&&
   env.VERCEL_GIT_REPO_OWNER?.toLowerCase()==='adityakty7'&&env.VERCEL_GIT_REPO_SLUG?.toLowerCase()==='aditya-online-centre'){
  if(env.FIRESTORE_EMULATOR_HOST)throw Error('Unexpected emulator');
  const app=service(admin);
  if(!app)throw Error('Catalogue publisher requires configured Firebase Admin');
  try{console.log('New service records:',await publishServices(getFirestore(app,database)))}
  finally{await admin.deleteApp(app)}
}
