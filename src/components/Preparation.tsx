import {rates} from '../../api/_pricing.js';
import {preparation} from '../data/preparation';

export function orderAction(id:string,en:boolean) {
  if(rates[id]?.portal)return en?'Free guidance':'मुफ़्त सहायता';
  return en?'Start order':'ऑर्डर करें';
}
export function feeMessage(id:string,en:boolean) {
  if(rates[id]?.portal)return en?'Free guidance only. Register yourself on the official portal.':'मुफ़्त सहायता लें। पंजीकरण आधिकारिक पोर्टल पर खुद करें।';
  return en?'Send your order now. Check the final total in Track order before paying.':'अभी ऑर्डर भेजें। भुगतान से पहले ट्रैक ऑर्डर में अंतिम शुल्क देखें।';
}
export function Preparation({id,en}:{id:string;en:boolean}) {
  const note=preparation[id];
  if(!note)return null;
  return <aside className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-left text-base leading-relaxed text-slate-950">
    <strong>{en?'Keep ready':'तैयार रखें'}</strong>
    <p>{note[en?0:1]}</p>
    <p className="mt-2 text-sm">{en?'Requirements vary by case. Only files marked required below are needed to place this order. Never share an OTP or PIN.':'ज़रूरत आपके काम पर निर्भर है। ऑर्डर के लिए नीचे अनिवार्य लिखी फ़ाइलें ही दें। OTP या PIN कभी न दें।'}</p>
    {id==='srv-disability-udid'&&<a className="underline" href="https://depwd.gov.in/unique-disability-id-udid/" target="_blank" rel="noopener noreferrer">{en?'Official UDID guidance':'सरकारी UDID निर्देश'} ↗</a>}
  </aside>
}
