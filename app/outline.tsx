import type {CSSProperties} from 'react'
import {fmt} from './visuals'
import type {Station} from '../lib/weather'
import {unmonitored} from '../lib/weather'
import hengqin from '../lib/hengqin-shapes.json'
import macao from '../lib/macao-shapes.json'
import './outline.css'

// Geometry in the same Web Mercator frame as the street map (420 units per z12 tile).
const names:Record<string,string>={DP:'孫中山公園',PG:'嘉樂庇大橋',JA:'東亞運',DC:'路環市區'}
const preferred:Record<string,[number,number]>={
 DP:[-7,1],EM:[6,-7],FM:[-12,-12],PE:[-6,-10],MM:[-9,0],
 PN:[-20,6],MN:[24,-8],PS:[-20,11],MS:[24,-7],PG:[-7,-11],PV:[-25,5],PL:[-21,-9],
 TG:[2,0],JA:[-8,-2],UM:[-20,7],KV:[-1,-1],DC:[6,0]
}
const places:[string,number,number][]=[
 ['澳門半島',592,263],['氹仔',628,442],['路氹',674,521],['路環',683,633],
 ['橫琴',447,569],['拱北',515,97],['灣仔',435,295],['機場',769,490],
 ['澳門大橋',726,325],['友誼大橋',667,303],['西灣大橋',524,367],['嘉樂庇大橋',593,351]
]
export type Pin={s:Station,x:number,y:number,color:string,v:number|null}
type Props={width:number,height:number,k:number,ox:number,oy:number,points:Pin[],selected:Station,
 onPick:(code:string)=>void,title:string,unit:string,metric:string,wind:boolean}
const bound=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n))
type Box={x:number,y:number,w:number,h:number}
const overlap=(a:Box,b:Box)=>Math.abs(a.x-b.x)*2<a.w+b.w&&Math.abs(a.y-b.y)*2<a.h+b.h

export function Outline({width:w,height:h,k,ox,oy,points,selected,onPick,title,unit,metric,wind}:Props){
 const hq=selected.region==='合作區'
 const geometry=hq?hengqin:macao
 const small=w<550,compact=w<360||h<465
 const scale=k/420,cx=w/2+ox,cy=h/2+oy
 const guard:Box[]=[{x:w-104,y:h-12,w:214,h:26},{x:w-25,y:75,w:60,h:172}]
 if(w>=690&&metric==='temp')guard.push({x:w-70,y:h-159,w:146,h:270})
 const occupied:Box[]=[...guard]
 const textSize=compact?11.5:small?12.5:14
 const valueWidth=wind?(compact?59:small?63:72):metric==='pressure'?(small?62:72):small?48:57
 const labelHeight=compact?41:small?44:49
 // Work in screen pixels so text stays readable when zooming. Displaced labels
 // retain a small leader to the station's geographic point.
 const labels=[...points].sort((a,b)=>a.y-b.y||a.x-b.x).map(p=>{
  const label=names[p.s.code]||p.s.name
  const bw=Math.max(label.length*textSize+6,valueWidth+6),bh=labelHeight+4
  const [dx,dy]=wind?preferred[p.s.code]??[0,0]:[0,0]
  const aimX=p.x+dx,aimY=p.y+dy
  let best:Box|undefined,score=Infinity
  function tryAt(left:number,top:number){
   const x=bound(left,bw/2+3,w-bw/2-3),y=bound(top,bh/2+2,h-bh/2-20)
   const pos={x,y,w:bw,h:bh}
   const cost=(x-aimX)**2+(y-aimY)**2
   if(cost>=score||occupied.some(b=>overlap(pos,b)))return
   score=cost;best=pos
  }
  tryAt(aimX,aimY)
  if(!best){
   for(let r=1;r<=Math.ceil(Math.max(w,h)/5)&&score>(r*5-5)**2;r++){
    for(let i=-r;i<=r;i++){
     tryAt(aimX+i*5,aimY-r*5);tryAt(aimX+i*5,aimY+r*5)
     tryAt(aimX-r*5,aimY+i*5);tryAt(aimX+r*5,aimY+i*5)
    }
   }
  }
  const pos=best??{x:bound(aimX,bw/2,w-bw/2),y:bound(aimY,bh/2,h-bh/2-20),w:bw,h:bh}
  occupied.push(pos)
  return {...p,label,pos}
 })
 return <>
 <svg className="outlineBase" viewBox="0 0 1260 798" aria-hidden="true" style={{width:3*k,height:1.9*k,left:cx-1.5*k,top:cy-.95*k}}>
 <g fillRule="evenodd" strokeLinejoin="round">
 <path d={geometry.coast} fill="var(--outlying)"/>
 <path d={geometry.crossings} fill="var(--bridges)" stroke="var(--bridges)" strokeWidth=".8"/>
 <path d={geometry.city} fill="var(--islands)" stroke="var(--shore)" strokeWidth=".86"/>
 <path d={geometry.avenues} fill="none" stroke="var(--streets)" strokeWidth=".85"/>
 </g></svg>
 {!hq&&places.map(([name,u,v],i)=>{
  const x=cx+(u-630)*scale,y=cy+(v-399)*scale
  const box={x,y,w:name.length*(small?12:14)+10,h:22}
  if(x<box.w/2||x>w-box.w/2||y<12||y>h-24||occupied.some(b=>overlap(box,b)))return null
  occupied.push(box)
  return <span aria-hidden="true" className={'districtName'+(i>=7?' minorPlace':'')} key={name} style={{left:x,top:y}}>{name}</span>
 })}
 <svg className="leader" width="100%" height="100%" aria-hidden="true">
 {labels.map(({x,y,pos,s,color})=>Math.abs(x-pos.x)>valueWidth/2+1||Math.abs(y-pos.y)>labelHeight/2?
 <g key={s.code}><line x1={x} y1={y} x2={pos.x} y2={pos.y} stroke="var(--soft)" strokeWidth="1.25"/><circle cx={x} cy={y} r={3.5} fill={color} stroke="var(--panel)" strokeWidth="1.4"/></g>:null)}
 </svg>
 {labels.map(({label,s,v,pos,color})=>{
  const value=unmonitored(s,metric)?'/':fmt(v,metric==='rh'?0:1)
  const showWind=wind&&v!=null&&s.wind!=null&&s.wind>0&&s.angle!=null&&s.angle>=0&&s.angle<=360
  const text=s.name+' · '+title+' '+(unmonitored(s,metric)?'沒有監測':v==null?'未提供':value+' '+unit)+(showWind?' · 風向 '+s.dir:'')
  return <button key={s.code} type="button" className="observationTag" aria-pressed={s.code===selected.code} aria-label={text} title={text} onClick={()=>onPick(s.code)}
    style={{left:pos.x,top:pos.y,fontSize:textSize,'--chip':color,'--badgeWidth':valueWidth+'px'} as CSSProperties}>
    <span>{label}</span><b style={{color:metric==='temp'&&v!==null?'#142135':'#fff'}}>{value}
    {showWind&&<svg className="flowArrow" aria-hidden="true" viewBox="-10 -10 20 20" style={{transform:'rotate('+s.angle+'deg)'}}>
     <path d="M-1.6-8H1.6V.6L7-1 0 8-7-1-1.6.6Z" fill="currentColor"/>
    </svg>}</b>
  </button>
 })}
 </>
}
