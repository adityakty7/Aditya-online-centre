import {createHash} from 'node:crypto';
import {site} from './_guide.js';

export const orderId = /^AOC-\d{8}-[A-Z0-9]{4}$/;
export function mobile(value) {
  const match = /^(?:\+?91|0)?([6-9]\d{9})$/.exec(String(value).replace(/[\s()-]/g,''));
  return match ? '91'+match[1] : null;
}
export function received(id,hi) {
  return 'Aditya Online Centre ✅\n' + (hi
    ? 'आपका ऑर्डर मिल गया है।\nऑर्डर आईडी: '+id+'\nयह भुगतान की रसीद नहीं है। स्थिति देखें: '
    : 'We received your order.\nOrder ID: '+id+'\nThis is not a payment receipt. Track your order: ') +
    site+'/?view=track-order';
}
const digest = s => createHash('sha256').update(s).digest('hex');

// The sender project rechecks the Firebase identity. No client-supplied text or destination.
export async function notify(db,actor,body,send,env=process.env) {
  const {id,consent,lang}=body;
  if (!actor?.uid || consent!==true || typeof id!=='string' || !orderId.test(id)) return 'unavailable';
  const marker=db.doc('webOrderNotices/'+id);
  const job=await db.runTransaction(async tx=>{
    const o=(await tx.get(db.doc('orders/'+id))).data();
    const now=Date.now(), created=o?.createdAt?.toMillis?.();
    if(!o || o.customerId!==actor.uid || o.orderNumber!==id || o.status!=='Submitted' ||
        !Number.isFinite(created) || created>now+30000 || now-created>900000) return null;
    const to=mobile(o.customerPhone);
    if(!to)return null;
    const previous=(await tx.get(marker)).data();
    if(previous)return {result:previous.state==='accepted'?'accepted':'unavailable'};
    const session=(await tx.get(db.doc('whatsappSessions/'+to))).data();
    if(session?.human)return null;
    const open=session?.lastInbound>now-85800000 && session.lastInbound<=now;
    const template=env.WHATSAPP_ORDER_TEMPLATE;
    if(!open && !/^[a-z0-9_]{1,128}$/.test(template||''))return null;
    const limits=[actor.uid,to].map((key,i)=>db.doc('webNoticeLimits/'+digest(i+':'+key)));
    const counters=await Promise.all(limits.map(async ref=>(await tx.get(ref)).data()));
    const recent=counters.map(c=>(c?.times||[]).filter(t=>now-t<86400000));
    if(recent.some(times=>times.length>=6))return null;
    limits.forEach((ref,i)=>tx.set(ref,{times:[...recent[i],now]}));
    tx.create(marker,{state:'sending',optInAt:now,channel:open?'session':'template'});
    return {to,message:open?received(id,lang==='hi'):{
      kind:'order-template',name:template,language:env.WHATSAPP_ORDER_LANGUAGE||'hi',id,
    }};
  });
  if(!job)return 'unavailable';
  if(job.result)return job.result;
  // Never retry an ambiguous provider response automatically.
  let state='unknown';
  try {state=(await send(job.to,job.message))===200?'accepted':'failed'} catch {}
  await marker.update({state});
  return state==='accepted'?'accepted':'unavailable';
}
