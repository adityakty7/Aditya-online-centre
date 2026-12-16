import { Cafe } from './Cafe';
import { PaperPal } from './StudioLooks';
import React from 'react';
import { ArrowUpRight, Check, Download, Paperclip, Pencil, File, MessageCircle } from 'lucide-react';
import { certificateKey } from '../data/studioServices';
import { buildServiceWhatsAppUrl } from '../utils/rules';
import { Words } from './Motion';

const objects = [
  { key:'laptop', name:['Web & apps','वेबसाइट और ऐप'], links:[['website_development','Websites','वेबसाइट'],['app_development','Apps','ऐप']] },
  { key:'printer', name:['Printing','प्रिंटिंग'], links:[['pdf_tools','Prepare a PDF or photo','PDF या फ़ोटो तैयार करें']] },
  { key:'file', name:['Certificates','प्रमाणपत्र'], links:[[certificateKey,'Bihar certificates','बिहार प्रमाणपत्र']] },
  { key:'identity', name:['ID cards','पहचान पत्र'], links:[['aadhaar','Aadhaar','आधार'],['pan','PAN','पैन'],['voter_id','Voter ID','वोटर आईडी']] },
  { key:'cap', name:['Scholarships','छात्रवृत्ति'], links:[['scholarship_admission','Scholarships & admissions','छात्रवृत्ति और नामांकन']] },
];

export function DigitalDesk({en,browse}:{en:boolean;browse:(key:string)=>void}) {
  const [selected,setSelected] = React.useState(0);
  const current=objects[selected];
  return <section className="paper-section workbench" tabIndex={-1} aria-labelledby="bench-title">
    <div className="bench-copy">
      <h2 id="bench-title"><Words text={en?'Your digital desk':'आपकी डिजिटल डेस्क'}/></h2>
      <p>{en?'Pick a spot in the room or choose a service below.':'कमरे में कोई निशान या नीचे दी गई सेवा चुनें।'}</p>
      <PaperPal happy={selected!==0}/>
    </div>
    <Cafe names={objects.map(item=>item.name[en?0:1])} active={selected} choose={setSelected}/>
    <div className="desk-types">
      {objects.map((item,index)=><button key={item.key} type="button"
        className={'prop-'+item.key} aria-pressed={index===selected}
        aria-controls="bench-options" onClick={()=>setSelected(index)}>
        {item.name[en?0:1]}
      </button>)}
    </div>
    <div id="bench-options" aria-live="polite">
      {current.links.map(([key,title,hindi])=><button key={key} onClick={()=>browse(key)}>
        {en?title:hindi}<ArrowUpRight size={18}/></button>)}
      {current.key==='printer' && <a href={buildServiceWhatsAppUrl('Printing enquiry')}>
        {en?'Ask about printouts':'प्रिंट का शुल्क पूछें'}<MessageCircle size={17}/></a>}
    </div>
  </section>;
}

const chapters = [
  { icon:File, title:['Choose a service','सेवा चुनें'], copy:['Check the fee, time and document list before you start.','शुरू करने से पहले शुल्क, समय और दस्तावेज़ों की सूची देखें।'] },
  { icon:Pencil, title:['Fill in your details','विवरण भरें'], copy:['Enter your name and contact number as requested on the form.','फ़ॉर्म में अपना नाम और संपर्क नंबर भरें।'] },
  { icon:Paperclip, title:['Attach your files','फ़ाइलें जोड़ें'], copy:['Upload only the files listed for your service.','अपनी सेवा के लिए माँगी गई फ़ाइलें ही जोड़ें।'] },
  { icon:Check, title:['Review and submit','जाँच कर ऑर्डर भेजें'], copy:['Confirm your details and sign in with Google. Pay against your order ID. Work starts after payment verification.','विवरण जाँचें और Google से लॉगिन करें। ऑर्डर नंबर मिलने पर भुगतान करें। पुष्टि के बाद काम शुरू होगा।'] },
  { icon:Download, title:['Get your documents','दस्तावेज़ पाएँ'], copy:['Track progress and download your files when the centre makes them available.','ऑर्डर ट्रैक करें और सेंटर की ओर से उपलब्ध कराई गई फ़ाइलें डाउनलोड करें।'] },
];

// The illustration stays beside the current chapter. All instructions stay in
// document order even when animations are disabled or the viewport is short.
export function DocumentJourney({en,off,track}:{en:boolean;off:boolean;track:()=>void}) {
  const [stage,setStage]=React.useState(0);
  const rail=React.useRef<HTMLOListElement>(null);
  React.useEffect(()=>{
    const list=rail.current;
    if (!list || off) return;
    let frame=0;
    const measure=()=>{
      frame=0;
      const box=list.getBoundingClientRect();
      if (box.bottom<0 || box.top>innerHeight) return;
      const centre=innerHeight*(innerWidth <= 720 ? .68 : .52);
      const distances=Array.from(list.children,el=>{
        const rect=el.getBoundingClientRect();
        return Math.abs(rect.top+rect.height/2-centre);
      });
      setStage(distances.indexOf(Math.min(...distances)));
    };
    const schedule=()=>{ if(!frame) frame=requestAnimationFrame(measure); };
    measure();
    window.addEventListener('scroll',schedule,{passive:true});
    window.addEventListener('resize',schedule);
    return ()=>{cancelAnimationFrame(frame);window.removeEventListener('scroll',schedule);window.removeEventListener('resize',schedule);};
  },[off]);
  const n=off?4:stage;
  const i=en?0:1;
  return <section className="journey" aria-labelledby="order-steps">
    <div className="paper-wrap journey-layout">
      <div className="journey-art" data-step={n}>
        <h2 id="order-steps"><Words text={en?'How ordering works':'ऑर्डर कैसे करें'}/></h2>
        <div className="journey-scene" aria-hidden="true">
          <div className="sheet-under"/>
          <div className="journey-file">
            <div className="journey-lines" data-drawn={n>=1}><b/><i/><i/><i/><i/><i/></div>
            <div className="journey-photo" data-drawn={n>=2}><Paperclip/></div>
            <div className="journey-seal" data-drawn={n>=3}><Check/></div>
            <div className="journey-download" data-drawn={n>=4}><Download/></div>
          </div>
        </div>
      </div>
      <ol ref={rail}>
        {chapters.map(({title,copy,icon:Icon},j)=><li key={title[0]} data-current={off||j===stage}>
          <div><Icon aria-hidden size={21}/>0{j+1}</div>
          <h3>{title[i]}</h3><p>{copy[i]}</p>
          {j===4 && <button className="paper-btn" onClick={track}>{en?'Track order':'ऑर्डर ट्रैक करें'} <ArrowUpRight size={17}/></button>}
        </li>)}
      </ol>
    </div>
  </section>;
}

export function useSectionColour(root:React.RefObject<HTMLDivElement|null>,off:boolean) {
  React.useEffect(()=>{
    const home=root.current;
    if (!home || off || !('IntersectionObserver' in window)) return;
    const scenes:Record<string,string>={'.studio-popular':'#faf9f6','.workbench':'#eef6f0','.explore':'#f4f6fb','#notice-board':'#fff8ed','#work-samples':'#fbf0e9','.compare-work':'#faf5ed','#free-tools':'#eff5ff','.home-benefits':'#f4f9f6','.founder':'#fff6ed','.paper-faq':'#faf9f6'};
    const observer=new IntersectionObserver(entries=>{
      for(const entry of entries)if(entry.isIntersecting){
        const key=Object.keys(scenes).find(selector=>entry.target.matches(selector));
        if(key) home.style.backgroundColor=scenes[key];
      }
    },{rootMargin:'-20% 0px -30% 0px'});
    for(const selector in scenes){
      const el=home.querySelector(selector);
      if(el) observer.observe(el);
    }
    return ()=>{observer.disconnect();home.style.removeProperty('background-color');};
  },[root,off]);
}
