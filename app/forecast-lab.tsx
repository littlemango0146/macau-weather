import {useEffect,useMemo,useState} from 'react'
import {Base,Credit,date,useFeed,nearCity,upperExtent} from './pro-common'
import {grid,gridUrl,modelUrl,variables} from '../lib/pro'
import {local} from '../lib/weather'
import {download} from './forecast'
import {fmt} from './visuals'

import {Contours,Shading,ramp} from './field-map'
import {ChevronLeft,ChevronRight,Pause,Play,LocateFixed,MapPin,Wind,Layers} from 'lucide-react'
import './upper.css'
const cities:Record<number,string>={850:'低層氣流及季候風',700:'中低層氣流',500:'中層槽脊及引導氣流',200:'高空急流'}
const safe=(x:any)=>Number.isFinite(x)?Number(x):null
const labels=['氣溫','風速','位勢高度','風向（來向）']
const suffix=['°C','km/h','m','°']
const variablesAtLevel=['temperature','wind_speed','geopotential_height','wind_direction']
const clamp=(v:number,max:number)=>Math.min(max,Math.max(0,v))
export function Upper({refreshKey}:{refreshKey:number}){
 const [level,set]=useState(500),[hour,seek]=useState(0),[point,pick]=useState(31),[field,change]=useState(0)
 const [wind,toggleWind]=useState(true),[lines,toggleLines]=useState(true),[playing,play]=useState(false)
 const feed=useFeed(gridUrl(level),refreshKey,1800000)
 const raw=feed.data
 // All 25 slices use one colour range so the same shade keeps its meaning during playback.
 const series=useMemo(()=>{
  const times=raw?.[0]?.hourly?.time
  if(!Array.isArray(raw)||raw.length!==grid.length||!Array.isArray(times)||times.length!==25||
    !raw.every(r=>times.every((t,i)=>typeof t==='string'&&r?.hourly?.time?.[i]===t)))return null
  const slices=times.map((_,h)=>grid.map((_,i)=>variablesAtLevel.map(v=>safe(raw[i].hourly[v+'_'+level+'hPa']?.[h]))))
  const nums=slices.flatMap(slice=>slice.map(row=>row[field])).filter((n):n is number=>n!=null)
  if(!nums.length)return null
  const step=Math.max(1,Math.ceil((Math.max(...nums)-Math.min(...nums))/6))
  const lo=Math.floor((Math.min(...nums)+Math.max(...nums))/2)-3*step
  const hi=Math.max(lo+step*6,Math.ceil(Math.max(...nums)))
  return {times,slices,lo,hi}
 },[raw,level,field])
 useEffect(()=>{
  if(!playing||!series)return
  const timer=setInterval(()=>seek(h=>(h+1)%25),850)
  return()=>clearInterval(timer)
 },[playing,series])
 const go=(i:number)=>{play(false);seek(clamp(i,24))}
 const interval=level===200?120:level===500?60:30
 const [lat,lon]=grid[point]
 const row=series?.slices[hour][point]
 const values=series?.slices[hour]
 const time=series?date(series.times[hour]):''
 const read=(idx:number)=>fmt(row?.[idx]??null,idx<2?1:0)
 const x=(i:number)=>clamp(i%9*112.5-31,838)+31
 const y=(i:number)=>clamp(Math.floor(i/9)*112.5-31,613)+31
 return <section className="pro upperLab">
  <div className="upperHeader">
   <h2>華南高空預報 <small>GFS</small></h2>
   <div className="upperLevels" role="group" aria-label="氣壓層">{[850,700,500,200].map(l=><button key={l} aria-pressed={l===level} onClick={()=>{play(false);set(l)}}>{l} <span>hPa</span></button>)}</div>
  </div>
  {feed.notice}
  {raw&&!series&&<p role="status">未取得完整高空資料，請切換高度或重新整理。</p>}
  {series&&values&&row&&<div className="upperLayout">
   <div className="panel upperChart">
    <div className="upperTop">
     <div className="upperFields" role="group" aria-label="色階要素">{labels.slice(0,3).map((name,i)=><button key={i} aria-pressed={field===i} onClick={()=>change(i)}>{name}</button>)}</div>
     <div className="upperLayers">
      <button aria-label="風向箭頭" title="風向箭頭" aria-pressed={wind} onClick={()=>toggleWind(!wind)}><Wind size={18}/></button>
      <button aria-label="等高線" title="等高線" aria-pressed={lines} onClick={()=>toggleLines(!lines)}><Layers size={18}/></button>
     </div>
    </div>
    <div className="upperFrame" tabIndex={0} role="group" aria-label="華南高空圖，點選位置或用方向鍵移動至鄰近網格"
     onKeyDown={e=>{
      const col=point%9,r=Math.floor(point/9)
      const targets:Record<string,number>={ArrowLeft:r*9+clamp(col-1,8),ArrowRight:r*9+clamp(col+1,8),ArrowDown:clamp(r+1,6)*9+col,ArrowUp:clamp(r-1,6)*9+col,Home:31}
      if(e.key in targets){e.preventDefault();pick(targets[e.key])}
     }}
     onClick={e=>{
      const r=e.currentTarget.getBoundingClientRect()
      pick(clamp(Math.round((e.clientX-r.left)/r.width*8),8)+9*clamp(Math.round((e.clientY-r.top)/r.height*6),6))
     }}>
     <Shading values={values} field={field} lo={series.lo} hi={series.hi}/>
     <svg viewBox="0 0 900 675" role="img" aria-label={level+' hPa '+labels[field]+' · '+time}>
      <defs>
       <pattern id="upperGrid" width="112.5" height="112.5" patternUnits="userSpaceOnUse"><path d="M0 112.5V0H112.5" fill="none" stroke="white" strokeOpacity=".2" strokeWidth="2" strokeDasharray="5 6"/></pattern>
      </defs>
      <rect width="900" height="675" fill="url(#upperGrid)"/>
      {lines&&<Contours values={values} interval={interval}/>}
      {wind&&<g className="upperVectors">{values.map(([,speed,,dir],i)=>{
       if(speed==null||dir==null||speed===0||nearCity(x(i),y(i),28))return null
       const size=.7+Math.min(1,speed/160)*.7
       return <path key={i} d="M-3 -18H3V2L12 -2L0 19L-12 -2L-3 2Z" strokeLinejoin="round" stroke="#102646" strokeWidth="2" fill="#fff" transform={`translate(${x(i)} ${y(i)}) rotate(${dir}) scale(${size})`}/>
      })}</g>}
      <Base {...upperExtent} upper/>
      <circle cx={x(point)} cy={y(point)} r={point===31?20:21} fill="none" stroke="#fff" strokeWidth="4"/>
     </svg>
    </div>
    <div className={field===2?"upperLegend tallValues":"upperLegend"}>
     <b>{suffix[field]}</b><div><i style={{background:'linear-gradient(90deg,'+ramp.join(',')+')'}}/>
     <div>{ramp.map((c,i)=><span key={c}>{Math.round(series.lo+(series.hi-series.lo)*i/6)}</span>)}</div></div>
    </div>
    <div className="upperTime"><strong>{time} <small>澳門時間</small></strong><div>
     <button aria-label="上一小時" disabled={!hour} onClick={()=>go(hour-1)}><ChevronLeft size={20}/></button>
     <button className="upperPlay" aria-label={playing?'暫停預報':'播放預報'} onClick={()=>{if(!playing&&hour===24)seek(0);play(!playing)}}>{playing?<Pause size={16} fill="currentColor"/>:<Play size={16} fill="currentColor"/>}</button>
     <button aria-label="下一小時" disabled={hour===24} onClick={()=>go(hour+1)}><ChevronRight size={20}/></button>
    </div></div>
    <input type="range" min="0" max="24" value={hour} aria-valuetext={time} onChange={e=>go(+e.target.value)} aria-label="高空圖有效時間"/>
    <div className="upperTicks">{[0,6,12,18,24].map(i=><button key={i} onClick={()=>go(i)}>{i===0?'起始':'+'+i+' h'}</button>)}</div>
   </div>
   <aside>
    <section className="panel upperData">
     <div className="pointTop"><strong><MapPin size={18}/>{point===31?'澳門附近':'所選格點'}</strong><button disabled={point===31} onClick={()=>pick(31)}><LocateFixed size={16}/>返回澳門</button></div>
     <small>{lat.toFixed(2)}°N　{lon.toFixed(2)}°E</small>
     <div className="pointStats">{labels.map((name,i)=><div key={name} className={field===i?'chosen':''}><span>{name}</span><strong>{read(i)} <small>{suffix[i]}</small></strong></div>)}</div>
     <p>點選地圖，可查看附近格點的預報。</p>
    </section>
    <section className="panel upperNotes">
     <h3>{level} hPa · {cities[level]}</h3>
     <p>{labels[field]}色階在 24 小時內固定。{wind&&'箭頭指向風吹去的方向，長度表示相對風速。'}{lines&&'深色等高線間隔 '+interval+' m。'}</p>
     <details><summary>資料與限制</summary><p>使用 GFS 模式，以 3° 間距取樣，底色經插值平滑處理。適合觀察區域形勢。高地部分等壓面可能位於地面以下。時間軸由查詢時段的整點開始。底圖 Natural Earth。</p></details>
    </section>
   </aside>
  </div>}
  <Credit stamp={feed.stamp}/>
 </section>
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
