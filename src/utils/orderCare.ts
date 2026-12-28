import type {ServiceOrder} from '../types';

export function ownRecords<T extends {customerId:string}>(rows:T[], uid?:string) {
  return uid ? rows.filter(row=>row.customerId===uid) : [];
}
type State=Pick<ServiceOrder,'status'|'paymentStatus'|'priceInr'>;
export function attention(o:State) {
  if(o.status==='Needs Customer Information') return 'reply';
  if(o.status==='Cancelled'||o.status==='Completed'||o.status==='Delivered') return '';
  if(o.paymentStatus==='Rejected') return 'review';
  if(o.paymentStatus==='Unpaid' && o.priceInr>0 && (o.status==='Submitted'||o.status==='Awaiting Payment')) return 'fee';
  return '';
}
export function guidance(o:State,en:boolean,held=false) {
  if(['Cancelled','Completed','Delivered','Needs Customer Information'].includes(o.status)) return '';
  if(held) return en?'Wait for the final discounted fee before paying.':'छूट के बाद की राशि तय होने तक भुगतान न करें।';
  if(o.paymentStatus==='Pending Verification') return en?'Payment under review. Do not pay again.':'भुगतान की जाँच जारी है। दोबारा भुगतान न करें।';
  if(o.paymentStatus==='Rejected') return en?'Check your payment reference with the centre before paying again.':'दोबारा भुगतान से पहले केंद्र से लेनदेन नंबर की जाँच कराएँ।';
  if(['Submitted','Awaiting Payment','Payment Verification'].includes(o.status)){
    if(o.paymentStatus==='Verified') return en?'Payment verified. Please wait for the centre’s update.':'भुगतान की पुष्टि हो गई। केंद्र के अपडेट का इंतज़ार करें।';
    if(!o.priceInr) return en?'Check with the centre before making a payment.':'भुगतान से पहले केंद्र से राशि पूछें।';
  }
  return '';
}
export function matchesOrder(o:Pick<ServiceOrder,'orderNumber'|'serviceTitleEn'|'serviceTitleHi'>,q:string) {
  return [o.orderNumber,o.serviceTitleEn,o.serviceTitleHi].some(v=>v?.toLowerCase().includes(q.trim().toLowerCase()));
}

type OrderKey=Pick<ServiceOrder,'id'|'orderNumber'|'customerId'>;
export function selectedRecord<T extends OrderKey>(rows:T[],input:string,uid?:string,admin=false) {
  const key=input.trim().toUpperCase();
  const eligible=(o:T)=>admin||!!uid&&o.customerId===uid;
  if(!key) return admin ? undefined : rows.find(eligible);
  return rows.find(o=>eligible(o)&&(o.orderNumber.toUpperCase()===key || o.id===input.trim()));
}
export function showPayment(o:State & Pick<ServiceOrder,'paymentMode'>) {
  return o.priceInr>0 && o.paymentStatus==='Unpaid' && o.paymentMode!=='Pay at Shop Counter'
    && ['Submitted','Awaiting Payment','Under Review'].includes(o.status);
}
export function paymentNote(o:State & Pick<ServiceOrder,'paymentMode'>,en:boolean) {
  if(o.status==='Cancelled')return en?'Cancelled. Do not pay.':'ऑर्डर रद्द है। भुगतान न करें।';
  if(o.paymentStatus==='Verified')return en?'Payment verified.':'भुगतान की पुष्टि हो गई।';
  if(o.paymentStatus==='Pending Verification')return en?'Checking your payment. Do not pay again.':'भुगतान की जाँच जारी है। दोबारा भुगतान न करें।';
  if(!o.priceInr)return en?'No amount due right now.':'अभी कोई राशि देय नहीं है।';
  if(o.paymentStatus==='Rejected')return en?'Check with the centre before paying again.':'दोबारा भुगतान से पहले केंद्र से संपर्क करें।';
  if(o.paymentMode==='Pay at Shop Counter')return en?'Pay at the centre counter.':'केंद्र के काउंटर पर भुगतान करें।';
  return '';
}
