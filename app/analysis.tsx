'use client'
import {useEffect,useRef,useState} from 'react'
import {ChartSpline,Orbit,Radar,Satellite,Zap,CloudRainWind,ChevronLeft,ChevronRight,Play,Pause,Maximize2,ExternalLink,BookOpen,RefreshCw,X,Clock3,Layers} from 'lucide-react'
import {products,initialIndex,type Album,type Albums,type Group} from '../lib/imagery'
import {epoch,local} from '../lib/weather'
import {radar,cloud,fetchImages,preload} from '../lib/remote-images'
import {Upper,Models} from './forecast-lab'
import {RadarZoom} from './radar-zoom'
import {Cyclone} from './cyclone'
import {RainMonitor} from './insights'
import type {Report} from '../lib/weather'
import {Picture} from './regional'
import './analysis.css'

const monitoring=[
 {key:'radarMap',label:'天氣雷達',icon:Radar},
 {key:'satellite',label:'氣象衛星',icon:Satellite},
 {key:'lightning',label:'閃電定位',icon:Zap},
 {key:'rain',label:'降雨監測',icon:CloudRainWind}
] as const
const professional=[
 {key:'forecast',label:'預測天氣圖',icon:CloudRainWind},
 {key:'upper',label:'高空天氣圖',icon:Layers},
 {key:'models',label:'數值預報',icon:ChartSpline},
 {key:'cyclone',label:'熱帶氣旋',icon:Orbit}
] as const
const info={
 radarMap:[
  ['珠三角','珠三角雷達回波','點選地圖量度與澳門的直線距離。按 ＋ 或雙擊放大後可拖動地圖，播放時保留視野。藍色代表較弱回波，黃色至紅色代表較強回波。dBZ 是雷達反射率，不能直接讀作每小時雨量。部分地區可能缺少雷達覆蓋，可切換至澳門氣象局原圖核對。'],
  ['120 km','珠江口近距離雷達','留意澳門附近的雨帶，播放連續圖像可比較雨區移動方向。右側色標是雷達估算的降雨強度（mm/h），與地面雨量站的累積雨量不同。'],
  ['240 km','華南廣域雷達','先在廣域圖找出較遠的雨帶，再切換至 120 km 追蹤珠江口附近的變化。顏色對應右側降雨強度色標。']
 ],
 satellite:[
  ['向日葵','華南與南海衛星雲圖','澳門時間 07 至 18 時使用彩色合成圖，其餘時段用紅外線圖。日出及日落附近亮度會改變，請留意左上角的圖像類型。'],
  ['紅外線','東亞紅外線衛星雲圖','紅外線日夜均可觀測。亮白色通常代表溫度較低的高雲，判斷地面降雨時可配合雷達圖。原圖標示 UTC，時間軸已加 8 小時。'],
  ['可見光','東亞可見光衛星雲圖','雲層反射陽光，日間較容易看清雲帶和紋理。夜間可能沒有新圖，播放時會跳過空檔。原圖為 UTC，時間軸使用澳門時間。']
 ],
 lightning:[
  ['珠三角','珠江三角洲閃電定位','同心圓標示與澳門的距離。每張圖涵蓋 30 分鐘，不同顏色代表各個 5 分鐘時段，右側圖例區分雲對地及雲內放電。'],
  ['雷達疊加','雷達回波與閃電位置','白色十字標示圖上時段內的閃電位置，底色顯示雷達估算的降雨強度。比較兩者的分布，觀察雷雨區如何移動。']
 ],
 forecast:[
  ['海平面氣壓','海平面氣壓與降水預報','黑線是等壓線（hPa），線條越密，水平氣壓梯度越大。色塊表示預測降水量（mm）。請以圖上的有效時間及圖例為準。'],
  ['風場與降水','近地面風場與降水預報','箭頭指向風吹去的方向，長度對應右下方風速比例尺。色塊表示預測降水量（mm）。這是數值模式預報，實際雨區可與雷達圖比較。']
 ]
}
const short=(t:string)=>t.slice(5,16).replace('-','/')
const saved:Albums={}
export function warmRadar(){warmGroup('radarMap')}
function warmGroup(group:Group){
 const id=group+'/'+products[group][0]
 if(saved[id])return
 fetchImages(group,id).then(albums=>{
  const album=albums[id]
  if(album&&!saved[id]){
   saved[id]=album
   preload(album.frames[initialIndex(album,group==='forecast',local(Date.now()))])
  }
 }).catch(()=>{})
}
export function Analysis({refreshKey,report,view,signal}:{refreshKey:number,report:Report|null,view:string,signal:string}){
 const rain=view==='rain',upper=view==='upper',models=view==='models',cyclone=view==='cyclone',extra=rain||upper||models||cyclone
 const pro=professional.some(p=>p.key===view)
 const group:Group=view==='satellite'||view==='lightning'||view==='forecast'?view:'radarMap'
 const [variant,change]=useState(0)
 const [fallback,setFallback]=useState(false)
 const switchTo=(i:number)=>{change(i);setFallback(false)}
 const id=group+'/'+products[group][variant]
 const [,title,hint]=info[group][variant]
 return <section className="analysis">
  <div className="analysisNav">
   <div className="analysisMode" role="group" aria-label="分析類別">
    <a href={pro?'#analysis':'#analysis'+(view?'?'+view:'')} aria-current={!pro?'page':undefined}>實況監測</a>
    <a href={pro?(cyclone?'#cyclone':'#analysis?'+view):'#analysis?forecast'} aria-current={pro?'page':undefined}>專業分析</a>
   </div>
   <div className="analysisTools" role="group" aria-label={pro?'專業分析':'實況監測'}>
    {(pro?professional:monitoring).map(({key,label,icon:Icon})=>{
     const warm=()=>{if(key==='satellite'||key==='lightning'||key==='forecast'||key==='radarMap')warmGroup(key)}
     return <a key={key} href={key==='cyclone'?'#cyclone':key==='radarMap'?'#analysis':'#analysis?'+key} onPointerEnter={warm} onFocus={warm} aria-current={key===(extra?view:group)?'page':undefined}><Icon size={18}/>{label}</a>
    })}
   </div>
  </div>
  {!extra&&fallback&&<p role="status" className="anaNote">新圖源暫時無法載入，已切換至澳門氣象局原圖。</p>}
  {cyclone?<Cyclone {...{refreshKey,signal}}/>:upper?<Upper refreshKey={refreshKey}/>:models?<Models refreshKey={refreshKey}/>:rain?(report?<RainMonitor {...{report,refreshKey}}/>:<div className="panel empty">尚未取得測站資料，請稍後重新整理。</div>):<Viewer key={id} fallback={()=>{setFallback(true);change(1)}} {...{id,group,title,hint,refreshKey}} variants={<div className="anaSwitch" role="group" aria-label="圖像種類">{info[group].map(([name],i)=><button key={name} onClick={()=>switchTo(i)} aria-pressed={i===variant}>{name}</button>)}</div>}/>}
 </section>
}

function Viewer({id,group,title,hint,variants,refreshKey,fallback}:{fallback:()=>void,id:string,group:Group,title:string,hint:string,variants:React.ReactNode,refreshKey:number}){
 const regional=id===radar||id===cloud
 const source=id===radar?'https://www.rainviewer.com/':id===cloud?'https://www.jma.go.jp/bosai/map.html#5/22.2/113.55/&elem=ir&contents=himawari':'https://www.dsmg.gov.mo/zh-hant'
 const name=id===radar?'RainViewer':id===cloud?'日本氣象廳':'澳門地球物理氣象局'
 const forecast=group==='forecast'
 const [album,setAlbum]=useState<Album|undefined>(saved[id])
 const [chosen,choose]=useState<string|null>(null),[playing,play]=useState(false),[speed,rate]=useState(1)
 const [checking,check]=useState(true),[delayed,warn]=useState(false),[request,retry]=useState(0)
 const [loaded,ready]=useState(''),[failed,fail]=useState('')
 const dialog=useRef<HTMLDialogElement>(null)
 const [now,tick]=useState(Date.now)
 const fallbackRef=useRef(fallback)
 useEffect(()=>{fallbackRef.current=fallback},[fallback])
 useEffect(()=>{
  let alive=true,busy=false
  async function update(){
   if(busy||document.hidden)return
   busy=true;check(true);tick(Date.now())
   try{
    const albums=await fetchImages(group,id)
    if(!alive)return
    if(!albums[id])throw Error('Missing product')
    for(const [k,v] of Object.entries(albums)){
     if(!saved[k]||saved[k].issued<=v.issued)saved[k]=v
    }
    setAlbum(saved[id]);warn(false)
   }catch{
    if(!alive)return
    if(regional&&!saved[id])fallbackRef.current()
    else warn(true)
   }finally{busy=false;if(alive)check(false)}
  }
  update()
  const timer=setInterval(update,120000)
  document.addEventListener('visibilitychange',update)
  return()=>{alive=false;clearInterval(timer);document.removeEventListener('visibilitychange',update)}
 },[id,group,refreshKey,request,regional])
 const frames=album?.frames??[],n=frames.length
 const start=album?initialIndex(album,forecast,local(now)):0
 const found=frames.findIndex(f=>f.time===chosen)
 const index=found<0?start:found
 const frame=frames[index],url=frame?.url
 const ok=url&&loaded===url&&failed!==url
 const latest=frames[n-1]
 const stale=latest&&(forecast?latest.time<local(now):now-epoch(latest.time)>(group==='satellite'?100:30)*60000)
 const step=(i:number)=>{play(false);choose(frames[i]?.time??null)}
 const toggle=()=>{
  if(playing){play(false);return}
  if(index===n-1)choose(frames[0].time)
  play(true)
 }
 function reload(){play(false);choose(null);fail('');ready('');retry(x=>x+1)}
 useEffect(()=>{
  if(!playing||!ok||n<2)return
  const t=setTimeout(()=>choose(frames[(index+1)%n].time),(index===n-1?1350:820)/speed)
  return()=>clearTimeout(t)
 },[playing,ok,frames,index,n,speed])
 useEffect(()=>{
  if(!url||loaded===url||failed===url)return
  const t=setTimeout(()=>{if(regional&&chosen===null)fallbackRef.current();else{fail(url);play(false)}},regional?7500:14000)
  return()=>clearTimeout(t)
 },[url,loaded,failed,request,regional,chosen])
 useEffect(()=>{
  if(!ok||n<2)return
  const next=playing?(index+1)%n:index===n-1?0:index+1
  preload(frames[next])
  if(n>2)preload(frames[(next+1)%n])
  if(!playing&&index>0)preload(frames[index-1])
  if(playing&&n>3)preload(frames[(next+2)%n])
 },[ok,index,n,frames,playing])
 const date=frame?.time.slice(5,10).replace('-','/')
 const time=frame?.time.slice(11)
 const transport=<div className="anaTransport">
  <div className="anaSlider">
   <input type="range" min={0} max={Math.max(n-1,0)} step={1} value={index} aria-label="圖像時間軸" aria-valuetext={frame?.time} onChange={e=>step(Number(e.target.value))} disabled={n<2}/>
   <div><span>{n?short(frames[0].time):'—'}</span><span>{n>1?short(latest.time):''}</span></div>
  </div>
  <div className="anaButtons">
   <button aria-label="上一張" title="上一張" disabled={index<=0} onClick={()=>step(index-1)}><ChevronLeft/></button>
   <button className="anaPlay" aria-label={playing?'暫停':'播放動畫'} title={playing?'暫停':'播放動畫'} disabled={n<2||failed===url} onClick={toggle}>{playing?<Pause fill="currentColor"/>:<Play fill="currentColor"/>}</button>
   <button aria-label="下一張" title="下一張" disabled={index>=n-1} onClick={()=>step(index+1)}><ChevronRight/></button>
   <button className="anaSpeed" title="播放速度" aria-label={'播放速度 '+speed+' 倍'} onClick={()=>rate(speed===1?2:speed===2?0.5:1)} disabled={n<2}>{speed}×</button>
   <button className="anaLatest" onClick={()=>step(-1)} disabled={!n}>{forecast?'最近時次':'最新'}</button>
  </div>
 </div>
 const imageError=()=>{if(regional&&chosen===null)fallbackRef.current();else{fail(url);play(false)}}
 const error=(!n&&!checking)||(url&&failed===url)
 const status=<div className="anaStatus" role="status">{error?<><span>暫時無法載入圖像</span><button onClick={reload}>重新載入</button><a href={source} target="_blank" rel="noreferrer">{name} ↗</a></>:<><RefreshCw className="spin" size={22}/>載入圖像中…</>}</div>
 return <div className="anaLayout">
  <div className="panel anaFigure">
   <div className="anaToolbar">{variants}<div>
    <button onClick={reload} disabled={checking} title="更新圖像" aria-label="更新圖像"><RefreshCw size={18} className={checking?'spin':''}/></button>
    {url&&<a href={regional?source:url} target="_blank" rel="noreferrer" title={regional?"開啟圖源":"開啟原圖"} aria-label={regional?"開啟圖源":"開啟原圖"}><ExternalLink size={19}/></a>}
    <button onClick={()=>dialog.current?.showModal()} disabled={!ok} title="放大圖像" aria-label="放大圖像"><Maximize2 size={19}/></button>
   </div></div>
   <div className={'anaCanvas '+(regional?'regionalFrame':group)}>
    {url&&(id===radar?<RadarZoom {...{frame,title,request}} show={!!ok} done={()=>{ready(url);fail('')}} error={imageError}/>:<Picture key={url+request} {...{id,frame,title}} show={!!ok} done={()=>{ready(url);fail('')}} error={imageError}/>)}
    {!ok&&status}
   </div>
   {regional&&<div className="anaCredits"><a href={source} target="_blank" rel="noreferrer">{name}</a>
    {id===radar?<> · OpenFreeMap / OpenMapTiles · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors</a></>:<> · JMA / NOAA/NESDIS / CIRA · 本站拼接及標註</>}</div>}
  </div>
  <aside className="anaSide">
   <section className="panel anaClock">
    <div className="anaKicker"><b>{forecast?'模式預報':'實況圖像'}</b><span>{n?index+1:0} / {n} 張</span></div>
    <h3>{title}</h3>
    <div className="anaStamp"><strong>{time||'—'}</strong><span>{date} {forecast?'預報有效時間':'觀測時間'}<small>澳門時間 UTC+8</small></span></div>
    {transport}
    {album&&<p className="anaIssued"><Clock3 size={15}/>{id===cloud?'最新觀測':'圖集更新於'} {short(album.issued)}</p>}
    {((album&&delayed)||stale)&&<p className="anaNote">{delayed?'未能更新，保留上次載入的圖像。':id==='satellite/VIS'?'可見光圖暫未更新，夜間可切換至紅外線。':'圖集已有延遲，請留意圖上日期及時間。'}</p>}
   </section>
   <section className="panel anaHint"><details><summary><BookOpen size={19}/>讀圖提示</summary><p>{hint}</p></details>
   <a href={source} rel="noreferrer" target="_blank">{name} <ExternalLink size={14}/></a></section>
  </aside>
  <dialog ref={dialog} className="anaDialog" aria-label={title} onKeyDown={e=>{if((e.target as HTMLElement).tagName==='INPUT')return;if(e.key==='ArrowRight')step(Math.min(n-1,index+1));if(e.key==='ArrowLeft')step(Math.max(0,index-1))}}>
   <div className="anaLargeHead"><span>{title}　{frame&&short(frame.time)}</span><button onClick={()=>dialog.current?.close()} aria-label="關閉大圖"><X/></button></div>
   <div className="anaBig">{id===radar&&frame?<RadarZoom {...{frame,title}} show={!!ok}/>:ok&&<Picture key={url} {...{id,frame,title}} show/>}{!ok&&status}</div>
   {transport}
  </dialog>
 </div>
}
