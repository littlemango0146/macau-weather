import {useEffect,useRef,useState} from 'react'
import {ArrowUpRight,CloudRain,ChartSpline,RadioTower,Download} from 'lucide-react'
import {epoch,local,type Station,type Report} from '../lib/weather'
import {rainSum} from '../lib/insights'
import {useSeries} from './use-series'
import {HistoryChart} from './station-map'
import {fmt} from './visuals'
import {download} from './forecast'
import {radar,fetchImages} from '../lib/remote-images'
import type {Frame} from '../lib/imagery'
import {Picture} from './regional'
import './insights.css'

const stamp=(time:string)=>time.slice(5,16).replace('-','/')
type Props={report:Report,refreshKey:number}
export function RainMonitor({report,refreshKey}:Props){
 const history=useSeries(report.time,refreshKey)
 const [hours,set]=useState(3)
 const gauges=report.stations.filter(s=>history?.[s.code]?.rain||s.rain!=null)
 const end=gauges.flatMap(s=>history?.[s.code]?.rain?.map(([t])=>t)??[]).filter(t=>t.endsWith(':00')&&epoch(t)<=Date.now()).sort().at(-1)
 if(!end)return <div className="panel empty">{history?'未能取得逐時雨量，請稍後重新整理。':'正在讀取各站逐時雨量…'}</div>
 const start=local(epoch(end)-hours*3600000)
 const rows=gauges.map(s=>({...s,mm:rainSum(history?.[s.code]?.rain??[],end,hours)})).sort((a,b)=>(b.mm??-1)-(a.mm??-1))
 const max=rows[0]?.mm,wet=rows.filter(s=>s.mm!=null&&s.mm>0).length
 const count=rows.filter(s=>s.mm!=null).length
 const top=rows.filter(s=>s.mm===max)
 return <section className="panel rainBoard">
  <div className="sectionHead"><h2><CloudRain/>各站累積雨量</h2><button className="moreWeather" onClick={()=>download('澳門雨量_'+hours+'h_'+end.replace(/\D/g,''),[['測站','開始時間','結束時間','雨量 (mm)'],...rows.map(s=>[s.name,start,end,s.mm])])}><Download size={15}/> CSV</button></div>
  <div className="rainPeriods">{[1,3,6,24].map(h=><button key={h} aria-pressed={hours===h} onClick={()=>set(h)}>{h} 小時</button>)}</div>
  <p>{stamp(start)} 至 {stamp(end)}　澳門時間</p>
  {Date.now()-epoch(end)>90*60000&&<p className="notice">資料可能延遲，請留意截止時間。</p>}
  <div className="rainLead" aria-live="polite">
   <strong>{!count?'暫無完整記錄':max?top[0].name+(top.length>1?'等 '+top.length+' 站並列':'')+'最高 '+fmt(max)+' mm':'有完整記錄的測站均無降雨'}</strong>
   <span>{wet} 站錄得降雨　·　{count} / {rows.length} 站資料完整</span>
  </div>
  {rows.map(s=><a className="rainRow" key={s.code} href={'#stations?station='+s.code+'&layer=rain'}>
   <small>{s.mm==null?'—':rows.findIndex(r=>r.mm===s.mm)+1}</small>
   <span>{s.name}</span><div><i style={{width:((s.mm??0)/(max||1)*100)+'%'}}/></div>
   <b>{s.mm==null?'缺測':fmt(s.mm)+' mm'}</b><ArrowUpRight size={15}/>
  </a>)}
  <p>按氣象局逐時雨量加總至最近有資料的整點。缺少任何一小時的測站不列入排名。點選站名可查閱歷史記錄。</p>
 </section>
}

const fields=[['temp','氣溫','°C'],['rh','相對濕度','百分點'],['wind','風速','km/h'],['pressure','氣壓','hPa']] as const
const peaks=[['temp','最高氣溫','°C',1],['temp','最低氣溫','°C',-1],['gust','最大陣風','km/h',1],['rain','最高小時雨量','mm',1]] as const
export function Highlights({report}:{report:Report}){
 return <section className="panel peaks"><div className="sectionHead"><h2><RadioTower/>全澳測站速覽</h2><a className="moreWeather" href="#analysis?rain">降雨監測 ›</a></div>
 <div>{peaks.map(([key,title,unit,sign])=>{
  const list=report.stations.filter(s=>s[key]!=null&&s.time===report.time).sort((a,b)=>sign*(b[key]!-a[key]!))
  const s=list[0],ties=list.filter(a=>a[key]===s[key]).length
  return <a key={title} href={key==='rain'?'#analysis?rain':'#stations?station='+(s?.code??'TG')+'&layer='+key}>
   <small>{title}</small><b>{fmt(s?.[key]??null)} <em>{unit}</em></b>
   <span>{!s?'暫無讀數':key==='rain'&&s.rain===0?'各有效站均為零':s.name+(ties>1?'等 '+ties+' 站':'')}</span>
  </a>
 })}</div></section>
}
export function Trends({s,report,refreshKey}:Props&{s:Station}){
 const history=useSeries(report.time,refreshKey)
 const [metric,set]=useState<typeof fields[number][0]>('temp')
 const previous=local(epoch(s.time)-3600000)
 const changes=fields.map(([key,name,unit])=>{
  const old=history?.[s.code]?.[key]?.find(([t])=>t===previous)?.[1]
  const value=s[key]
  const delta=old==null||value==null?null:Math.round((value-old)*10)/10
  return {key,name,unit,delta}
 })
 const summary=changes.filter(c=>c.delta!==null&&c.delta!==0).map(c=>c.name+(c.delta!>0?'上升':'下降')+' '+Math.abs(c.delta!)+' '+c.unit)
 return <section className="panel trends">
  <div className="sectionHead"><h2><ChartSpline/>{s.name} · 一小時變化</h2><small>{previous.slice(11)} – {s.time.slice(11,16)}</small></div>
  <div className="deltaTabs">{changes.map(({key,name,unit,delta})=><button key={key} aria-pressed={key===metric} onClick={()=>set(key)}>
   {name}<b>{delta===null?'—':(delta>0?'+':'')+fmt(delta,key==='rh'?0:1)}</b><small>{unit}</small>
  </button>)}</div>
  <p>{!history?'正在讀取歷史觀測…':summary.length?summary.join('，')+'。':changes.some(c=>c.delta!=null)?'可比較的讀數均維持不變。':'暫無同站一小時前的記錄。'}</p>
  <HistoryChart key={s.code+metric} s={s} all={report.stations} metric={metric} data={history}/>
 </section>
}

export function MiniRadar({refreshKey}:{refreshKey:number}){
 const [frame,set]=useState<Frame>(),[loaded,show]=useState(''),[error,fail]=useState(false)
 const ref=useRef<HTMLAnchorElement>(null)
 useEffect(()=>{
  let alive=true,visible=false
  async function get(){
   if(document.hidden||!visible)return
   try{
    const album=(await fetchImages('radarMap',radar))[radar]
    if(alive){set(album.frames.at(-1));fail(false)}
   }catch{if(alive)fail(true)}
  }
  const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible)get()},{rootMargin:'160px'})
  observer.observe(ref.current!)
  const timer=setInterval(get,120000)
  document.addEventListener('visibilitychange',get)
  return()=>{alive=false;observer.disconnect();clearInterval(timer);document.removeEventListener('visibilitychange',get)}
 },[refreshKey])
 return <div className="miniWrap"><a className="miniRadar" ref={ref} href="#analysis" aria-label="開啟珠三角雷達動畫">
 {frame&&!error&&<Picture key={frame.url} id={radar} frame={frame} title="珠三角雷達" show={loaded===frame.url} done={()=>show(frame.url)} error={()=>fail(true)}/>}
 {error||!frame||frame.url!==loaded?<span>{error?'雷達暫未載入 · 查看其他圖源 ›':'載入雷達中…'}</span>:<b>{Date.now()-epoch(frame.time)>1800000?'延遲 · ':''}查看動畫 ›</b>}
 </a><small><a href="https://www.rainviewer.com/">RainViewer</a> · OpenFreeMap / OpenMapTiles · <a href="https://www.openstreetmap.org/copyright">© OSM</a></small></div>
}
