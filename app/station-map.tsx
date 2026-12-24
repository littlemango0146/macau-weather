import {useEffect,useRef,useState,type PointerEvent} from 'react'
import {MapPin,Plus,Minus,LocateFixed,Navigation,Wind,CloudRain,ChartSpline,RadioTower,ChevronDown,Maximize2,Minimize2,X} from 'lucide-react'
import {epoch,unmonitored,type Station} from '../lib/weather'
import {type History} from '../lib/history'
import {useSeries} from './use-series'
import coords from '../lib/stations.json'
import {fmt} from './visuals'
import {CompareHistory} from './compare-history'
import './station-map.css'
import {Outline} from './outline'

const layers=[['wind','風速','km/h',[10,20,30,40]],['gust','陣風','km/h',[15,30,45,60]],['temp','氣溫','°C',[15,20,25,30]],['rh','濕度','%',[50,65,80,90]],['rain','小時雨量','mm',[0.1,5,15,30]],['total','累積雨量','mm',[0.1,10,30,60]],['pressure','氣壓','hPa',[995,1005,1015,1025]]] as const
type Key=typeof layers[number][0]
const tempLabels={temp:'即時',hi:'今日最高',lo:'今日最低'}
type Reading=keyof typeof tempLabels
const temperatures=['#50c0ed','#77d17d','#ffe15b','#ffac54','#ff782f']
const palette=['#136db5','#067d73','#956109','#c04919','#a83364']
const blues=['#247579','#1474ac','#195fbd','#594cc1','#8234a3']
const geo:Record<string,number[]>=coords
const merc=(lat:number)=>Math.asinh(Math.tan(lat*Math.PI/180))
function project(lon:number,lat:number,hq:boolean){
 if(hq)return [(lon-113.483)*4096/360,(merc(22.124)-merc(lat))*2048/Math.PI]
 return [(lon-113.555)*4096/360,(merc(22.166)-merc(lat))*2048/Math.PI]
}
function clamp(v:number,a:number,b:number){return Math.min(b,Math.max(a,v))}
function Markers({rows,selected,onPick,layer,reading,chooseReading}:{reading:Reading,chooseReading:(v:Reading)=>void,rows:Station[],selected:Station,onPick:(c:string,expanded:boolean)=>void,layer:typeof layers[number]}){
 const [key,name,unit,defaultLimits]=layer
 const field=key==='temp'?reading:key
 const title=key==='temp'?tempLabels[reading]+name:name
 const wind=key==='wind'||key==='gust'
 const thermal=key==='temp'
 const limits=thermal?[13,18,23,28]:defaultLimits
 const colors=thermal?temperatures:['rain','total','rh'].includes(key)?blues:palette
 const ref=useRef<HTMLDivElement>(null)
 const [size,resize]=useState([765,568]),[view,pan]=useState({x:0,y:0,z:1}),[wide,toggle]=useState(false)
 const fingers=useRef(new Map<number,number[]>())
 const [w,h]=size
 useEffect(()=>{
  const obs=new ResizeObserver(([e])=>resize([e.contentRect.width,e.contentRect.height]))
  obs.observe(ref.current!)
  const esc=(e:KeyboardEvent)=>{if(e.key==='Escape'&&!document.querySelector('dialog[open]'))toggle(false)}
  window.addEventListener('keydown',esc)
  return ()=>{obs.disconnect();window.removeEventListener('keydown',esc)}
 },[])
 useEffect(()=>{
  if(!wide)return
  const old=document.body.style.overflow
  document.body.style.overflow='hidden'
  return()=>{document.body.style.overflow=old}
 },[wide])
 const hq=selected.region==="合作區"
 const scale=hq?Math.max(1,Math.min((h-96)/1.09,(w-90)/1.09)):Math.max(1,Math.min((h-85)/1.21,(w-66)/.59))
 const k=scale*view.z
 const offX=Math.max(0,(k*3-w)/2),offY=Math.max(0,(1.9*k-h)/2)
 const ox=clamp(view.x,-offX,offX),oy=clamp(view.y,-offY,offY)
 const xy=(lon:number,lat:number)=>{const [x,y]=project(lon,lat,hq);return [w/2+ox+x*k,h/2+oy+y*k]}
 function move(dx:number,dy:number,factor=1,px=0,py=0){
  pan(v=>{
   const z=clamp(v.z*factor,1,3.8),ratio=z/v.z
   const mx=Math.max(0,(scale*z*3-w)/2),my=Math.max(0,(scale*z*1.9-h)/2)
   return {z,x:clamp((v.x-px)*ratio+px+dx,-mx,mx),y:clamp((v.y-py)*ratio+py+dy,-my,my)}
  })
 }
 function drag(e:PointerEvent<HTMLDivElement>){
  const pts=fingers.current
  const prev=pts.get(e.pointerId)
  if(!prev)return
  const x=e.clientX,y=e.clientY
  const other=[...pts].find(([id])=>id!==e.pointerId)?.[1]
  if(other){
   const ratio=Math.hypot(x-other[0],y-other[1])/Math.max(1,Math.hypot(prev[0]-other[0],prev[1]-other[1]))
   const box=e.currentTarget.getBoundingClientRect()
   move((x-prev[0])/2,(y-prev[1])/2,ratio,(x+other[0]-w)/2-box.left,(y+other[1]-h)/2-box.top)
  }else move(x-prev[0],y-prev[1])
  pts.set(e.pointerId,[x,y])
 }
 const plotted=!wind?rows.filter(s=>s.region!=='橋樑'):rows
 const points=plotted.filter(s=>geo[s.code]).map(s=>{
  const [lon,lat]=geo[s.code],[x,y]=xy(lon,lat),v=s[field]
  const color=v==null?'#697889':colors[limits.filter(n=>v>=n).length]
  return {x,y,s,color,v}
 }).filter(p=>p.x>=0&&p.x<=w&&p.y>=0&&p.y<=h)
 const clear=()=>pan({x:0,y:0,z:1})
 useEffect(()=>{
  if(!geo[selected.code])return
  const [lon,lat]=geo[selected.code],[x,y]=xy(lon,lat)
  if(x<22||x>w-22||y<25||y>h-30)clear()
 },[selected.code])
 return <div className={'mapShell plainMap'+(wide?' wideMap':'')}>
 <div className={"mapStyleRow"+(key==='temp'?' withTemps':'')}>
  {key==='temp'&&<div className="tabs tempMode" role="group" aria-label="氣溫時段">{(Object.keys(tempLabels) as Reading[]).map(t=>
   <button key={t} aria-pressed={t===reading} onClick={()=>chooseReading(t)}>{tempLabels[t]}</button>)}</div>}
  <span><time>{selected.time.slice(11)} 觀測</time><strong>{title} ({unit})</strong></span>
 </div>
 <div ref={ref} className={wide||view.z>1?"mapView":"mapView allowScroll"} role="group" aria-label={hq?'合作區氣象站互動地圖':'澳門氣象站互動地圖'} tabIndex={0}
 onKeyDown={e=>{if(e.target!==e.currentTarget)return;const d:Record<string,number[]>={ArrowLeft:[50,0],ArrowRight:[-50,0],ArrowUp:[0,50],ArrowDown:[0,-50],'+':[0,0,1.3],'-':[0,0,.77]};if(d[e.key]){e.preventDefault();const [x,y,f]=d[e.key];move(x,y,f)}if(e.key==='Home')clear()}}
 onPointerDown={e=>{if((e.target as HTMLElement).closest('button,a')||e.button!==0)return;e.currentTarget.setPointerCapture(e.pointerId);fingers.current.set(e.pointerId,[e.clientX,e.clientY])}}
 onPointerMove={e=>{if(e.pointerType!=="touch"||wide||view.z>1||fingers.current.size>1)drag(e)}} onLostPointerCapture={e=>fingers.current.delete(e.pointerId)} onPointerCancel={e=>fingers.current.delete(e.pointerId)} onPointerUp={e=>fingers.current.delete(e.pointerId)}>
 <Outline width={w} height={h} k={k} ox={ox} oy={oy} points={points} selected={selected} onPick={code=>onPick(code,wide)} title={title} unit={unit} metric={key} wind={wind}/>
 <div className="mapTools">
 <button aria-label="放大地圖" title="放大" disabled={view.z>=3.8} onClick={()=>move(0,0,1.35)}><Plus/></button>
 <button aria-label="縮小地圖" title="縮小" disabled={view.z<=1} onClick={()=>move(0,0,1/1.35)}><Minus/></button>
 <button aria-label="重設地圖" title="重設地圖" onClick={clear}><LocateFixed/></button>
 <button aria-label={wide?'退出大地圖':'展開大地圖'} title={wide?'縮回':'展開'} onClick={()=>{toggle(!wide);clear()}}>{wide?<Minimize2/>:<Maximize2/>}</button>
 </div>
 <div className="mapAttribution"><a href="https://openfreemap.org/" target="_blank" rel="noreferrer">OpenFreeMap</a> · <a href="https://openmaptiles.org/" target="_blank" rel="noreferrer">© OpenMapTiles</a> · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap</a></div>
 </div>
 {wind&&<div className="windNote"><Wind size={15}/>箭頭指向風吹去的方向</div>}
 {thermal?<div className="legend thermal"><strong>氣溫分級 (°C)</strong><div>
 {['炎熱','溫暖','和暖','清涼','寒冷'].map((name,i)=><span key={name}>
  <i style={{background:colors[4-i]}}/><b>{name}</b>{['≥28','23–＜28','18–＜23','13–＜18','＜13'][i]}</span>)}
 </div></div>:<div className="legend"><strong>{title} ({unit})</strong><div>{[...colors,'#697889'].map((col,i)=><span key={i}><i style={{background:col}}/>{i===5?'缺測':i===0?'＜'+limits[0]:i===4?'≥'+limits[3]:limits[i-1]+'–'+limits[i]}</span>)}</div></div>}
 </div>
}
function HistoryChart({s,metric,data,all}:{all:Station[],s:Station,metric:Key,data:History|null}){
 const [active,focus]=useState<number|null>(null)
 const available=data?.[s.code]
 const key=metric==='gust'?'wind':metric==='total'?'rain':metric
 const [,name,unit]=layers.find(l=>l[0]===key)!
 const records=available?.[key]||[]
 const values=records.map(r=>r[1]).filter((v):v is number=>v!=null)
 const end=records.at(-1)?.[0]
 if(!data||!end||!Number.isFinite(epoch(end))||!values.length||Math.abs(epoch(end)-epoch(s.time))>7200000)return <div className="plotMessage">{data?'暫無近期'+name+'記錄':'正在讀取觀測記錄…'}</div>
 const max=Math.max(...values),min=key==='rain'?0:Math.min(...values)
 const n=records.length-1,delta=max-min||1
 const pts=records.map(([,v],i)=>[300*i/Math.max(1,n),v===null?null:84-(v-min)/delta*70])
 const path=pts.map(([x,y],i)=>y===null?'':(i&&pts[i-1][1]!=null?'L':'M')+x+' '+y).join(' ')
 const ind=active!=null&&records[active]?active:null
 return <div className="recordPlot">
 <div><strong><ChartSpline size={17}/>過去 24 小時{key==='rain'?'逐時雨量':name}</strong><CompareHistory selected={s} stations={all} data={data} field={key} label={name} unit={unit}/></div>
 <div className="traces" tabIndex={0} role="slider" aria-label={'過去24小時'+name} aria-valuemin={0} aria-valuemax={n} aria-valuenow={ind??n} aria-valuetext={records[ind??n][0]+' '+fmt(records[ind??n][1])+unit}
 onKeyDown={e=>{if(['ArrowRight','ArrowLeft'].includes(e.key)){focus(clamp((ind??n)+(e.key==='ArrowRight'?1:-1),0,n));e.preventDefault()}if(e.key==='Escape')focus(null)}}
 onPointerMove={e=>{const box=e.currentTarget.getBoundingClientRect();focus(clamp(Math.round(n*(e.clientX-box.left)/box.width),0,n))}}
 onPointerDown={e=>{const box=e.currentTarget.getBoundingClientRect();focus(clamp(Math.round(n*(e.clientX-box.left)/box.width),0,n))}}
 onBlur={()=>focus(null)} onPointerLeave={e=>{if(e.pointerType==='mouse')focus(null)}}>
 <svg width="100%" height="100%" viewBox="0 0 300 88" preserveAspectRatio="none">
 <defs><linearGradient id="recordFill" x2="0" y2="1"><stop stopColor="#2789ff" stopOpacity=".25"/><stop offset="1" stopColor="#2789ff" stopOpacity=".03"/></linearGradient></defs>
 {[14,49,84].map(y=><path key={y} d={'M0 '+y+'h300'} stroke="var(--line)" strokeDasharray="4 3"/>)}
 {key==='rain'?pts.map(([x,y],i)=>y!=null&&<path key={i} d={'M'+x+' 84V'+y} stroke="var(--blue)" strokeWidth={7}/>):<>
 {values.length===records.length&&<path d={path+' L300 88H0Z'} fill="url(#recordFill)"/>}
 <path d={path} fill="none" stroke="var(--blue)" strokeLinejoin="round" strokeWidth="2" vectorEffect="non-scaling-stroke"/></>}
 </svg>
 {ind!=null&&<i style={{left:ind/Math.max(1,n)*100+'%'}}><span style={{transform:ind>n/2?'translateX(-100%)':''}}>{records[ind][0].slice(11)}　{fmt(records[ind][1])} {unit}</span></i>}
 </div>
 <div><span>{records[0][0].slice(11)}</span><span>{fmt(Math.min(...values))} – {fmt(max)} {unit}</span><span>{end.slice(11)}</span></div>
 </div>
}
export function StationMap({rows,selected,onPick,onOpen,time,refreshKey,initialLayer,allStations}:{initialLayer:string|null,allStations:Station[],refreshKey:number,rows:Station[],selected:Station,onPick:(c:string)=>void,onOpen:(c:string)=>void,time:string}){
 const hq=selected.region==='合作區'
 const initialTemp=initialLayer==='hi'||initialLayer==='lo'?initialLayer:'temp'
 const [reading,chooseReading]=useState<Reading>(initialTemp)
 const [metric,layer]=useState<Key>(initialTemp!=='temp'?'temp':layers.find(([k])=>k===initialLayer)?.[0]??(hq?'temp':'wind'))
 const history=useSeries(hq?'':time,refreshKey)
 const s=selected
 const bridgeOnly=rows.every(r=>r.region==='橋樑')
 function switchLayer(k:Key){
  if(s.region==='橋樑'&&k!=='wind'&&k!=='gust'){
   const first=rows.find(r=>r.region!=='橋樑'&&r[k]!=null)
   if(first)onPick(first.code)
  }
  layer(k)
 }
 const displayField=metric==='temp'?reading:metric
 useEffect(()=>{
  if(s.region==='橋樑'&&metric!=='wind'&&metric!=='gust')layer('wind')
 },[s.region,metric])
 const coords=geo[s.code]
 useEffect(()=>{
  if(location.hash.split('?')[0]==='#stations'){
   window.history.replaceState(window.history.state,'','#stations?station='+s.code+'&layer='+displayField+(hq?'&area=hengqin':bridgeOnly?'&area=bridges':''))
  }
 },[s.code,displayField,bridgeOnly,hq])
 const [key,label,unit]=layers.find(x=>x[0]===metric)!
 const [sheet,setSheet]=useState(false)
 const dialog=useRef<HTMLDialogElement>(null)
 function inspect(code:string,expanded:boolean){
  onPick(code)
  if(expanded||window.matchMedia('(max-width:935px)').matches)setSheet(true)
 }
 useEffect(()=>{
  if(!sheet)return
  const el=dialog.current!
  el.showModal()
  return()=>el.close()
 },[sheet])
 const card=<aside className="panel stationCard">
 <div className="siteTop"><span><RadioTower size={16}/>測站詳情</span><span>{s.time.slice(11)} 觀測{sheet&&<button className="dismissSheet" aria-label="關閉測站詳情" onClick={()=>dialog.current?.close()}><X size={19}/></button>}</span></div>
 <label className="stationChoice"><MapPin size={21}/><strong>{s.name}</strong><ChevronDown size={18}/><select aria-label="選擇測站" value={s.code} onChange={e=>onPick(e.target.value)}>{rows.map(x=><option key={x.code} value={x.code}>{x.name}</option>)}</select></label>
 <div className="coords">{s.region}　{coords?coords[1].toFixed(4)+'°N　'+coords[0].toFixed(4)+'°E':'未提供座標'}</div>
 <div className="spot" aria-live="polite">
 <div><span>{key==='temp'?tempLabels[reading]+label:label}</span><div><b>{unmonitored(s,key)?'/':fmt(s[displayField],key==='rh'?0:1)}</b> {s[displayField]!=null&&unit}</div></div>
 {key==='wind'||key==='gust'?<div className="windRose">{s.angle!=null&&s.wind!=null&&s.wind>0&&<Navigation size={27} fill="currentColor" style={{transform:'rotate('+(s.angle+135)+'deg)'}}/>}{s.dir?s.dir+'風':'—'}</div>:s[displayField]==null?<span>{unmonitored(s,key)?'沒有監測':'本站未提供'}</span>:key==='rain'||key==='total'?<CloudRain size={36}/>:<MapPin size={32}/>}
 </div>
 <div className="readings">{layers.filter(l=>l[0]!==key&&(s.region!=='橋樑'||s[l[0]]!=null)).map(([k,t,u])=><button key={k} disabled={hq&&['gust','pressure'].includes(k)&&rows.every(r=>r[k]==null)} onClick={()=>switchLayer(k)}><span>{t}</span><strong>{unmonitored(s,k)?'/':fmt(s[k],k==='rh'?0:1)} {s[k]!=null&&<small>{u}</small>}</strong></button>)}</div>
 {s.region==='橋樑'&&<div className="bridgeInfo"><Wind size={19}/>橋樑站提供風向、風速及陣風。</div>}
 {!hq&&<HistoryChart all={allStations} key={s.code+metric} data={history} s={s} metric={metric}/>}
 {hq?<p className="note">雨量 / 表示沒有監測，— 表示暫無讀數</p>:s.temp!=null?<button className="openSite" onClick={()=>onOpen(s.code)}>在天氣總覽查看本站</button>:<button className="openSite" onClick={()=>layer(key==='wind'?'gust':'wind')}>{key==='wind'?'查看各站陣風':'查看各站風速'}</button>}
 </aside>
 return <div className="stationGrid">
 <div className="panel mapCard">
 <div className="layerBar"><div>{layers.map(([k,t])=><button key={k} disabled={hq&&['gust','pressure'].includes(k)&&rows.every(r=>r[k]==null)||bridgeOnly&&k!=='wind'&&k!=='gust'} aria-pressed={metric===k} onClick={()=>switchLayer(k)}>{t}</button>)}</div></div>
 <Markers reading={reading} chooseReading={chooseReading} key={rows.map(x=>x.code).sort().join('-')} rows={rows} selected={s} onPick={inspect} layer={layers.find(x=>x[0]===metric)!}/>
 </div>
 {sheet?<dialog ref={dialog} className="stationSheet" aria-label="測站詳情" onClose={()=>setSheet(false)}
  onClick={e=>{if(e.target===e.currentTarget)e.currentTarget.close()}}>{card}</dialog>:card}
 </div>
}
