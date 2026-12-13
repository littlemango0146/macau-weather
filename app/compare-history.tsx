import {useEffect,useMemo,useRef,useState,type PointerEvent} from 'react'
import {ChartSpline,Download,Maximize2,X} from 'lucide-react'
import type {History} from '../lib/history'
import {local,epoch,type Station} from '../lib/weather'
import {fmt} from './visuals'
import {download} from './forecast'
import './compare-history.css'

type Props={selected:Station,stations:Station[],data:History,field:string,label:string,unit:string}
const colors=['var(--blue)','var(--compareB)','var(--compareC)']
export function CompareHistory(props:Props){
 const [open,setOpen]=useState(false)
 return <><button className="inspectHistory" onClick={()=>setOpen(true)} aria-haspopup="dialog"><Maximize2 size={14}/>放大比較</button>
 {open&&<Comparison {...props} close={()=>setOpen(false)}/>}</>
}

function Comparison({selected,stations,data,field,label,unit,close}:Props&{close:()=>void}){
 const ref=useRef<HTMLDialogElement>(null)
 const rain=field==='rain'
 const title=rain?'逐時雨量':label
 const [period,range]=useState(24)
 const [cursor,seek]=useState<string|null>(null)
 const end=data[selected.code][field].at(-1)![0]
 const step=rain?60:5
 // The primary station anchors a fixed Macau-time grid. Leave missing slots empty.
 const times=useMemo(()=>{
  const count=period*60/step
  const stop=epoch(end)
  return Array.from({length:count},(_,i)=>local(stop-(count-1-i)*step*60000))
 },[period,end,step])
 const sources=useMemo(()=>stations.map(s=>{
  const records=new Map(data[s.code]?.[field]||[])
  return {...s,available:[...records.values()].some(v=>v!=null),values:times.map(time=>records.get(time)??null)}
 }).filter(s=>s.available),[stations,field,data,times])
 const [others,change]=useState(()=>{
  const defaults=['TG','FM','DC','PE','JA','UM',...sources.map(s=>s.code)]
  return [...new Set(defaults)].filter(c=>c!==selected.code&&sources.some(s=>s.code===c)).slice(0,2)
 })
 const picks=[selected.code,...others]
 const plots=picks.map(code=>sources.find(s=>s.code===code))
 const values=plots.flatMap(s=>s?.values.filter((v):v is number=>v!=null)??[])
 const bottom=rain||!values.length?0:Math.floor(Math.min(...values))
 const top=Math.max(bottom+1,Math.ceil(Math.max(...values)))
 const last=times.length-1
 const index=cursor&&times.includes(cursor)?times.indexOf(cursor):last
 const x=(i:number)=>100*(i+(rain ? .5 : 0))/(rain?times.length:last)
 const y=(v:number)=>100*(top-v)/(top-bottom)
 const read=(i:number)=>seek(times[Math.max(0,Math.min(last,i))])
 function point(e:PointerEvent<HTMLDivElement>){
  const box=e.currentTarget.getBoundingClientRect()
  const fraction=(e.clientX-box.left)/box.width
  read(rain?Math.floor(fraction*times.length):Math.round(fraction*last))
 }
 useEffect(()=>{
  const dlg=ref.current!,previous=document.body.style.overflow
  dlg.showModal()
  document.body.style.overflow='hidden'
  return()=>{dlg.close();document.body.style.overflow=previous}
 },[])
 const exportCSV=()=>download('澳門測站_'+title+'_'+period+'小時_'+end.slice(0,10),[
  ['澳門時間',...plots.flatMap(s=>s?[s.name+' '+title+' ('+unit+')']:[])],
  ...times.map((t,i)=>[t,...plots.flatMap(s=>s?[s.values[i]]:[])])
 ])
 return <dialog ref={ref} className="comparison" aria-labelledby="compareTitle" onCancel={close}
 onClick={e=>{if(e.target===e.currentTarget)close()}}>
 <div className="comparisonBody">
 <div className="sectionHead"><h2 id="compareTitle"><ChartSpline/>{title}比較</h2>
 <button className="closeCompare" aria-label="關閉比較" onClick={close}><X size={21}/></button></div>
 <div className="compareTools"><div className="tabs">{[6,12,24].map(h=><button key={h} aria-pressed={period===h} onClick={()=>{range(h);seek(null)}}>{h} 小時</button>)}</div>
 <button className="exportSeries" onClick={exportCSV}><Download size={16}/>CSV</button></div>
 <div className="compareLegend">{plots.map((s,k)=><div key={k}>
 <div className="comparePicker"><i style={{background:colors[k]}}/>
 {k===0?<strong>{selected.name}</strong>:<select aria-label={'比較測站 '+k} value={s?.code||''} onChange={e=>{
  const next=others.slice();next[k-1]=e.target.value;change(next)
 }}><option value="">加入測站</option>{sources.filter(t=>!picks.includes(t.code)||t.code===s?.code).map(t=><option key={t.code} value={t.code}>{t.name}</option>)}</select>}</div>
 <div className="compareReadout">{fmt(s?.values[index]??null)} <small>{unit}</small></div>
 </div>)}</div>
 <div className="compareStamp"><span>{times[index].slice(5).replace('-','/')}　澳門時間</span>
 <button disabled={index===last} onClick={()=>seek(null)}>回到最新</button></div>
 {!values.length?<div className="plotMessage">這段時間沒有讀數</div>:<div className="compareGraph" tabIndex={0} role="slider" aria-label={title+'比較時間'} aria-valuemin={0} aria-valuemax={last} aria-valuenow={index}
 aria-valuetext={[times[index],...plots.map(s=>s?s.name+fmt(s.values[index])+unit:'')].join(' ')}
 onPointerMove={point} onPointerDown={point}
 onKeyDown={e=>{
  const target=({ArrowLeft:index-1,ArrowRight:index+1,Home:0,End:last} as Record<string,number>)[e.key]
  if(typeof target==='number'){e.preventDefault();read(target)}
 }}>
 {[0,1,2,3,4].map(t=><div key={t} className="compareRule" style={{top:t*25+'%'}}><span>{Number((top-(top-bottom)*t/4).toFixed(2))}</span></div>)}
 <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
 {plots.map((s,k)=>{
  if(!s)return null
  const count=plots.filter(Boolean).length
  const width=80/times.length/count
  const pos=plots.slice(0,k).filter(Boolean).length
  if(rain)return <g key={k} fill={colors[k]}>{s.values.map((v,i)=>v==null?null:<rect key={i} x={x(i)+(pos-count/2)*width} y={y(v)} height={100-y(v)} width={width*.91}/>)}</g>
  const d=s.values.map((v,i)=>v==null?'':(s.values[i-1]==null?'M':'L')+x(i)+' '+y(v)).join(' ')
  return <path key={k} fill="none" stroke={colors[k]} strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" d={d}/>
 })}
 </svg>
 <div className="compareCursor" style={{left:x(index)+'%'}}>{plots.map((s,k)=>{
  const v=s?.values[index]
  return v!=null&&<i key={k} style={{top:y(v)+'%',background:colors[k]}}/>
 })}</div>
 {[0,1,2,3,4].map(t=>{const i=Math.min(last,Math.round(times.length*t/4));return <div className="compareTick" key={t} style={{left:x(i)+'%'}}>{times[i].slice(11)}</div>})}
 </div>}
 <p className="compareHelp">拖動圖表查看同一時刻的讀數。{rain?'每小時一筆':'每 5 分鐘一筆'}，「—」表示沒有讀數。</p>
 </div></dialog>
}
