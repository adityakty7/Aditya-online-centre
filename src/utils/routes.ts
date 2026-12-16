import type { AppView, DigitalService, Language } from '../types';
import { normalizeServiceId } from './rules';

const views:Record<AppView,[string,string]>={
  home:['Digital services in Kateya, Bihar','कटेया, बिहार में डिजिटल सेवाएँ'],
  services:['Services, fees and documents','सेवाएँ, शुल्क और दस्तावेज़'],
  'service-detail':['Service details','सेवा विवरण'],
  'order-form':['Start order','ऑर्डर शुरू करें'],
  'order-confirmation':['Order submitted','ऑर्डर भेजा गया'],
  'track-order':['Track order','ऑर्डर ट्रैक करें'],
  dashboard:['My account','मेरा खाता'],admin:['Admin','प्रबंधन'],
  contact:['Visit or contact us','संपर्क करें'],privacy:['Privacy policy','गोपनीयता नीति'],terms:['Terms and cancellations','नियम और रद्दीकरण'],
};
export function readRoute(search:string) {
  const params=new URLSearchParams(search);
  const raw=params.get('view');
  const view:AppView=raw && Object.hasOwn(views,raw)?raw as AppView:'home';
  return {view:view==='order-confirmation'?'track-order' as const:view,
    category:view==='services' ? params.get('category')||'all':'all',
    serviceId:normalizeServiceId(params.get('service')||'')};
}
export function routeUrl(view:AppView,id='',category='all') {
  if(view==='home')return '/';
  const params=new URLSearchParams({view});
  if((view==='service-detail'||view==='order-form')&&id)params.set('service',id);
  if(view==='services'&&category!=='all')params.set('category',category);
  return '/?'+params;
}
export function pageMeta(view:AppView,lang:Language,service:DigitalService|null,category:string) {
  const en=lang==='en';
  const detail=view==='service-detail';
  const name=detail && service?(en?service.titleEn:service.titleHi):views[view][en?0:1];
  const title=name+' | Aditya Online Centre';
  const description=detail && service?(en?service.descEn:service.descHi).slice(0,160):
    (en?name+' — Online form help, certificates, resumes and digital services in Kateya, Gopalganj, Bihar.':name+' — कटेया, गोपालगंज, बिहार में ऑनलाइन फ़ॉर्म, प्रमाणपत्र और रिज़्यूमे सेवाएँ।');
  const canonical=new URL(routeUrl(view,service?.id,category),location.origin).href;
  document.title=title;
  const link=document.querySelector<HTMLLinkElement>('link[rel="canonical"]')??document.head.appendChild(document.createElement('link'));
  link.rel='canonical';link.href=canonical;
  const indexable=['home','services','contact','terms','privacy'].includes(view)||(detail&&service);
  for(const [key,value] of Object.entries({description,'og:title':title,'og:description':description,'og:url':canonical,'twitter:title':title,'twitter:description':description,robots:indexable?'index,follow':'noindex,follow'})){
    const attr=key.startsWith('og:')?'property':'name';
    const tag=document.querySelector<HTMLMetaElement>('meta['+attr+'="'+key+'"]')??document.head.appendChild(document.createElement('meta'));
    tag.setAttribute(attr,key);tag.content=value;
  }
}
