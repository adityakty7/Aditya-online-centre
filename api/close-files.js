// Single-order, owner-initiated cleanup after customer handoff. Never run on a schedule.
import {initializeApp,getApps,cert} from 'firebase-admin/app';
import {getFirestore,FieldValue} from 'firebase-admin/firestore';
import {getAuth} from 'firebase-admin/auth';
import {removalPlan} from './_retention.js';

const projectId='gen-lang-client-0774506168';
const database='ai-studio-adityaonlinecent-66ac6c85-22d9-4621-97c1-ac4ad93118d4';
function instance(){
  const current=getApps().find(app=>app.name==='cleanup');
  if(current)return current;
  const encoded=process.env.FIREBASE_SERVICE_ACCOUNT_B64;
  const account=JSON.parse(encoded?Buffer.from(encoded,'base64').toString('utf8'):process.env.FIREBASE_SERVICE_ACCOUNT||'{}');
  if(account.project_id!==projectId)throw Error('Not configured');
  return initializeApp({credential:cert(account),projectId},'cleanup');
}
export default async function handler(req,res){
  res.setHeader('Cache-Control','no-store');
  if(req.method!=='POST')return res.status(405).end();
  const token=/^Bearer (\S+)$/.exec(req.headers.authorization||'')?.[1];
  if(!token)return res.status(401).end();
  const {orderId,confirmedId,applicationComplete,keepSupportingFiles}=req.body||{};
  if(typeof orderId!=='string'||!/^AOC-\d{8}-[A-Z0-9]{4}$/.test(orderId)||
    confirmedId!==orderId||applicationComplete!==true||typeof keepSupportingFiles!=='boolean')return res.status(400).end();
  let app;
  try{app=instance()}catch{return res.status(503).end()}
  let actor;
  try{actor=await getAuth(app).verifyIdToken(token,true)}catch{return res.status(401).end()}
  if(actor.email_verified!==true||actor.email!=='adityakty77@gmail.com')return res.status(403).end();
  try{
    const db=getFirestore(app,database);
    const ref=db.collection('orders').doc(orderId);
    const count=await db.runTransaction(async tx=>{
      const order=(await tx.get(ref)).data();
      if(!order||order.orderNumber!==orderId||!order.customerId)throw Error('Order mismatch');
      const history=ref.collection('history');
      const events=await tx.get(history.select('actorRole','actorUid','note'));
      const files=await tx.get(ref.collection('files').select('fileCategory','orderId','customerId','documentTypeId'));
      const {remove,retain}=removalPlan(order,events.docs.map(d=>d.data()),files.docs.map(d=>({...d.data(),ref:d.ref})));
      if(retain!==keepSupportingFiles)throw Error('Permission changed');
      if(!remove.length&&!order.voiceNoteDataUrl)return 0;
      for(const f of remove)tx.delete(f.ref);
      const remaining=files.docs.filter(f=>f.get('fileCategory')==='customer_document'&&!remove.some(r=>r.ref.id===f.id));
      tx.update(ref,{voiceNoteDataUrl:FieldValue.delete(),uploadedFileCount:remaining.length,hasDeliverable:false,updatedAt:FieldValue.serverTimestamp()});
      const log=history.doc();
      tx.create(log,{historyId:log.id,orderId,customerId:order.customerId,status:order.status,
        note:retain?'Files cleared after completion. Reusable supporting documents retained with permission.':'Application files removed after closure.',
        actorUid:actor.uid,actorRole:'admin',actorName:'Aditya Online Centre',createdAt:FieldValue.serverTimestamp()});
      return remove.length;
    });
    return res.status(200).json({count});
  }catch{return res.status(409).end()}
}
