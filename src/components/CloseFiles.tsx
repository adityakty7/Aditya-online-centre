import React from 'react';
import {auth} from '../firebase';
import type {ServiceOrder, OrderStatusEvent} from '../types';
import {hasPermission} from '../utils/orderOptions';

export function CloseFiles({order,history}:{order:ServiceOrder;history?:OrderStatusEvent[]}){
  const [busy,setBusy]=React.useState(false);
  const [message,setMessage]=React.useState('');
  if(!history||!['Delivered','Cancelled'].includes(order.status))return null;
  const keep=hasPermission(history,order.customerId);
  const notice=keep?'Keep consented supporting documents. Remove final files, extra uploads and voice notes.':'Remove supporting documents, final files and voice notes.';
  async function close(){
    const confirmedId=window.prompt('Only continue after the application or correction is finished, or cancellation is final. Confirm the customer has any final copies. '+notice+' This cannot be undone. Type '+order.orderNumber+' to confirm.');
    if(confirmedId!==order.orderNumber)return;
    setBusy(true);
    try{
      const token=await auth.currentUser?.getIdToken();
      if(!token)throw Error();
      const response=await fetch('/api/close-files',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
        body:JSON.stringify({orderId:order.id,confirmedId,applicationComplete:true,keepSupportingFiles:keep})});
      if(response.status===503){setMessage('Server cleanup is not configured. Use the Firebase console for manual removal.');return}
      if(!response.ok)throw Error();
      const result=await response.json();
      setMessage('Cleanup complete. Files removed: '+result.count+'.');
    }catch{setMessage('Removal not confirmed. Refresh and check permissions and order history.')}
    finally{setBusy(false)}
  }
  return <details className="doc-policy"><summary>File cleanup after handoff</summary>
    <p>{notice} Order and payment records stay on file.</p>
    <button disabled={busy} type="button" onClick={close}>Review permanent removal</button>
    <p role="status">{message}</p>
  </details>;
}
