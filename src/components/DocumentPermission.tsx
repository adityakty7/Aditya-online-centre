import React from 'react';
import {collection,doc,getDocsFromServer,query,serverTimestamp,setDoc,where} from 'firebase/firestore';
import {auth,db} from '../firebase';
import type {OrderFile,OrderStatusEvent,ServiceOrder} from '../types';
import {hasPermission,stopReuse} from '../utils/orderOptions';
import {BUSINESS_INFO} from '../config/businessInfo';

export function DocumentPermission({order,events,en}:{order:ServiceOrder;events:OrderStatusEvent[];en:boolean}){
  const [busy,setBusy]=React.useState(false);
  const [error,setError]=React.useState(false);
  const consent=hasPermission(events,order.customerId);
  async function withdraw(){
    const uid=auth.currentUser?.uid;
    if(!uid || uid!==order.customerId)return;
    setBusy(true);
    try {
      const ref=doc(collection(db,'orders',order.id,'history'));
      await setDoc(ref,{historyId:ref.id,orderId:order.id,customerId:uid,status:order.status,
        note:stopReuse,actorUid:uid,actorRole:'customer',actorName:order.customerName,createdAt:serverTimestamp()});
    }catch{setError(true)}finally{setBusy(false)}
  }
  return <details className="doc-policy">
    <summary>{en?'Saved documents':'सहेजे गए दस्तावेज़'} · {consent?(en?'Reuse allowed':'अनुमति है'):(en?'Reuse off':'अनुमति नहीं')}</summary>
    <p>{en?'Withdrawal stops future reuse from this order. Staff handle file deletion separately after your application is complete.':'अनुमति वापस लेने से इस ऑर्डर की फ़ाइलें आगे इस्तेमाल नहीं होंगी। आवेदन पूरा होने के बाद कर्मचारी फ़ाइलें अलग से हटाते हैं।'}</p>
    {consent&&<button className="paper-btn" disabled={busy} onClick={withdraw}>{en?'Withdraw permission':'अनुमति वापस लें'}</button>}
    {error&&<p role="alert">{en?'Could not save. Try again or contact the centre.':'बदलाव सेव नहीं हुआ। दोबारा कोशिश करें या केंद्र से संपर्क करें।'}</p>}
    <a href={BUSINESS_INFO.mailtoUrl+'?subject='+encodeURIComponent('Delete files for '+order.orderNumber)}>{en?'Request manual deletion':'फ़ाइलें हटाने का अनुरोध करें'}</a>
  </details>;
}

// Read only the selected customer's own order. Check live permission again at attachment time.
export function ReuseFile({orders,docId,en,attach}:{orders:ServiceOrder[];docId:string;en:boolean;attach:(file:File)=>void}){
  const [found,setFound]=React.useState<OrderFile[]>([]);
  const [message,setMessage]=React.useState('');
  const [busy,setBusy]=React.useState(false);
  const own=orders.filter(o=>o.customerId===auth.currentUser?.uid&&o.uploadedFileCount>0);
  if(!own.length)return null;
  async function load(id:string,fileId?:string){
    setFound([]);setMessage('');
    const uid=auth.currentUser?.uid;
    if(!uid||!own.some(o=>o.id===id))return;
    setBusy(true);
    try{
      const read=(key:string)=>getDocsFromServer(query(collection(db,'orders',id,key),where('customerId','==',uid)));
      const events=(await read('history')).docs.map(d=>d.data() as OrderStatusEvent);
      if(!hasPermission(events,uid)){
        setMessage(en?'No active permission for this order.':'इस ऑर्डर की अनुमति नहीं है।');return;
      }
      const files=(await read('files')).docs.map(d=>d.data() as OrderFile).filter(f=>
        f.customerId===uid && f.orderId===id && f.uploadedByRole==='customer' &&
        f.fileCategory==='customer_document'&&f.documentTypeId===docId);
      if(auth.currentUser?.uid!==uid)return;
      const selected=files.find(f=>f.fileId===fileId);
      if(selected){
        if(!selected.dataUrl.startsWith('data:'+selected.mimeType+';base64,'))throw Error();
        const bytes=Uint8Array.from(atob(selected.dataUrl.split(',')[1]),c=>c.charCodeAt(0));
        attach(new File([bytes],selected.fileName,{type:selected.mimeType}));
      }else if(files.length)setFound(files);
      else setMessage(en?'No matching file.':'इस प्रकार की फ़ाइल नहीं मिली।');
    }catch{setMessage(en?'Unable to verify the saved file.':'फ़ाइल की पुष्टि नहीं हो सकी।')}
    finally{setBusy(false)}
  }
  return <details className="doc-policy">
    <summary>{en?'Reuse from a previous order':'पिछले ऑर्डर से फ़ाइल चुनें'}</summary>
    <select aria-label={en?'Previous order':'पिछला ऑर्डर'} disabled={busy} onChange={e=>load(e.target.value)}>
      <option value="">{en?'Select order':'ऑर्डर चुनें'}</option>
      {own.map(o=><option value={o.id} key={o.id}>{o.orderNumber} · {en?o.serviceTitleEn:o.serviceTitleHi}</option>)}
    </select>
    <p role="status">{busy?'…':message}</p>
    {found.map(f=><button type="button" key={f.fileId} onClick={()=>load(f.orderId,f.fileId)}>{en?'Attach':'जोड़ें'} · {f.fileName}</button>)}
  </details>;
}
