import {useRef,useState,type PointerEvent} from 'react'
import {Plus,Minus,LocateFixed} from 'lucide-react'
import {Picture} from './regional'
import {distance} from '../lib/pro'
import {radar} from '../lib/remote-images'
import type {Frame} from '../lib/imagery'

type XY={x:number,y:number}
export function RadarZoom({frame,title,show,done,error,request=0}:{frame:Frame,title:string,show:boolean,done?:()=>void,error?:()=>void,request?:number}){
 const [{x,y,z},set]=useState({x:0,y:0,z:1})
 const [marker,mark]=useState<(XY&{km:number})|null>(null)
 const start=useRef<XY|null>(null)
 function measure(e:PointerEvent<HTMLDivElement>){
  const first=start.current
  start.current=null
  if(!first||Math.hypot(e.clientX-first.x,e.clientY-first.y)>5)return
  const r=e.currentTarget.getBoundingClientRect()
  const a=((e.clientX-r.left)*100/r.width-50-x)/z,b=((e.clientY-r.top)*100/r.height-50-y)/z
  const merc=Math.asinh(Math.tan(22.4*Math.PI/180))-2*Math.PI*b/12800
  const km=distance([Math.atan(Math.sinh(merc))*180/Math.PI,113.7+a*360/12800])
  mark({x:a,y:b,km})
 }
 const touches=useRef(new Map<number,XY>()).current
 function move(a:number,b:number,scale:number){
  const limit=(scale-1)*50
  const clamp=(n:number)=>Math.max(-limit,Math.min(limit,n))
  set({x:clamp(a),y:clamp(b),z:scale})
 }
 function zoom(mult:number,a=0,b=0){
  const scale=Math.max(1,Math.min(5,z*mult))
  move(a+(x-a)*scale/z,b+(y-b)*scale/z,scale)
 }
 function drag(e:PointerEvent<HTMLDivElement>){
  const old=touches.get(e.pointerId)
  if(!old)return
  const r=e.currentTarget.getBoundingClientRect()
  const toPct=100/r.width
  const other=[...touches.values()].find(p=>p!==old)
  if(other){
   const ratio=Math.hypot(e.clientX-other.x,e.clientY-other.y)/Math.max(1,Math.hypot(old.x-other.x,old.y-other.y))
   zoom(ratio,(other.x-r.left)*toPct-50,(other.y-r.top)*toPct-50)
  }else if(z>1)move(x+(e.clientX-old.x)*toPct,y+(e.clientY-old.y)*toPct,z)
  touches.set(e.pointerId,{x:e.clientX,y:e.clientY})
 }
 return <div className="radarZoom" style={{touchAction:z===1?'pan-y':'none',cursor:z===1?'crosshair':'grab'}}
 onDoubleClick={()=>{mark(null);zoom(z>1?1/z:2)}} onPointerUp={measure}
 onPointerDown={e=>{start.current=touches.size?null:{x:e.clientX,y:e.clientY};e.currentTarget.setPointerCapture(e.pointerId);touches.set(e.pointerId,{x:e.clientX,y:e.clientY})}}
 onPointerMove={drag} onLostPointerCapture={e=>touches.delete(e.pointerId)}>
 <Picture key={frame.url+request} id={radar} {...{frame,title,show,done,error}} transform={`translate(${x}%,${y}%) scale(${z})`}/>
 {show&&marker&&<span className="radarPin" style={{left:(50+x+marker.x*z)+'%',top:(50+y+marker.y*z)+'%'}}><b style={{transform:'translateX('+(x+marker.x*z>18?-96:x+marker.x*z< -18?-4:-50)+'%)',top:y+marker.y*z< -30?14:-36}}>距澳門約 {marker.km} km</b></span>}
 {show&&<div className="radarTools" onPointerUp={e=>e.stopPropagation()} onPointerDown={e=>e.stopPropagation()} onDoubleClick={e=>e.stopPropagation()}>
 <button onClick={()=>zoom(1.5)} aria-label="放大雷達" disabled={z>=5}><Plus size={18}/></button>
 <button onClick={()=>zoom(1/1.5)} aria-label="縮小雷達" disabled={z<=1}><Minus size={18}/></button>
 <button onClick={()=>{mark(null);move(0,0,1)}} aria-label="重設雷達位置"><LocateFixed size={18}/></button>
 <span>{+z.toFixed(1)}×</span></div>}
 </div>
}
