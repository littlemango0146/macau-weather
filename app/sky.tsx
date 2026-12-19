import {memo} from 'react'
import {skyAt} from '../lib/sky'
import './sky.css'

// City details in the coordinate frame of the existing panorama.
const lights=<svg className="waterfront" viewBox="0 0 830 277" aria-hidden="true">
 <g fill="#ffdb95">
  {[[312,197,30,14],[358,186,34,27],[406,190,38,19],[461,165,18,33],
    [487,178,27,27],[556,156,20,43],[587,180,33,14],[635,160,27,39],[739,147,30,43],[780,137,44,50]].map(([x,y,w,h],j)=>
   <g key={x}>{Array.from({length:Math.floor(w/4)*Math.floor(h/5)},(_,i)=>{
    const col=i%Math.floor(w/4),row=Math.floor(i/Math.floor(w/4))
    if((i*31+row*7+j)%11<4)return null
    return <rect key={i} x={x+col*4} y={y+row*5} width={2} height={1.3} opacity={.4+(i%4)*.15}/>
   })}</g>)}
  <path d="M539 32V79M525 83L553 83M530 91Q538 99 536 133L534 181 526 205M547 91Q540 99 542 133L544 181 552 205" stroke="#bde7ff" fill="none" strokeWidth="1.5" opacity=".85"/>
  <g stroke="#ffe0a2" fill="none" opacity=".52" strokeWidth="1.15">
   <path d="M661 121Q692 142 713 119M671 130Q683 152 678 166M705 128Q695 142 695 166M681 119L686 107 690 119"/>
   <path d="M667 120Q688 129 707 120M676 134L685 160 687 134M700 133L692 161 691 134" strokeDasharray="1 2"/>
  </g>
  <ellipse cx="539" cy="86" rx="10.5" ry="1.2"/>
  <circle cx="539" cy="33" r="1.5" fill="#ffc5ac"/>
  <path d="M553 211Q605 190 664 205Q722 181 831 194" fill="none" stroke="#ffdaa1" strokeWidth="2" strokeDasharray="1 5"/>
  <g className="reflections">{[395,467,539,571,652,691,753,806].map(x=><path key={x} d={'M'+x+' 222l-2 31'} stroke="#ffdfa9" strokeWidth="4" opacity=".48" strokeDasharray="1 3 2 5"/>)}</g>
 </g>
</svg>
export const Sky=memo(function Sky({time,code,description,cyclone}:{time:string,code:string,description:string,cyclone:boolean}){
 const {phase,sky,rain}=skyAt(time,code,description,cyclone)
 return <div aria-hidden="true" className={'sky '+phase+' '+sky}>
  <div className="haze"/>
  <div className="panorama"><div className="coastPhoto"/>{phase!=='day'&&lights}</div>
  {rain&&<div className="shower"/>}
 </div>
})
