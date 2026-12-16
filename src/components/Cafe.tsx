import React from 'react';
import { Plus } from 'lucide-react';

// A small orthographic room. Coordinates are in model units, with y pointing down.
// The constrained camera always sees front, top and right, so omit hidden faces.
type Block=[number,number,number,number,number,number,string,string?];
const oak='#ce8848',wood='#93512b',ink='#263348',mint='#278374',cream='#fff4d6';
const room:Block[]=[
  [0,85,0,252,11,196,'#e9cfaa','floor'],
  [-122,-12,0,8,184,196,'#88c8ad','side-wall'],
  [4,-12,-94,244,184,8,'#fff3d3','back-wall'],
  [-44,-83,-86,92,5,6,cream,'light'],
  [64,-50,-86,73,33,5,'#1e534b','sign'],
  [-31,-51,-77,127,4,26,oak],
  ...Array.from({length:7},(_,i):Block=>[-78+i*10,-65,-77,8,24,16,[mint,ink,cream,'#f6783d'][i%4],'book']),
  [11,-58,-75,32,9,19,'#e98738','papers'],
  // Wooden workstation and monitor
  [-35,8,-43,156,7,83,oak,'desk'],
  [-106,46,-43,6,68,78,wood],
  [20,46,-43,37,68,78,wood],
  ...[24,45,66].map((y):Block=>[20,y,-3,33,19,3,oak,'drawer']),
  [-36,3,-56,42,3,27,ink],
  [-36,-5,-60,10,16,5,ink],
  [-36,-27,-58,73,45,5,ink,'monitor'],
  [-36,2,-23,53,4,16,ink,'keyboard'],
  [0,2,-24,8,4,10,cream],
  [-86,1,-30,31,7,37,cream,'papers'],
  [-86,-4,-29,24,2,15,'#3879d0','card'],
  // Printer with a sheet emerging from the front
  [88,43,-43,59,74,68,'#42796c'],
  ...[21,46,69].map((y):Block=>[88,y,-8,55,20,2,'#65a697','drawer']),
  [88,-7,-43,55,25,47,'#354256','printer'],
  [88,-22,-43,57,6,49,'#ebeee8'],
  [88,0,-12,35,2,30,cream],
  [88,-4,-65,35,2,2,cream],
  // Chair and reading area
  [-22,78,39,52,4,8,ink],[-22,78,39,7,4,47,ink],[-22,60,39,7,33,7,ink],
  [-22,41,39,48,9,45,mint],[-22,22,63,49,44,7,'#1b695f','seat'],
  [76,76,48,48,8,32,'#9c3d28'],[72,68,50,45,8,31,cream],
  [75,60,47,44,8,34,'#e0a039'],[75,49,47,28,14,25,ink],[75,40,47,43,4,38,ink,'cap'],
  [-89,64,59,28,32,28,'#dd6636'],[-89,48,59,32,6,32,'#ef8650']
];
const furniture=room.map(([x,y,z,w,h,d,color,kind],i)=>
  <span aria-hidden="true" key={i} className={'unit '+(kind||'')} style={{
    width:w+'em',height:h+'em',color,transform:'translate3d('+(x-w/2)+'em,'+(y-h/2)+'em,'+z+'em)'
  }}>
    <i style={{transform:'translateZ('+d/2+'em)'}}/>
    <i style={{height:d+'em',transform:'translateY(-50%) rotateX(90deg)'}}/>
    <i style={{width:d+'em',transform:'translateX(-50%) rotateY(90deg)'}}/>
  </span>);
const points=[[-36,-27,-49],[88,-19,-16],[-49,-70,-59],[-92,-6,-20],[77,35,51]];
export function Cafe({names,active,choose}:{names:string[];active:number;choose:(i:number)=>void}) {
  function orbit(event:React.PointerEvent<HTMLDivElement>) {
    const node=event.currentTarget;
    if(!event.isPrimary||node.closest('[data-motion="off"]'))return;
    const rect=node.getBoundingClientRect();
    const delta=(v:number)=>Math.min(.5,Math.max(-.5,v-.5));
    node.style.setProperty('--turn',(-35+delta((event.clientX-rect.left)/rect.width)*25)+'deg');
    node.style.setProperty('--rise',(-27+delta((event.clientY-rect.top)/rect.height)*13)+'deg');
  }
  return <div className="cafe" onPointerMove={orbit} onPointerLeave={event=>{
    event.currentTarget.style.removeProperty('--turn');
    event.currentTarget.style.removeProperty('--rise');
  }}>
    <div className="model">
      {furniture}
      <svg aria-hidden="true" className="plant" viewBox="0 0 60 68">
        {[-49,-23,0,26,48].map((angle,i)=>
          <g key={angle} transform={'rotate('+angle+' 30 63)'}>
            <path d="M30 65V25" stroke="#245a3c" strokeWidth="2"/>
            <path d="M30 46Q13 32 30 3Q47 32 30 46" fill={i%2?'#509341':'#226447'}/>
            <path d="M30 46Q47 32 30 3" fill={i%2?'#a4bd56':'#65a04c'}/>
          </g>)}
      </svg>
      {points.map(([x,y,z],i)=><button key={i} aria-label={names[i]} aria-pressed={active===i}
        aria-controls="bench-options" className="hotspot" onClick={()=>choose(i)}
        style={{transform:'translate3d('+x+'em,'+y+'em,'+z+'em) rotateY(calc(-1 * var(--turn))) rotateX(calc(-1 * var(--rise))) translate3d(-50%,-50%,100em)'}}>
        <Plus size={16} aria-hidden/>
      </button>)}
    </div>
  </div>;
}
