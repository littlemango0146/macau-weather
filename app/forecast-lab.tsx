import {useState} from 'react'
import {Base,Credit,date,useFeed} from './pro-common'
import {grid,gridUrl,modelUrl,variables} from '../lib/pro'
import {local} from '../lib/weather'
import {download} from './forecast'
import {fmt} from './visuals'

import {FieldMap,ramp} from './field-map'
const cities:Record<number,string>={850:'低層氣流及季候風',700:'中低層氣流',500:'中層槽脊及引導氣流',200:'高空急流'}
const safe=(x:any)=>Number.isFinite(x)?Number(x):null
export function Upper({refreshKey}:{refreshKey:number}){
 const [level,set]=useState(500),[hour,seek]=useState(0),[point,pick]=useState(31),[field,change]=useState(0)
 const feed=useFeed(gridUrl(level),refreshKey,1800000)
 const raw=feed.data
 const valid=Array.isArray(raw)&&raw.length===63&&raw.every(r=>r.hourly?.time?.[hour]===raw[0]?.hourly?.time?.[hour]&&r.hourly?.time?.[hour])
 const time=valid?raw[0].hourly.time[hour]:''
 const values=grid.map((_,i)=>['temperature','wind_speed','geopotential_height','wind_direction'].map(v=>valid?safe(raw[i].hourly[v+'_'+level+'hPa']?.[hour]):null))
 const nums=values.map(row=>row[field]).filter((n):n is number=>n!==null)
 const lo=Math.floor(Math.min(...nums)),hi=Math.max(lo+1,Math.ceil(Math.max(...nums)))
 const interval=level===200?120:level===500?60:30
 const titles=['氣溫','風速','位勢高度'],units=['°C','km/h','m']
 const [lat,lon]=grid[point]
 return <section className="pro">
 <div className="proTabs">{[850,700,500,200].map(l=><button key={l} aria-pressed={l===level} onClick={()=>set(l)}>{l} hPa</button>)}</div>
 {feed.notice}
 {raw&&(!valid||!nums.length)&&<p>未取得完整高空資料，請切換高度或重新整理。</p>}
 {valid&&nums.length>0&&<div className="proGrid">
 <div className="panel"><div className="proTop"><b>GFS · {level} hPa</b><span>{date(time)} 有效</span></div>
 <svg className="proMap upper" viewBox="0 0 900 675" role="img" aria-label="華南高空模式預報，點選網格查看讀數" onClick={e=>{
  const r=e.currentTarget.getBoundingClientRect()
  pick(Math.round((e.clientX-r.left)/r.width*8)+9*Math.round((e.clientY-r.top)/r.height*6))
 }}>
 <FieldMap {...{values,lo,hi,interval,field}}/>
 {values.map(([,wind,,dir],i)=>{
  const x=i%9*112.5,y=Math.floor(i/9)*112.5
  const size=wind==null?0:Math.min(1.7,.65+wind/120)
  return <g key={i} transform={`translate(${Math.min(873,Math.max(27,x))} ${Math.min(648,Math.max(27,y))})`}>
   {i===point&&<circle r="26" fill="#16223370" stroke="white" strokeWidth="3"/>}
   {dir!=null&&wind!=null&&wind>0&&<path d="M0 -16V15M-8 6L0 15L8 6" fill="none" stroke="#09283c" strokeWidth="3.8" strokeLinecap="round" strokeLinejoin="round" transform={`rotate(${dir}) scale(${size})`}/>}
  </g>
 })}
 <Base west={101.55} north={31.19} width={24} upper/>
 </svg>
 <div className="proRamp">{ramp.map((c,i)=><span key={c} style={{borderTop:'9px solid '+c}}>{Math.round(lo+(hi-lo)*i/6)}</span>)}</div>
 <p className="proNote">色階為{titles[field]}（{units[field]}），按本圖範圍調整。深色等高線間隔 {interval} m。箭頭指向風吹去的方向，長度示意風速。</p>
 <input type="range" min="0" max="24" value={hour} onChange={e=>seek(+e.target.value)} aria-label="高空圖有效時間"/>
 <div className="proTop"><span>{date(raw[0].hourly.time[0])}</span><b>+{hour} 小時</b><span>{date(raw[0].hourly.time[24])}</span></div>
 </div>
 <aside className="panel"><h2>華南高空預報</h2><p>{level} hPa · {cities[level]}</p>
 <div className="proTabs">{titles.map((t,i)=><button key={t} aria-pressed={field===i} onClick={()=>change(i)}>{t}</button>)}</div>
 <p>點選圖中位置查看鄰近網格</p>
 <strong>{point===31?'澳門附近 · ':''}{lat.toFixed(2)}°N　{lon.toFixed(2)}°E</strong>
 <div className="proList">{[...titles,'風向（來向）'].map((t,i)=><div key={t}>{t}<b>{fmt(values[point][i],i<2?1:0)} {units[i]??'°'}</b></div>)}</div>
 <button className="proLink" onClick={()=>pick(31)}>返回澳門</button>
 <p className="proNote">本站以 3° 間距抽樣，色階經插值平滑處理，適合查看區域形勢。高地的低層等壓面可能在地面以下。時間軸從查詢時的整點起算，並非起報時間。底圖 Natural Earth。</p></aside></div>}
 <Credit stamp={feed.stamp}/></section>
}

const names=['氣溫','每小時雨量','風速','海平面氣壓']
const units=['°C','mm','km/h','hPa']
const models=['gfs_global','ecmwf_ifs025']
const colors=['#1889eb','#ec8438']
export function Models({refreshKey}:{refreshKey:number}){
 const feed=useFeed(modelUrl,refreshKey,1800000)
 const [field,change]=useState(0),[duration,range]=useState(48),[index,seek]=useState(0)
 const h=feed.data?.hourly
 const start=local(feed.stamp??Date.now()).slice(0,13).replace(' ','T')+':00'
 const times:string[]=h?.time?.filter((t:string)=>t>=start)?.slice(0,duration+1)??[]
 const rows=times.map(t=>models.map(m=>safe(h[variables[field]+'_'+m]?.[h.time.indexOf(t)])))
 const vals=rows.flat().filter((v):v is number=>v!=null)
 const min=field===1?0:Math.floor(Math.min(...vals)),max=Math.max(min+1,Math.ceil(Math.max(...vals)))
 const n=times.length-1,idx=Math.min(index,n)
 const x=(i:number)=>i/n*100,y=(v:number)=>100*(max-v)/(max-min)
 const gap=rows.map(([a,b])=>a==null||b==null?-1:Math.abs(a-b))
 const peak=gap.indexOf(Math.max(...gap))
 const unit=units[field]
 return <section className="pro">
 <div className="proTop"><h2>澳門 · 數值預報比較</h2><div className="proTabs">{[24,48,72].map(t=><button key={t} onClick={()=>{range(t);seek(0)}} aria-pressed={duration===t}>{t} h</button>)}</div></div>
 {feed.notice}
 {feed.data&&(!vals.length||n<1)&&<p>暫無可用的模式預報。</p>}
 {n>0&&vals.length>0&&<div className="panel">
 <div className="proTop"><div className="proTabs">{names.map((v,i)=><button key={v} aria-pressed={field===i} onClick={()=>change(i)}>{v}</button>)}</div>
 <button className="proLink" onClick={()=>download('澳門模式比較_'+names[field],[['澳門時間','GFS '+unit,'ECMWF IFS '+unit],...rows.map((r,i)=>[times[i],...r])])}>下載 CSV</button></div>
 <div className="proRead"><strong>{date(times[idx])}</strong>{['GFS','ECMWF IFS'].map((m,i)=><b key={m} style={{borderLeft:'4px solid '+colors[i]}}>{m}　{fmt(rows[idx][i],field===1?2:1)} {unit}</b>)}</div>
 <div className="proPlot" onPointerMove={e=>{if(e.pointerType==='mouse'){const r=e.currentTarget.getBoundingClientRect();seek(Math.max(0,Math.min(n,Math.round((e.clientX-r.left)*n/r.width))))}}} onClick={e=>{const r=e.currentTarget.getBoundingClientRect();seek(Math.round((e.clientX-r.left)*n/r.width))}}>
 {[0,1,2,3,4].map(i=><span key={i} style={{top:i*25+'%'}}>{Number((max-(max-min)*i/4).toFixed(2))}</span>)}
 <svg viewBox="0 0 100 100" preserveAspectRatio="none" width="100%" height="100%">
 {colors.map((c,j)=><path key={c} stroke={c} strokeWidth="2.6" vectorEffect="non-scaling-stroke" fill="none" strokeLinejoin="round" d={rows.map((r,i)=>r[j]==null?'':(rows[i-1]?.[j]==null?'M':'L')+x(i)+' '+y(r[j]!)).join(' ')}/>)}
 </svg><i style={{left:x(idx)+'%'}}/>
 {colors.map((c,j)=>rows[idx][j]!=null&&<b key={c} style={{left:x(idx)+'%',top:y(rows[idx][j]!)+'%',background:c}}/>)}
 </div>
 <input type="range" aria-label="模式預報時間" min={0} max={n} value={idx} onChange={e=>seek(+e.target.value)}/>
 <div className="proTop">{[0,Math.floor(n/2),n].map(i=><span key={i}>{date(times[i])}</span>)}</div>
 {gap[peak]>=0?<button className="peakGap" onClick={()=>seek(peak)}>最大模式差距　{date(times[peak])}　{fmt(gap[peak],field===1?2:1)} {unit} ›</button>:<p>未有兩個模式的同步資料。</p>}
 <p className="proNote">比較澳門附近的 NOAA GFS 與 ECMWF IFS 0.25° 網格預報。雨量為截至所示時間的前一小時總量。模式差距不代表預報誤差或降雨機率。</p>
 </div>}
 <Credit stamp={feed.stamp}/></section>
}
