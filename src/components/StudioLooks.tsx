import React from 'react';
import { Moon, Sun, SunMoon, Map, Globe2 } from 'lucide-react';
import { certificateKey } from '../data/studioServices';

const categories=['aadhaar','pan','scholarship_admission',certificateKey,'resume_biodata','voter_id','website_development','app_development'];
export function serviceObject(category:string) {
  const n=categories.indexOf(category);
  if (n<0) return null;
  return <span aria-hidden className="service-object" style={{backgroundPosition:(n%4)*100/3+'% '+Math.floor(n/4)*100+'%'}}/>;
}

const lightOptions=['auto','day','night'] as const;
type Lighting=typeof lightOptions[number];
const lightKey='aoc_light';
export function useLighting() {
  const [choice,choose]=React.useState<Lighting>(()=>{
    try {
      const saved=localStorage.getItem(lightKey);
      if(saved==='day'||saved==='night')return saved;
    }catch{/* Storage is optional. */}
    return 'auto';
  });
  const [hour,setHour]=React.useState(()=>new Date().getHours());
  React.useEffect(()=>{
    if(choice!=='auto')return;
    const update=()=>setHour(new Date().getHours());
    update();
    const timer=setInterval(update,60000);
    window.addEventListener('focus',update);
    return ()=>{clearInterval(timer);window.removeEventListener('focus',update);};
  },[choice]);
  return {choice,mode:choice==='auto'?(hour>=19||hour<6?'night':'day'):choice,
    set:(value:Lighting)=>{
      choose(value);
      try{localStorage.setItem(lightKey,value);}catch{/* Keep the current session setting. */}
    }};
}
export type LightingSetting=ReturnType<typeof useLighting>;
export function LightPicker({en,light}:{en:boolean;light:LightingSetting}) {
  return <div className="light-picker" role="group" aria-label={en?'Appearance':'थीम'}>
    {lightOptions.map((mode,i)=>{
      const Icon=[SunMoon,Sun,Moon][i];
      return <button key={mode} onClick={()=>light.set(mode)} aria-pressed={mode===light.choice}>
        <Icon size={17}/>{(en?['Auto','Day','Night']:['ऑटो','दिन','रात'])[i]}</button>;
    })}
  </div>;
}

// An original folded-paper companion. Keep all guidance as selectable, translated text.
export function PaperPal({happy=false}:{happy?:boolean}) {
  const id=React.useId();
  return <svg className="paper-pal" viewBox="0 0 140 140" aria-hidden="true" fill="none">
    <defs>
      <linearGradient id={id+'paper'} x1="0" y1="0" x2=".7" y2="1">
        <stop stopColor="#fff"/><stop offset=".68" stopColor="#fff8e8"/><stop offset="1" stopColor="#e5c39e"/>
      </linearGradient>
      <linearGradient id={id+'phones'} x2=".45" y2="1">
        <stop stopColor="#ffcb8c"/><stop offset=".42" stopColor="#ff6828"/><stop offset="1" stopColor="#bc310e"/>
      </linearGradient>
    </defs>
    <ellipse cx="70" cy="129" rx="40" ry="6" fill="#180900" opacity=".15"/>
    <g stroke="#203050" strokeWidth="8" strokeLinecap="round">
      <path d="M49 105v19h-9m47-19v19h10M35 88Q18 98 24 110"/>
      <path className="wave-hand" d="M104 92Q124 99 128 73"/>
    </g>
    <path d="M22 65C19-8 116-4 116 65" stroke={'url(#'+id+'phones)'} strokeWidth="11"/>
    <rect x="13" y="51" width="25" height="37" rx="12" fill="#d04d17"/>
    <path d="M28 35q0-13 13-13h39l29 28v49q0 14-14 14H42q-14 0-14-14Z" fill="#c79565"/>
    <path d="M28 33q0-13 13-13h39l29 28v46q0 14-14 14H42q-14 0-14-14Z" fill={'url(#'+id+'paper)'}/>
    <path d="M79 20v18q0 13 12 13h18Z" fill="#8c5329" opacity=".23"/>
    <path d="M79 20v16q0 12 12 12h18Z" fill={'url(#'+id+'phones)'}/>
    <rect x="102" y="53" width="22" height="35" rx="10" fill={'url(#'+id+'phones)'}/>
    <g stroke="#172945" strokeWidth="6" strokeLinecap="round">
      <path d="M48 60v6"/><path d={happy?'M74 63q5-6 10 0':'M80 60v6'}/>
      <path d={happy?'M54 79q10 17 20 0':'M56 78q8 10 16 0'} strokeWidth="4"/>
    </g>
    <path d="M114 84q0 13-23 12" stroke="#263a51" strokeWidth="4"/><ellipse cx="88" cy="96" rx="7" ry="4" fill="#263a51"/>
    <path d="M41 73h6m34 0h6" stroke="#ffb292" strokeWidth="5" strokeLinecap="round"/>
  </svg>;
}

export function CentreMap({en}:{en:boolean}) {
  const [local,setLocal]=React.useState(false);
  const label=en?'Kateya, Bihar':'कटेया, बिहार';
  return <div className="area-switch">
    {local?<iframe loading="lazy" title={en?'Centre area near G.A. High School':'जी.ए. हाई स्कूल के पास का क्षेत्र'}
      src="https://www.google.com/maps?q=G.A.+High+School+Kateya+Gopalganj+Bihar+841437&z=16&output=embed"/>:
      <button className="india-art" onClick={()=>setLocal(true)} aria-label={en?'Open local map of Kateya, Bihar':'कटेया का स्थानीय नक्शा खोलें'}>
        <svg viewBox="0 0 375 330" fill="none" aria-hidden>
          <defs>
            <pattern id="aoc-dots" width="5" height="5" patternUnits="userSpaceOnUse"><circle cx="2.5" cy="2.5" r="1.25" fill="#fff" opacity=".32"/></pattern>
            <path id="aoc-india" d="M93 9l18 3 12 8 13-1 16-10 8 8-6 12 6 13-11 9 4 14 11 6 8 9-4 11 11 6 5-1 5 12 28 10 14-2 9 6 13-1 1-12 7-1 4 15 9-1 8 4 13-8 5-9 14 1 21-15 7 6 3 7 14 7-14 9 7 4-12 6-5 16-8-2-6 24-8-12h-6l-6 10-6-10 6-14-25 1 1-11-11-3 4 15 7 15-5 13-19 4-6 15-20 10-8 9-12 4-9 16-11 4-5 21 4 10-9 22-1 13-11 4-9 11-6-2-7-24-8-8-6-17-7-13-8-23-7-31-8-12-4-13-9 6-15 2-17-19 16-3-15-2-10-10 15-5 17 1 5-9-10-9-4-10 6-10 9 2 17-18 6-16 12-9-3-13 5-10-10-9 2-9-6-9 3-9Z"/>
          </defs>
          <use href="#aoc-india" fill="#8d5d3a" transform="translate(0 6)"/>
          <use href="#aoc-india" fill="#e5b381"/>
          <use href="#aoc-india" fill="url(#aoc-dots)"/>
          <path d="M208 116l12 4 10-2 12 6 8-1-4 10-10 2-7 6-9-1-10 4-6-5 6-10-4-8Z" fill="#b33914" stroke="white"/>
          <path d="M295 239l-2 14 4 11m-1 9 5 13M104 267l5 9" stroke="#bc8758" strokeWidth="3" strokeLinecap="round" strokeDasharray="2 5"/>
          <g className="kateya-pin"><path d="M215 122s-14-17-14-24a14 14 0 1128 0q0 8-14 24" fill="#ff4f18" stroke="#fff" strokeWidth="2"/><circle cx="215" cy="98" r="5" fill="white"/></g>
          <path d="M231 93l19-29h61" stroke="#8f4726" strokeWidth="1.5"/>
          <text x="248" y="55" fontSize="15" fontWeight="750" fill="#572a15">{label}</text>
        </svg>
      </button>}
    <button className="map-mode" onClick={()=>setLocal(!local)}>{local?<Globe2 size={17}/>:<Map size={17}/>}
      {local?(en?'India overview':'भारत देखें'):(en?'Open local map':'स्थानीय नक्शा देखें')}</button>
  </div>;
}
