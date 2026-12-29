import {useState,useEffect} from 'react'
import {ChevronDown,Download} from 'lucide-react'
import {WeatherIcon,fmt} from './visuals'
import {bureau,readJSON} from '../lib/live'
import {epoch,type Hourly,type Day,type Weekly,parseWeek,bestWeek,local} from '../lib/weather'
export function download(name:string,rows:unknown[][]){
 const url=URL.createObjectURL(new Blob(['\ufeff'+rows.map(row=>row.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\r\n')],{type:'text/csv;charset=utf-8;'}))
 const a=document.createElement('a');a.href=url;a.download=name+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)
}
const modes=[['氣溫','temp','°C'],['濕度','rh','%'],['風速','wind','km/h']] as const
export function HourStrip({data,now}:{data:Hourly,now:number}){
 const hrs=data.hours.filter(h=>epoch(h.time)>now).slice(0,6)
 if(!hrs.length||hrs.every(h=>h.temp==null))return null
 return <a href="#forecast?hours" className="hourStrip panel">
  <div><strong>逐小時預報</strong><span>逐時詳情 ›</span></div>
  <div>{hrs.map(h=><div key={h.time}><small>{h.time.slice(11,16)}</small><WeatherIcon code={h.icon}/><b>{fmt(h.temp)}°</b></div>)}</div>
 </a>
}
export function Chart({data,now,failed}:{data:Hourly,now:number,failed:boolean}){
 const [mode,set]=useState(()=>{
  if(typeof location==='undefined')return 0
  const q=new URLSearchParams(location.hash.split('?')[1])
  return Math.max(0,modes.findIndex(m=>m[1]===q.get('metric')))
 }),[hover,show]=useState<number|null>(null)
 const [,key,unit]=modes[mode],color='var(--accent)'
 const hrs=data.hours.filter(h=>epoch(h.time)>now-3600000).slice(0,25)
 const vals=hrs.map(h=>h[key])
 const valid=vals.filter((v):v is number=>v!=null)
 const min=Math.min(...valid),max=Math.max(...valid),range=Math.max(max-min,1)
 const n=hrs.length-1,pts=vals.map((v,i)=>[n>0?i*660/n:330,165-125*((v??min)-min)/range])
 const days=hrs.map((h,i)=>i).filter(i=>i%3===0||i===n&&n%3>1)
 const selected=hover!=null&&hrs[hover]?hover:null
 const usable=valid.length>0
 const line=pts.map(([x,y],i)=>vals[i]==null?'':(i===0||vals[i-1]==null?'M':'L')+x+' '+y).join(' ')
 const offset=(i:number)=>n>0?i/n*100:50
 return <section className="panel chart">
 <div className="sectionHead"><h2>逐小時預報</h2><div className="tabs">{modes.map(([t],i)=><button key={i} aria-pressed={i===mode} onClick={()=>{set(i);show(null)
 const [page,query]=location.hash.split('?')
 const q=new URLSearchParams(query)
 if(i)q.set('metric',modes[i][1]);else q.delete('metric')
 history.replaceState(history.state,'',(page||'#overview')+(q.size?'?'+q.toString().replace('hours=','hours'):''))}}>{t}</button>)}</div></div>
 {usable?<><div className="plot" role="slider" aria-label="逐小時預報時間" aria-valuemin={0} aria-valuemax={n} aria-valuenow={selected??0} aria-valuetext={hrs[selected??0].time+' '+fmt(vals[selected??0])+unit} tabIndex={0} onKeyDown={e=>{if(['ArrowRight','ArrowLeft'].includes(e.key)){show(Math.max(0,Math.min(n,(selected??0)+(e.key==='ArrowRight'?1:-1))));e.preventDefault()}if(e.key==='Escape')show(null)}} onPointerMove={e=>{const r=e.currentTarget.getBoundingClientRect();show(Math.max(0,Math.min(n,Math.round((e.clientX-r.left)/r.width*n))))}} onPointerDown={e=>{const r=e.currentTarget.getBoundingClientRect();show(Math.round((e.clientX-r.left)/r.width*n))}} onBlur={()=>show(null)} onPointerLeave={e=>{if(e.pointerType==='mouse')show(null)}}>
 <svg viewBox="0 0 660 200" preserveAspectRatio="none" className="lines" aria-hidden="true">

 {[40,82,124,165].map(y=><path key={y} d={'M0 '+y+'h660'} stroke="var(--line)" strokeDasharray="4 5"/>)}
 <path d={line} fill="none" stroke={color} strokeWidth="2" vectorEffect="non-scaling-stroke"/>
 {pts.map(([x,y],i)=>vals[i]!=null&&<rect key={i} x={x-2.5} y={y-2.5} width="5" height="5" fill={color}/>)}
 </svg>
 {days.map(i=><div key={i} className={'tick '+(i%6&&i!==n?'minor':'')} style={{left:offset(i)+'%'}}>
 {vals[i]!=null&&<div className="mark" style={{top:pts[i][1]/2+'%',borderColor:color}}><b>{fmt(vals[i],mode===1?0:1)}{mode===0?'°':mode===1?'%':''}</b></div>}
 <div className="xlabel"><WeatherIcon code={hrs[i].icon}/>{hrs[i].time.slice(11,16)}</div></div>)}
 {selected!==null&&<div className="hair" style={{left:offset(selected)+'%'}}>{vals[selected]!=null&&<span style={{top:pts[selected][1]/2+'%',background:color}}/>}<div style={{transform:'translateX(-'+(selected<4?12:selected>n-4?88:50)+'%)'}}>{hrs[selected].time.slice(5,16).replace('-','/')}<br/><strong>{fmt(vals[selected])} {unit}</strong></div></div>}
 </div>
 <div className="credit"><span>{mode===2?'風速 km/h　':''}{failed?'暫存預報':'全澳預報'}　{data.issued.slice(5).replace('-','/')} 發布</span>
 <button onClick={()=>download('澳門逐小時預報',[['澳門時間','氣溫 (°C)','濕度 (%)','風速 (km/h)'],...hrs.map(h=>[h.time,h.temp,h.rh,h.wind])])}><Download size={15}/>CSV</button></div></>:<div className="empty">暫無有效的逐小時{modes[mode][0]}預報</div>}
 </section>
}
export function useWeek(enabled:boolean,today:string,refreshKey:number,report:Weekly|null){
 const [saved,save]=useState<Weekly|null>(null)
 const [retry,again]=useState(0)
 const [loading,setLoading]=useState(true)
 const [failed,fail]=useState(false)
 useEffect(()=>{
  if(!enabled)return
  let alive=true,running=false,last=0
  async function load(){
   if(document.hidden||running||Date.now()-last<300000)return
   running=true
   last=Date.now()
   setLoading(true)
   const day=local(last).slice(0,10)
   let result:Weekly={days:[],issued:''}
   // A distinct five-minute URL also avoids responses cached without CORS headers.
   for(const suffix of ['?week='+Math.floor(last/300000),'?retry='+last,'']){
    if(!alive)return
    try{
     result=bestWeek(day,result,parseWeek(await readJSON(bureau+'main.json'+suffix,11000)))
     if(result.days.length===7)break
    }catch{/* Keep any valid days while trying a second request. */}
   }
   running=false
   if(!alive)return
   save(old=>bestWeek(day,old,result))
   fail(!result.days.length)
   setLoading(false)
  }
  load()
  const timer=setInterval(load,60000)
  document.addEventListener('visibilitychange',load)
  return()=>{alive=false;clearInterval(timer);document.removeEventListener('visibilitychange',load)}
 },[enabled,today,refreshKey,retry])
 return {week:bestWeek(today,report,saved),loading,failed,retry:()=>again(n=>n+1)}
}

export function Week({forecast,today,full=false}:{forecast:ReturnType<typeof useWeek>,today:string,full?:boolean}){
 const {week:report,loading,failed,retry}=forecast
 const [open,setOpen]=useState('')
 const days=report.days.filter(d=>d.date>=today)
 const min=Math.min(...days.map(d=>d.lo??Infinity)),max=Math.max(...days.map(d=>d.hi??-Infinity))
 function row(d:Day){
 const opened=open===d.date
 const label=d.date===today?'今日':'週'+d.weekday
 return <div key={d.date} className={'day '+(opened?'opened':'')}>
 <button aria-expanded={opened} onClick={()=>setOpen(opened?'':d.date)} className="dayBtn" aria-label={[label,d.date,d.desc,d.lo!=null&&d.hi!=null?d.lo+'至'+d.hi+'度':''].join(' ')}>
 <strong>{label}</strong><span className="date">{d.date.slice(5).replace('-','/')}</span><WeatherIcon code={d.icon} desc={d.desc}/>
 <span className="low">{d.lo??'—'}°</span><span className="track">{d.lo!==null&&d.hi!==null&&<i style={{left:100*(d.lo-min)/Math.max(1,max-min)+'%',right:100*(max-d.hi)/Math.max(1,max-min)+'%'}}/>}</span><b>{d.hi??'—'}°</b>
 <ChevronDown size={16}/></button>
 {opened&&<div className="detail">{d.desc}<p>相對濕度 {d.rhmin??'—'}% 至 {d.rhmax??'—'}%</p></div>}
 </div>
 }
 return <section className={'panel week '+(full?'full':'')}><div className="sectionHead"><h2>{full?"七日天氣預報":"三日預報"}</h2>{!full&&<a className="moreWeather" href="#forecast">七日預報 ›</a>}{full&&report.issued&&<span className="date">{report.issued.slice(5).replace('-','/')} 發布</span>}</div>
 {days.length>0&&(full?days:days.slice(0,3)).map(row)}
 {(!days.length||full&&days.length<7||failed&&report.issued.slice(0,10)<today)&&<div className="weekStatus" role="status">
  <span>{loading?'正在讀取氣象局七日預報…':!days.length?'暫時未能取得有效預報。':days.length<7?'目前有 '+days.length+' 天有效預報。':'未能更新，請留意發布時間。'}</span>
  {!loading&&<button onClick={retry}>重新讀取</button>}
  <a href="https://www.dsmg.gov.mo/zh-hant/weather-forecast" target="_blank" rel="noreferrer">氣象局預報 ↗</a>
 </div>}</section>
}
