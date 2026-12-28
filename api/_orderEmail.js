import {createHash} from 'node:crypto';
import {createTransport} from 'nodemailer';

const sender='adityakty77@gmail.com';
const tracking='https://aditya-online-centre-jk87.vercel.app/?view=track-order';

function message(id,hi) {
  const title=hi?'आपका ऑर्डर मिल गया है':'We received your order';
  const label=hi?'ऑर्डर आईडी':'Order ID';
  const note=hi?'यह भुगतान की रसीद नहीं है। शुल्क और आगे की जानकारी के लिए अपना ऑर्डर देखें।':
    'This confirms receipt of your order, not payment. Check your order for fees and next steps.';
  const button=hi?'ऑर्डर की स्थिति देखें':'Track order';
  return {
    subject:'Aditya Online Centre — '+title+' · '+id,
    text:[title,label+' — '+id,note,button+' '+tracking,'Aditya Online Centre'].join('\n\n'),
    html:`<div lang="${hi?'hi':'en'}" style="max-width:520px;margin:auto;font:17px/1.6 Arial,sans-serif;color:#142139">
      <div style="background:#142139;color:#fff;padding:18px;font-weight:bold">Aditya Online Centre</div>
      <div style="padding:20px;background:#fff9f1"><h1 style="font-size:24px">${title}</h1>
      <p>${label}<br><strong style="font-size:20px">${id}</strong></p><p>${note}</p>
      <a href="${tracking}" style="display:inline-block;padding:12px 18px;background:#ac340d;color:white;border-radius:8px">${button}</a></div></div>`,
  };
}

async function gmail(mail) {
  const smtp=createTransport({
    host:'smtp.gmail.com',port:465,secure:true,
    auth:{user:sender,pass:process.env.AOC_GMAIL_APP_PASSWORD.replace(/\s/g,'')},
    connectionTimeout:6000,greetingTimeout:5000,socketTimeout:8000,
    disableFileAccess:true,disableUrlAccess:true,
  });
  const result=await smtp.sendMail(mail);
  return result.accepted?.length===1;
}

export async function orderEmail(db,actor,{id,lang},send=gmail) {
  const to=actor?.verifiedEmail;
  if (!actor?.uid || typeof to!=='string' || !/^[^\s,;<>@]+@[^\s,;<>@]+$/.test(to) ||
      typeof id!=='string' || !/^AOC-\d{8}-[A-Z0-9]{4}$/.test(id)) return 'unavailable';
  const marker=db.doc('orderEmailNotices/'+id);
  const limit=db.doc('orderEmailLimits/'+createHash('sha256').update(actor.uid).digest('hex'));
  const state=await db.runTransaction(async tx=>{
    const order=(await tx.get(db.doc('orders/'+id))).data();
    const now=Date.now(), created=order?.createdAt?.toMillis?.();
    if (order?.customerId!==actor.uid || order.customerEmail!==to || order.orderNumber!==id ||
        order.status!=='Submitted' || !Number.isFinite(created) || created>now+30000 ||
        now-created>900000) return 'unavailable';
    const previous=(await tx.get(marker)).data();
    if(previous)return previous.state==='accepted'?'accepted':'unavailable';
    const times=((await tx.get(limit)).data()?.times||[]).filter(t=>now-t<86400000);
    if(times.length>=10)return 'unavailable';
    tx.set(limit,{times:[...times,now]});
    tx.create(marker,{state:'sending',at:now});
    return 'send';
  });
  if(state!=='send')return state;
  // Never automatically repeat a send when Gmail may already have accepted it.
  let outcome='unknown';
  try {
    outcome=await send({from:{name:'Aditya Online Centre',address:sender},to,...message(id,lang==='hi')})
      ? 'accepted':'failed';
  } catch { /* Never log SMTP credentials or customer details. */ }
  await marker.update({state:outcome});
  return outcome==='accepted'?'accepted':'unavailable';
}
