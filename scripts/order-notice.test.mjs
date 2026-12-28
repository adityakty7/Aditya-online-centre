import assert from 'node:assert/strict';
import {initializeApp,deleteApp} from 'firebase-admin/app';
import {getFirestore} from 'firebase-admin/firestore';
import {mobile,notify} from '../api/_orderNotice.js';
import {processMessage,sendWhatsApp} from '../api/whatsapp-webhook.js';
assert.equal(mobile('+91 98765-43210'),'919876543210');
assert.equal(mobile('09876543210'),'919876543210');
assert.equal(mobile('12345'),null);
if (!process.env.FIRESTORE_EMULATOR_HOST) process.exit(0);
assert.equal(process.env.FIRESTORE_EMULATOR_HOST,'127.0.0.1:8787');
const app=initializeApp({projectId:'demo-centre'});
const db=getFirestore(app);
try {
  const id='AOC-20261228-X1Y2', to='919876543210', actor={uid:'mock-web-buyer'};
  const order={customerId:actor.uid,customerPhone:to,orderNumber:id,status:'Submitted',createdAt:new Date(),customerName:'PRIVATE'};
  const payload={id,consent:true,lang:'hi',to:'910000000000',text:'injected'};
  await db.doc('orders/'+id).set(order);
  const sent=[];
  const send=async (...args)=>{sent.push(args);return 200};
  const call=(args=payload,who=actor,env={})=>notify(db,who,args,send,env);
  assert.equal(await call(),'unavailable');
  await db.doc('whatsappSessions/'+to).set({lastInbound:Date.now(),stage:'collecting',registered:true});
  assert.equal(await call({...payload,consent:false}),'unavailable');
  assert.equal(await call(payload,{uid:'other'}),'unavailable');
  assert.equal(sent.length,0);
  await Promise.all([call(),call(),call()]);
  assert.equal(await call(),'accepted');
  assert.equal(sent.length,1);
  assert.equal(sent[0][0],to);
  assert(sent[0][1].includes(id)&&sent[0][1].includes('ऑर्डर'));
  assert(!/PRIVATE|injected/.test(sent[0][1]));
  const command={from:to,id:'testReceipt1',input:{text:'AOC RECEIPT '+id+' HI'},sentAt:Date.now()};
  const replies=await processMessage(db,command);
  assert.equal(replies[0][1],sent[0][1]);
  assert.deepEqual(await processMessage(db,command),[]);
  assert.equal((await db.doc('whatsappSessions/'+to).get()).data().stage,'collecting');
  const wrong=await processMessage(db,{...command,id:'testReceipt2',from:'919876543211'});
  assert(!wrong[0][1].includes(id));
  const next='AOC-20261228-X1Y3';
  await db.doc('orders/'+next).set({...order,orderNumber:next});
  await db.doc('whatsappSessions/'+to).set({lastInbound:Date.now()-86400000});
  assert.equal(await call({...payload,id:next}),'unavailable');
  assert.equal(await call({...payload,id:next},actor,{WHATSAPP_ORDER_TEMPLATE:'aoc_order_received'}),'accepted');
  const original=global.fetch;
  try {
    global.fetch=async (_,opts)=>{
      const message=JSON.parse(opts.body);
      assert.equal(message.type,'template');
      assert.equal(message.template.components[0].parameters[0].text,next);
      assert.equal(message.template.language.code,'hi');
      return {ok:true,status:200};
    };
    await sendWhatsApp(...sent[1]);
  } finally {global.fetch=original}
  console.log('PASS order notices: consent, ownership, window, concurrency, fallback, draft, template');
} finally {await deleteApp(app)}
