import {useEffect,useRef,useState,type CSSProperties,type PointerEvent} from 'react'
import {Map as StreetIcon,Layers,MapPin,Plus,Minus,LocateFixed,Navigation,Wind,CloudRain,ChartSpline,RadioTower,ChevronDown,Maximize2,Minimize2} from 'lucide-react'
import {epoch,type Station} from '../lib/weather'
import {series,type History} from '../lib/history'
import {bureau,readJSON} from '../lib/live'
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
const palette=['#1378be','#078676','#a37000','#d25b21','#ad3e74']
const blues=['#247b80','#258cc5','#1463cc','#5e52cb','#9239ab']
const geo:Record<string,number[]>=coords
const places:[string,number,number][]=[['珠海',113.484,22.201],['橫琴',113.484,22.134],['氹仔',113.557,22.154],['路氹',113.57,22.145],['路環',113.57,22.124],['澳門半島',113.545,22.19]]
const leftSide=new Set(['DP','FM','MM','PG','PV','JA','PL','UM','DC'])
const shortName:Record<string,string>={DP:'孫中山公園',PG:'嘉樂庇大橋'}
const merc=(lat:number)=>Math.asinh(Math.tan(lat*Math.PI/180))
function project(lon:number,lat:number){
 return [(lon-113.555)*4096/360,(merc(22.166)-merc(lat))*2048/Math.PI]
}
function clamp(v:number,a:number,b:number){return Math.min(b,Math.max(a,v))}
function Markers({rows,selected,onPick,layer,plain,changeStyle,reading,chooseReading}:{reading:Reading,chooseReading:(v:Reading)=>void,plain:boolean,changeStyle:(on:boolean)=>void,rows:Station[],selected:Station,onPick:(c:string)=>void,layer:typeof layers[number]}){
 const [key,name,unit,defaultLimits]=layer
 const field=key==='temp'?reading:key
 const title=key==='temp'?tempLabels[reading]+name:name
 const wind=key==='wind'||key==='gust'
 const thermal=plain&&key==='temp'
 const limits=thermal?[13,18,23,28]:defaultLimits
 const colors=thermal?temperatures:['rain','total','rh'].includes(key)?blues:palette
 const ref=useRef<HTMLDivElement>(null)
 const [size,resize]=useState([765,568]),[view,pan]=useState({x:0,y:0,z:1}),[wide,toggle]=useState(false)
 const fingers=useRef(new Map<number,number[]>())
 const [w,h]=size
 const small=w<575
 useEffect(()=>{
  const obs=new ResizeObserver(([e])=>resize([e.contentRect.width,e.contentRect.height]))
  obs.observe(ref.current!)
  const esc=(e:KeyboardEvent)=>{if(e.key==='Escape')toggle(false)}
  window.addEventListener('keydown',esc)
  return ()=>{obs.disconnect();window.removeEventListener('keydown',esc)}
 },[])
 useEffect(()=>{
  if(!wide)return
  const old=document.body.style.overflow
  document.body.style.overflow='hidden'
  return()=>{document.body.style.overflow=old}
 },[wide])
 const scale=plain?Math.max(1,Math.min((h-85)/1.21,(w-66)/.59)):Math.max(w/3,h/1.9,Math.min((h-(small?116:96))/1.21,(w-(small?80:210))/.62))
 const k=scale*view.z
 const offX=Math.max(0,(k*3-w)/2),offY=Math.max(0,(1.9*k-h)/2)
 const ox=clamp(view.x,-offX,offX),oy=clamp(view.y,-offY,offY)
 const xy=(lon:number,lat:number)=>{const [x,y]=project(lon,lat);return [w/2+ox+x*k,h/2+oy+y*k]}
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
 const plotted=plain&&!wind?rows.filter(s=>s.region!=='橋樑'):rows
 const points=plotted.filter(s=>geo[s.code]).map(s=>{
  const [lon,lat]=geo[s.code],[x,y]=xy(lon,lat),v=s[field]
  const color=v==null?'#697889':colors[limits.filter(n=>v>=n).length]
  return {x,y,s,color,v,left:leftSide.has(s.code),yy:y}
 }).filter(p=>p.x>=0&&p.x<=w&&p.y>=0&&p.y<=h)
 // Spread callouts in geographic order, leaving each station dot at its SMG location.
 if(!plain) for(const left of [true,false]){
  const list=points.filter(p=>p.left===left).sort((a,b)=>a.y-b.y)
  const gap=small?34:38
  let base=small?26:24
  list.forEach((p,i)=>{
   p.yy=Math.max(p.y,base);base=p.yy+gap
   if(i&&p.yy>p.y){
    let start=i
    while(start>0&&p.yy-list[start-1].yy<=(i-start+1)*gap+.01)start--
    const delta=list.slice(start,i+1).reduce((a,r)=>a+r.yy-r.y,0)/(i-start+1)
    const adjust=Math.min(delta,list[start].yy-(start?list[start-1].yy+gap:24))
    for(let n=start;n<=i;n++)list[n].yy-=adjust
    base=p.yy+gap
   }
  })
  let end=h-38
  for(let n=list.length-1;n>=0;n--){list[n].yy=Math.min(list[n].yy,end);end=list[n].yy-gap}
 }
 const buttons=plain?[]:points.map(p=>{
   const pad=small?(key==="pressure"?63:53):145
   const edge=p.left?Math.min(p.x-22,w/2+ox-k*.34):Math.max(p.x+22,w/2+ox+k*.34)
   const end=clamp(edge,p.left?pad:12,p.left?w-12:w-pad)
   return {...p,end}
 })
 const clear=()=>pan({x:0,y:0,z:1})
 useEffect(()=>{
  if(!geo[selected.code])return
  const [lon,lat]=geo[selected.code],[x,y]=xy(lon,lat)
  if(x<22||x>w-22||y<25||y>h-30)clear()
 },[selected.code])
 return <div className={'mapShell'+(wide?' wideMap':'')+(plain?' plainMap':'')}>
 <div className={"mapStyleRow"+(key==='temp'?' withTemps':'')}>
  <div className="tabs" role="group" aria-label="底圖樣式">
   <button aria-pressed={plain} onClick={()=>{changeStyle(true);clear()}}><Layers size={15}/>氣象簡圖</button>
   <button aria-pressed={!plain} onClick={()=>{changeStyle(false);clear()}}><StreetIcon size={15}/>街道圖</button>
  </div>
  {key==='temp'&&<div className="tabs tempMode" role="group" aria-label="氣溫時段">{(Object.keys(tempLabels) as Reading[]).map(t=>
   <button key={t} aria-pressed={t===reading} onClick={()=>chooseReading(t)}>{tempLabels[t]}</button>)}</div>}
  <span><time>{selected.time.slice(11)} 觀測</time><strong>{title} ({unit})</strong></span>
 </div>
 <div ref={ref} className="mapView" role="group" aria-label="澳門氣象站互動地圖" tabIndex={0}
 onKeyDown={e=>{if(e.target!==e.currentTarget)return;const d:Record<string,number[]>={ArrowLeft:[50,0],ArrowRight:[-50,0],ArrowUp:[0,50],ArrowDown:[0,-50],'+':[0,0,1.3],'-':[0,0,.77]};if(d[e.key]){e.preventDefault();const [x,y,f]=d[e.key];move(x,y,f)}if(e.key==='Home')clear()}}
 onPointerDown={e=>{if((e.target as HTMLElement).closest('button,a')||e.button!==0)return;e.currentTarget.setPointerCapture(e.pointerId);fingers.current.set(e.pointerId,[e.clientX,e.clientY])}}
 onPointerMove={drag} onLostPointerCapture={e=>fingers.current.delete(e.pointerId)} onPointerCancel={e=>fingers.current.delete(e.pointerId)} onPointerUp={e=>fingers.current.delete(e.pointerId)}>
 {plain?<Outline width={w} height={h} k={k} ox={ox} oy={oy} points={points} selected={selected} onPick={onPick} title={title} unit={unit} metric={key} wind={wind}/>:<>
 <img draggable={false} src="./macao-map.webp" alt="" className="baseMap" style={{width:3*k,height:k*1.9,left:w/2+ox-k*1.5,top:h/2+oy-k*.95}}/>
 {places.map(([name,lon,lat])=>{const [x,y]=xy(lon,lat);if(x<35||x>w-35||y<18||y>h-15||buttons.some(p=>Math.abs(p.yy-y)<24&&Math.abs(p.end+(p.left?-1:1)*(small?23:60)-x)<(small?51:91)))return null;return <span key={name} aria-hidden="true" className="mapPlace" style={{left:x,top:y}}>{name}</span>})}
 <svg width="100%" height="100%" className="leader" aria-hidden="true">{buttons.map(({s,x,y,yy,end,color})=><g key={s.code}>
 <path d={'M'+x+' '+y+' L'+end+' '+yy} stroke="#ffffff" strokeWidth="3.3"/><path d={'M'+x+' '+y+' L'+end+' '+yy} stroke={color} strokeWidth="1.5"/>
 {selected.code===s.code&&<circle cx={x} cy={y} r={13} stroke="#086fee" strokeWidth={2} fill="#107bf035"/>}
 <circle cx={x} cy={y} r={selected.code===s.code?7:5.5} fill={color} stroke="white" strokeWidth="2"/>
 </g>)}</svg>
 {buttons.map(({s,x,y,yy,end,color,v,left})=>{
 const text=s.name+' · '+title+' '+(v==null?'未提供':fmt(v,key==='rh'?0:1)+' '+unit)
 return <div key={s.code} className="pinSet" style={{'--marker':color} as CSSProperties}>
 <button className="hitDot" aria-hidden="true" tabIndex={-1} title={text} style={{left:x,top:y}} onClick={()=>onPick(s.code)}/>
 <button className={'mapTag '+(left?'west':'east')} title={text} aria-label={text} aria-pressed={selected.code===s.code} onClick={()=>onPick(s.code)} style={{left:end,top:yy}}>
 {!small&&<span>{shortName[s.code]||s.name}</span>}<b>{fmt(v,key==='rh'?0:1)}</b></button></div>
 })}
 </>}
 <div className="mapTools">
 <button aria-label="放大地圖" title="放大" disabled={view.z>=3.8} onClick={()=>move(0,0,1.35)}><Plus/></button>
 <button aria-label="縮小地圖" title="縮小" disabled={view.z<=1} onClick={()=>move(0,0,1/1.35)}><Minus/></button>
 <button aria-label="重設地圖" title="回到全澳" onClick={clear}><LocateFixed/></button>
 <button aria-label={wide?'退出大地圖':'展開大地圖'} title={wide?'縮回':'展開'} onClick={()=>{toggle(!wide);clear()}}>{wide?<Minimize2/>:<Maximize2/>}</button>
 </div>
 <div className="mapAttribution"><a href="https://openfreemap.org/" target="_blank" rel="noreferrer">OpenFreeMap</a> · <a href="https://openmaptiles.org/" target="_blank" rel="noreferrer">© OpenMapTiles</a> · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap</a></div>
 {!plain&&small&&!wide&&<div className="miniName" aria-live="polite">{selected.name} · {fmt(selected[field],key==='rh'?0:1)} {unit}</div>}
 {!plain&&wide&&<div className="miniName">{selected.name} · {title} {fmt(selected[field],key==='rh'?0:1)} {unit}</div>}
 </div>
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
export function StationMap({rows,selected,onPick,onOpen,time,refreshKey,initialLayer,initialMap,allStations}:{initialMap:string|null,initialLayer:string|null,allStations:Station[],refreshKey:number,rows:Station[],selected:Station,onPick:(c:string)=>void,onOpen:(c:string)=>void,time:string}){
 const initialTemp=initialLayer==='hi'||initialLayer==='lo'?initialLayer:'temp'
 const [reading,chooseReading]=useState<Reading>(initialTemp)
 const [metric,layer]=useState<Key>(initialTemp!=='temp'?'temp':layers.find(([k])=>k===initialLayer)?.[0]??'wind'),[history,setHistory]=useState<History|null>(null)
 const [plain,changeStyle]=useState(()=>{
  if(initialMap)return initialMap==='plain'
  try{return localStorage.getItem('mw:map')==='plain'}catch{return false}
 })
 function switchMap(usePlain:boolean){
  changeStyle(usePlain)
  try{localStorage.setItem('mw:map',usePlain?'plain':'street')}catch{}
 }
 const s=selected
 const bridgeOnly=rows.every(r=>r.region==='橋樑')
 const windOnly=plain&&bridgeOnly
 function switchLayer(k:Key){
  if(plain&&s.region==='橋樑'&&k!=='wind'&&k!=='gust'){
   const first=rows.find(r=>r.region!=='橋樑'&&r[k]!=null)
   if(first)onPick(first.code)
  }
  layer(k)
 }
 const displayField=metric==='temp'?reading:metric
 useEffect(()=>{
  if(plain&&s.region==='橋樑'&&metric!=='wind'&&metric!=='gust')layer('wind')
 },[plain,s.region,metric])
 const coords=geo[s.code]
 useEffect(()=>{
  if(location.hash.split('?')[0]==='#stations'){
   window.history.replaceState(window.history.state,'','#stations?station='+s.code+'&layer='+displayField+'&map='+(plain?'plain':'street'))
  }
 },[s.code,displayField,plain])
 const [key,label,unit]=layers.find(x=>x[0]===metric)!
 useEffect(()=>{
  let alive=true
  function show(result:History){
   if(alive)setHistory(old=>(old?.TG?.temp?.at(-1)?.[0]??'')>(result?.TG?.temp?.at(-1)?.[0]??'')?old:result)
  }
  let pending=false
  async function get(){
   if(pending||document.hidden)return
   pending=true
   try{show(series(await readJSON(bureau+'awsTimeSeries.json',18000)))}
   catch{if(alive)setHistory(old=>old??{})}
   finally{pending=false}
  }
  get()
  const timer=setInterval(get,300000)
  return()=>{alive=false;clearInterval(timer)}
 },[time,refreshKey])
 return <div className="stationGrid">
 <div className="panel mapCard">
 <div className="layerBar"><div>{layers.map(([k,t])=><button key={k} disabled={windOnly&&k!=='wind'&&k!=='gust'} aria-pressed={metric===k} onClick={()=>switchLayer(k)}>{t}</button>)}</div></div>
 <Markers reading={reading} chooseReading={chooseReading} plain={plain} changeStyle={switchMap} key={rows.map(x=>x.code).sort().join('-')} rows={rows} selected={s} onPick={onPick} layer={layers.find(x=>x[0]===metric)!}/>
 </div>
 <aside className="panel stationCard">
 <div className="siteTop"><span><RadioTower size={16}/>測站詳情</span><span>{s.time.slice(11)} 觀測</span></div>
 <label className="stationChoice"><MapPin size={21}/><strong>{s.name}</strong><ChevronDown size={18}/><select aria-label="選擇測站" value={s.code} onChange={e=>onPick(e.target.value)}>{rows.map(x=><option key={x.code} value={x.code}>{x.name}</option>)}</select></label>
 <div className="coords">{s.region}　{coords?coords[1].toFixed(4)+'°N　'+coords[0].toFixed(4)+'°E':'未提供座標'}</div>
 <div className="spot" aria-live="polite">
 <div><span>{key==='temp'?tempLabels[reading]+label:label}</span><div><b>{fmt(s[displayField],key==='rh'?0:1)}</b> {unit}</div></div>
 {key==='wind'||key==='gust'?<div className="windRose">{s.angle!=null&&<Navigation size={27} fill="currentColor" style={{transform:'rotate('+(s.angle-45)+'deg)'}}/>}{s.dir||'—'}風</div>:s[displayField]==null?<span>本站未提供</span>:key==='rain'||key==='total'?<CloudRain size={36}/>:<MapPin size={32}/>}
 </div>
 <div className="readings">{layers.filter(l=>l[0]!==key&&(s.region!=='橋樑'||s[l[0]]!=null)).map(([k,t,u])=><button key={k} onClick={()=>switchLayer(k)}><span>{t}</span><strong>{fmt(s[k],k==='rh'?0:1)} <small>{u}</small></strong></button>)}</div>
 {s.region==='橋樑'&&<div className="bridgeInfo"><Wind size={19}/>橋樑站提供風向、風速及陣風。</div>}
 <HistoryChart all={allStations} key={s.code+metric} data={history} s={s} metric={metric}/>
 {s.temp!=null?<button className="openSite" onClick={()=>onOpen(s.code)}>在天氣總覽查看本站</button>:<button className="openSite" onClick={()=>layer(key==='wind'?'gust':'wind')}>{key==='wind'?'查看各站陣風':'查看各站風速'}</button>}
 </aside></div>
}
