import {useId,useState} from 'react'
import {local} from '../lib/weather'
import {hour,type Sample} from '../lib/life'

type Series={data:Sample[],title:string,gap:number,color:string,dashed?:boolean}
type Props={series:Series[],start:number,end:number,now:number,unit:string,label:string}
const clock=(t:number)=>local(t).slice(11)
export function Timeline({series,start,end,now,unit,label}:Props){
 const id=useId().replace(/:/g,'')
 const [cursor,select]=useState<number>()
 const rows=series.map(s=>({...s,data:s.data.filter(p=>p.t>=start&&p.t<=end)}))
 const pts=rows.flatMap(s=>s.data)
 if(!pts.length)return <p className="lifeNote">這段時間未有可顯示的數據。</p>
 const times=[...new Set(pts.map(p=>p.t))].sort((a,b)=>a-b)
 const step=unit==='m'?.5:Math.max(5,Math.ceil((Math.max(...pts.map(p=>p.v))-Math.min(...pts.map(p=>p.v)))/20)*5)
 const lo=Math.floor(Math.min(...pts.map(p=>p.v))/step)*step
 const hi=Math.max(lo+step*2,Math.ceil(Math.max(...pts.map(p=>p.v))/step)*step)
 const x=(t:number)=>(t-start)/(end-start)*100
 const y=(v:number)=>94-(v-lo)/(hi-lo)*88
 const closest=(t:number)=>times.reduce((a,b)=>Math.abs(b-t)<Math.abs(a-t)?b:a)
 const at=closest(cursor??now)
 const displayed=rows.map(s=>({...s,current:s.data.find(p=>p.t===at)}))
 const value=(v:number)=>unit==='m'?v.toFixed(2)+' m':String(v)
 function seek(e:React.PointerEvent<HTMLDivElement>){
  const r=e.currentTarget.getBoundingClientRect()
  select(closest(start+(end-start)*(e.clientX-r.left)/r.width))
 }
 const marks=Array.from({length:5},(_,i)=>start+(end-start)*i/4)
 return <div className="lifePlot">
  <div className="lifePlotReading">
   <time>{local(at).slice(5).replace('-','/')}</time>
   {displayed.map(s=><span key={s.title}><i style={{borderColor:s.color,borderStyle:s.dashed?'dashed':'solid'}}/>{s.title} <b>{s.current?value(s.current.v):'—'}</b></span>)}
  </div>
  <div className="lifePlotSurface" tabIndex={0} role="slider" aria-label={label} aria-valuemin={0} aria-valuemax={times.length-1} aria-valuenow={times.indexOf(at)}
   aria-valuetext={local(at)+' '+displayed.map(s=>s.title+' '+(s.current?value(s.current.v):'無讀數')).join(' ')}
   onPointerDown={seek} onPointerMove={e=>{if(e.pointerType==='mouse'||e.buttons)seek(e)}}
   onKeyDown={e=>{
    const index=times.indexOf(at)
    if(e.key==='Home'||e.key==='End'||e.key==='ArrowRight'||e.key==='ArrowLeft'){
     e.preventDefault()
     select(e.key==='Home'?times[0]:e.key==='End'?times.at(-1):times[index+(e.key==='ArrowRight'?1:-1)]??at)
    }
    if(e.key==='Escape')select(undefined)
   }}>
   {[hi,(hi+lo)/2,lo].map(n=><span className="lifeY" key={n} style={{top:y(n)+'%'}}>{+n.toFixed(2)}</span>)}
   <svg viewBox="0 0 100 100" preserveAspectRatio="none" width="100%" height="100%" aria-hidden="true">
    <defs><linearGradient id={id} x2="0" y2="1"><stop stopColor={rows[0].color} stopOpacity=".24"/><stop offset="1" stopColor={rows[0].color} stopOpacity=".01"/></linearGradient></defs>
    {[6,50,94].map(n=><path key={n} d={'M0 '+n+'H100'} vectorEffect="non-scaling-stroke" stroke="var(--line)" strokeDasharray="4 4"/>)}
    {rows.map(s=>{
     const parts:Sample[][]=[]
     for(const p of s.data){
      const prev=parts.at(-1)
      if(!prev||p.t-prev.at(-1)!.t>s.gap)parts.push([p])
      else prev.push(p)
     }
     return <g key={s.title}>{parts.map(a=>{
      const line=a.map((p,i)=>(i?'L':'M')+x(p.t)+' '+y(p.v)).join(' ')
      return <g key={a[0].t}>
       {!s.dashed&&<path fill={'url(#'+id+')'} d={line+'V100H'+x(a[0].t)+'Z'}/>}
       <path d={line+(a.length===1?'h.01':'')} fill="none" stroke={s.color} strokeWidth="2.6" vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" strokeDasharray={s.dashed?'5 5':undefined}/>
      </g>
     })}</g>
    })}
   </svg>
   <i className="lifeNeedle" style={{left:x(at)+'%'}}/>
   {displayed.map(s=>s.current&&<b key={s.title} className="lifeDot" style={{left:x(at)+'%',top:y(s.current.v)+'%',background:s.color}}/>)}
   {marks.map((t,i)=><span key={t} className="lifeX" style={{left:25*i+'%'}}>{i===4&&end-start===24*hour&&clock(t)==='00:00'?'24:00':clock(t)}</span>)}
  </div>
  <div className="traceFoot"><span>沿圖滑動查看各時刻</span><button onClick={()=>select(undefined)}>重設</button></div>
 </div>
}
