'use client'
import {useEffect,useRef,useState} from 'react'
import {Radar,Satellite,Zap,CloudRainWind,ChevronLeft,ChevronRight,Play,Pause,Maximize2,ExternalLink,BookOpen,RefreshCw,X,Clock3,Layers} from 'lucide-react'
import {api,products,parseAlbums,initialIndex,type Album,type Albums,type Group} from '../lib/imagery'
import {epoch,local} from '../lib/weather'
import {readJSON} from '../lib/github-data'
import './analysis.css'

const groups=[
 {key:'radarMap',label:'天氣雷達',icon:Radar},
 {key:'satellite',label:'氣象衛星',icon:Satellite},
 {key:'lightning',label:'閃電定位',icon:Zap},
 {key:'forecast',label:'預測天氣圖',icon:CloudRainWind}
] as const
const info={
 radarMap:[
  ['120 km','珠江口近距離雷達','留意澳門附近的雨帶，播放連續圖像可比較雨區移動方向。右側色標是雷達估算的降雨強度（mm/h），與地面雨量站的累積雨量不同。'],
  ['240 km','華南廣域雷達','先在廣域圖找出較遠的雨帶，再切換至 120 km 追蹤珠江口附近的變化。顏色對應右側降雨強度色標。']
 ],
 satellite:[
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
async function backup(id:string):Promise<Album>{
 const album=(await readJSON('./imagery/index.json',6000))[id]
 if(!album?.backup||!album.frames?.[0]?.url?.startsWith('./imagery/'))throw Error()
 return album
}
export function Analysis({refreshKey}:{refreshKey:number}){
 const [group,select]=useState<Group>('radarMap'),[variant,change]=useState(0)
 const id=group+'/'+products[group][variant]
 const [,title,hint]=info[group][variant]
 return <section className="analysis">
  <div className="anaTitle"><h2><Layers/>天氣分析</h2>
   <div className="anaTabs" role="group" aria-label="分析類別">{groups.map(g=><button key={g.key} aria-pressed={group===g.key} onClick={()=>{if(group!==g.key){select(g.key);change(0)}}}><g.icon size={18}/>{g.label}</button>)}</div>
  </div>
  <Viewer key={id} {...{id,group,title,hint,refreshKey}} variants={<div className="anaSwitch" role="group" aria-label="圖像種類">{info[group].map(([name],i)=><button key={name} onClick={()=>change(i)} aria-pressed={i===variant}>{name}</button>)}</div>}/>
 </section>
}

function Viewer({id,group,title,hint,variants,refreshKey}:{id:string,group:Group,title:string,hint:string,variants:React.ReactNode,refreshKey:number}){
 const forecast=group==='forecast'
 const [album,setAlbum]=useState<Album|undefined>(saved[id])
 const [chosen,choose]=useState<string|null>(null),[playing,play]=useState(false),[speed,rate]=useState(1)
 const [checking,check]=useState(true),[delayed,warn]=useState(false),[request,retry]=useState(0)
 const [loaded,ready]=useState(''),[failed,fail]=useState('')
 const dialog=useRef<HTMLDialogElement>(null)
 const [now,tick]=useState(Date.now)
 useEffect(()=>{
  let alive=true,busy=false
  async function update(){
   if(busy||document.hidden)return
   busy=true;check(true);tick(Date.now())
   try{
    const albums=parseAlbums(group,await readJSON(api+group,11000))
    if(!alive)return
    if(!albums[id])throw Error('Missing product')
    for(const [k,v] of Object.entries(albums)){
     if(!saved[k]||saved[k].issued<=v.issued)saved[k]=v
    }
    setAlbum(saved[id]);warn(false)
   }catch{
    if(!alive)return
    warn(true)
    if(!saved[id])try{const a=await backup(id);if(alive)setAlbum(a)}catch{}
   }finally{busy=false;if(alive)check(false)}
  }
  update()
  const timer=setInterval(update,120000)
  document.addEventListener('visibilitychange',update)
  return()=>{alive=false;clearInterval(timer);document.removeEventListener('visibilitychange',update)}
 },[id,group,refreshKey,request])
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
  const t=setTimeout(()=>{fail(url);play(false)},22000)
  return()=>clearTimeout(t)
 },[url,loaded,failed,request])
 useEffect(()=>{
  if(!ok||n<2)return
  const next=playing?(index+1)%n:index===n-1?0:index+1
  const pre=new Image();pre.src=frames[next].url
 },[ok,index,n,frames,playing])
 useEffect(()=>{
  if(!url||url!==failed||album?.backup||index!==start)return
  let active=true
  backup(id).then(a=>{if(active){setAlbum(a);warn(true);choose(null)}}).catch(()=>{})
  return()=>{active=false}
 },[id,failed,url,album,index,start])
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
 const error=(!n&&!checking)||(url&&failed===url)
 const status=<div className="anaStatus" role="status">{error?<><span>暫時無法載入圖像</span><button onClick={reload}>重新載入</button><a href="https://www.dsmg.gov.mo/zh-hant" target="_blank" rel="noreferrer">氣象局網站 ↗</a></>:<><RefreshCw className="spin" size={22}/>載入圖像中…</>}</div>
 return <div className="anaLayout">
  <div className="panel anaFigure">
   <div className="anaToolbar">{variants}<div>
    <button onClick={reload} disabled={checking} title="更新圖像" aria-label="更新圖像"><RefreshCw size={18} className={checking?'spin':''}/></button>
    {url&&<a href={url} target="_blank" rel="noreferrer" title="開啟原圖" aria-label="開啟原圖"><ExternalLink size={19}/></a>}
    <button onClick={()=>dialog.current?.showModal()} disabled={!ok} title="放大圖像" aria-label="放大圖像"><Maximize2 size={19}/></button>
   </div></div>
   <div className={'anaCanvas '+group}>
    {url&&<img key={url+request} src={url} referrerPolicy="no-referrer" alt={title+' '+frame.time} onLoad={()=>{ready(url);fail('')}} onError={()=>{fail(url);play(false)}} style={{visibility:ok?'visible':'hidden'}}/>}
    {!ok&&status}
   </div>
  </div>
  <aside className="anaSide">
   <section className="panel anaClock">
    <div className="anaKicker"><b>{forecast?'模式預報':'實況圖像'}</b><span>{n?index+1:0} / {n} 張</span></div>
    <h3>{title}</h3>
    <div className="anaStamp"><strong>{time||'—'}</strong><span>{date} {forecast?'預報有效時間':'觀測時間'}<small>澳門時間 UTC+8</small></span></div>
    {transport}
    {album&&<p className="anaIssued"><Clock3 size={15}/>圖集更新於 {short(album.issued)}</p>}
    {(album?.backup||delayed||stale)&&<p className="anaNote">{album?.backup?'氣象局連線暫時中斷，正顯示 GitHub 備存的單張圖像。':delayed?'未能更新，保留上次載入的圖像。':id==='satellite/VIS'?'可見光圖暫未更新，夜間可切換至紅外線。':'圖集已有延遲，請留意圖上日期及時間。'}</p>}
   </section>
   <section className="panel anaHint"><h3><BookOpen size={19}/>讀圖提示</h3><p>{hint}</p>
   <a href="https://www.dsmg.gov.mo/zh-hant" rel="noreferrer" target="_blank">澳門地球物理氣象局 <ExternalLink size={14}/></a></section>
  </aside>
  <dialog ref={dialog} className="anaDialog" aria-label={title} onKeyDown={e=>{if((e.target as HTMLElement).tagName==='INPUT')return;if(e.key==='ArrowRight')step(Math.min(n-1,index+1));if(e.key==='ArrowLeft')step(Math.max(0,index-1))}}>
   <div className="anaLargeHead"><span>{title}　{frame&&short(frame.time)}</span><button onClick={()=>dialog.current?.close()} aria-label="關閉大圖"><X/></button></div>
   <div className="anaBig">{ok?<img src={url} alt={title} referrerPolicy="no-referrer"/>:status}</div>
   {transport}
  </dialog>
 </div>
}
