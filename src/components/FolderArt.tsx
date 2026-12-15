import React from 'react';

// Each leaf has a separate pivot so the file can open without moving the text or controls.
export function FolderArt() {
  const uid = React.useId().replace(/[^a-z0-9]/gi, '');
  const ref = (id: string) => 'url(#' + uid + id + ')';
  const shades = {
    cover: ['#ff9556', '#ff6129', '#ee4115', '#c32f13'],
    flap: ['#ffb36a', '#ff772d', '#f04416', '#bd3115'],
    rear: ['#ff9450', '#ff6320', '#be3211'],
    paper: ['#fff', '#fffdf7', '#e9e3d9'],
    sky: ['#d6e6ff', '#95bffc', '#699df2'],
    royal: ['#4e85f9', '#335bda', '#102d99'],
    gold: ['#ffc039', '#fff1a5', '#efa21a', '#ba6511'],
    jade: ['#70edc8', '#25b996', '#038c72'],
  };
  return <svg className="folder-art" viewBox="0 0 660 520" aria-hidden="true" fill="none">
    <defs>
      {Object.entries(shades).map(([name, stops]) =>
        <linearGradient key={name} id={uid+name} x2=".45" y2="1">
          {stops.map((stop,i) => <stop key={i} offset={i/(stops.length-1)} stopColor={stop}/>)}
        </linearGradient>)}
      <radialGradient id={uid+'floor'}>
        <stop stopColor="#6f351c" stopOpacity=".27"/><stop offset="1" stopColor="#974120" stopOpacity="0"/>
      </radialGradient>
      <filter id={uid+'lift'} x="-50%" y="-50%" width="200%" height="210%" colorInterpolationFilters="sRGB">
        <feDropShadow dy="13" dx="3" stdDeviation="11" floodColor="#542211" floodOpacity=".18"/>
        <feDropShadow dy="2" dx="0" stdDeviation="2" floodColor="#6e2e07" floodOpacity=".15"/>
      </filter>
      <pattern id={uid+'grain'} patternUnits="userSpaceOnUse" width="3" height="3">
        <circle cx="1.5" cy="1.5" r=".56" fill="#fff" opacity=".26"/>
      </pattern>
      <path id={uid+'face'} d="M131 275Q128 255 148 255H279Q293 255 306 242L324 224Q333 215 347 215H523Q542 215 536 238L494 413Q490 433 469 433H165Q146 433 145 414Z"/>
    </defs>
    <ellipse cx="326" cy="463" rx="238" ry="31" fill={ref('floor')}/>
    <path d="M81 313C-10 231 84 151 118 194S65 239 72 171C81 86 208 53 349 74S503 73 563 42" stroke="#ad9a86" strokeDasharray="5 7" strokeWidth="1.7" strokeLinecap="round"/>
    <g className="paper-plane">
      <path d="M525 48L610 19 574 86 562 63 542 77 545 57Z" fill={ref('royal')}/>
      <path d="M525 48L610 19 545 57Z" fill="#86b7ff"/><path d="M545 57L610 19 555 65 542 77Z" fill="#b0d4ff"/>
      <path d="M555 65L610 19 574 86Z" fill={ref('royal')}/>
    </g>
    <g className="file-stack">
      <g transform="rotate(-7 330 285)">
        <path d="M143 415L109 149Q106 129 126 129H236Q250 129 263 145L278 162H476Q498 162 496 185L491 415Q489 439 464 439H172Q147 439 143 415Z" fill={ref('rear')} stroke="#fa783c" strokeWidth="3"/>
        <g className="file-leaf leaf-left">
          <g transform="rotate(-13 285 297)" filter={ref('lift')}>
            <rect x="171" y="86" width="215" height="285" rx="12" fill="#e5dacc"/>
            <rect x="175" y="80" width="215" height="285" rx="12" fill={ref('paper')} stroke="white" strokeWidth="2"/>
            <rect x="187" y="92" width="191" height="259" rx="5" stroke="#dfb876" strokeWidth="2"/>
            <rect x="191" y="96" width="183" height="251" rx="5" stroke="#e3c387"/>
            <path d="M214 160H346M214 174H332M215 189H290" stroke="#b5bcc9" strokeWidth="6" strokeLinecap="round"/>
            <path d="M229 132H326" stroke="#33405a" strokeWidth="11" strokeLinecap="round"/>
            <path d="M218 211l-11 32 14-5 9 12 7-32M241 216l14 27-13-3-6 10-7-28" fill="#e4502a"/>
            <circle cx="230" cy="210" r="21" fill={ref('gold')}/><circle cx="230" cy="210" r="15" stroke="#fff0b2" strokeWidth="2"/>
          </g>
        </g>
        <g className="file-leaf leaf-mid">
          <g transform="rotate(12 354 242)" filter={ref('lift')}>
            <rect x="260" y="48" width="205" height="278" rx="13" fill="#dfd8cb"/>
            <rect x="265" y="41" width="205" height="278" rx="13" fill={ref('paper')} stroke="white" strokeWidth="2"/>
            <circle cx="314" cy="100" r="29" fill="#ffdfb5"/>
            <path d="M291 118Q312 95 337 118Q317 140 291 118" fill="#233558"/>
            <path d="M308 100v11q6 7 12 0v-11" fill="#b6643b"/>
            <rect x="302" y="80" width="23" height="26" rx="11" fill="#dc905b"/>
            <path d="M302 96Q292 76 308 78C322 68 337 85 324 96L321 84Q309 91 305 88Z" fill="#202c40"/>
            <path d="M358 92H435" stroke="#1c3557" strokeWidth="11" strokeLinecap="round"/>
            <path d="M357 110H406M291 165H444M291 180H427M291 195H428" stroke="#c0cad5" strokeWidth="6" strokeLinecap="round"/>
            <path d="M291 147H353" stroke="#5874af" strokeWidth="7" strokeLinecap="round"/>
            <path d="M407 42V29a12 12 0 0 1 24 0v29a7 7 0 0 1-14 0V33" stroke="#9f6729" strokeWidth="5" strokeLinecap="round"/>
            <path d="M407 42V29a12 12 0 0 1 24 0v29a7 7 0 0 1-14 0V33" stroke={ref('gold')} strokeWidth="3.5" strokeLinecap="round"/>
          </g>
        </g>
        <g className="file-leaf leaf-right">
          <g transform="rotate(24 455 210)" filter={ref('lift')}>
            <rect x="353" y="144" width="217" height="136" rx="14" fill="#204992"/>
            <rect x="353" y="140" width="217" height="136" rx="14" fill={ref('sky')} stroke="#deedff" strokeWidth="2"/>
            <path d="M353 157Q353 140 367 140H555Q570 140 570 156V167H353Z" fill={ref('royal')}/>
            <rect x="370" y="179" width="54" height="57" rx="6" fill="#e5efff"/>
            <circle cx="397" cy="198" r="12" fill="#557cc6"/><path d="M377 233a20 20 0 0 1 40 0" fill="#557cc6"/>
            <path d="M442 188H538M442 204H500M442 222H542" stroke="#3159a7" strokeWidth="7" strokeLinecap="round"/>
          </g>
        </g>
        <g filter={ref('lift')}>
          <use href={'#'+uid+'face'} fill="#cc340e" transform="translate(0 5)"/>
          <use href={'#'+uid+'face'} fill={ref('cover')} stroke="#ffad68" strokeWidth="2.5"/>
          <use href={'#'+uid+'face'} fill={ref('grain')}/>
          <path d="M154 282L168 403Q169 413 180 413H456Q469 413 472 400L509 244" stroke="#ffe8bb" strokeOpacity=".67" strokeWidth="1.7" strokeDasharray="5 5"/>
          <g transform="translate(285 297) skewX(-4)">
            <path d="M0 63L34 0H55L21 63Z" fill="#fff9ed"/>
            <path d="M44 35L56 12 82 63H61Z" fill="#ffe6bd"/>
            <path d="M30 63L41 43 51 63Z" fill="white"/>
          </g>
        </g>
      </g>
    </g>
    <g className="file-check" filter={ref('lift')}>
      <circle cx="507" cy="346" r="50" fill="#00765f"/>
      <circle cx="508" cy="341" r="50" fill={ref('jade')} stroke="#80ebc9" strokeWidth="2"/>
      <path d="M483 340L502 360 535 328" stroke="#007761" strokeWidth="13" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M483 337L502 357 535 325" stroke="#fff" strokeWidth="13" strokeLinecap="round" strokeLinejoin="round"/>
    </g>
    <path d="M91 356Q94 379 115 382Q94 386 91 408Q88 386 67 382Q88 379 91 356M597 223Q600 240 616 242Q600 245 597 263Q595 245 579 242Q595 240 597 223" fill={ref('gold')}/>
  </svg>;
}
