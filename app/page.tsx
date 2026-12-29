'use client'
import {useEffect,useRef,useState} from 'react'
import {MapPin,ChevronDown,RefreshCw,Moon,Sun,ArrowUp,ArrowDown,CloudSun,Download,Check,RadioTower,TriangleAlert,ArrowUpDown,Map,CalendarDays,Bell,Layers,Wind,ArrowUpRight} from 'lucide-react'
import {Alerts,SignalNotice} from './warnings'
import {thermal} from '../lib/insights'
import {MiniRadar,Highlights} from './insights'
import {useNearby} from './use-nearby'
import {Sky} from './sky'
import {CycloneLink} from './cyclone'
import {Analysis,warmRadar} from './analysis'
import {StationMap} from './station-map'
import positions from '../lib/stations.json'
import {Chart,Week,useWeek,HourStrip,download} from './forecast'
import {WeatherIcon,Metrics,fmt} from './visuals'
import {epoch,local,regions,combineReports,bulletinTime,type Station,type Report,type Hourly,type TimedReport} from '../lib/weather'
import {useFeed} from './pro-common'
import {cooperationCodes,cooperationWeather,unmonitored} from '../lib/weather'
import {bureau,observations,hourlyForecast} from '../lib/live'
import './dashboard.css'
import {LifePage,LifeShortcuts} from './life'
const sections=['天氣總覽','分區觀測','七日預報','天氣警告','天氣分析','熱帶氣旋','生活氣象']
const hashes=['overview','stations','forecast','warnings','analysis','cyclone','life']
const source='https://www.dsmg.gov.mo/'
const stored=(key:string)=>{try{return localStorage.getItem('mw:'+key)}catch{return null}}
const save=(key:string,value:string)=>{try{localStorage.setItem('mw:'+key,value)}catch{}}
const mobileNav=[[0,CloudSun,'首頁'],[1,Map,'分區'],[4,Layers,'分析'],[2,CalendarDays,'預報'],[3,Bell,'警告']] as const
function dateText(time:string){
 const d=new Date(time.slice(0,10)+'T00:00:00Z')
 return (d.getUTCMonth()+1)+'月'+d.getUTCDate()+'日　週'+'日一二三四五六'[d.getUTCDay()]
}
function Hero({s,report,onSelect,stale,cyclone,now,near}:{near:ReturnType<typeof useNearby>,s:Station,report:Report,onSelect:(code:string)=>void,stale:boolean,cyclone:boolean,now:number}){
 const ref=useRef<HTMLDetailsElement>(null)
 useEffect(()=>{const close=(e:PointerEvent)=>{if(ref.current&&!ref.current.contains(e.target as Node))ref.current.open=false};document.addEventListener('pointerdown',close);return()=>document.removeEventListener('pointerdown',close)},[])
 const {apparent,heat}=thermal(s)
 const showBrief=s.region!=='合作區'&&!stale&&Math.abs(epoch(report.briefTime)-now)<7200000
 const time=stale?s.time:local(now)
 return <section className="skyCard">
 <Sky time={time} code={showBrief?report.icon:''} description={showBrief?report.weather:''} cyclone={cyclone}/>
 <div className="skyHeading">
 <details ref={ref} onKeyDown={e=>{if(e.key==='Escape'&&ref.current)ref.current.open=false}}>
 <summary aria-label={'切換測站，現為'+s.name}><MapPin size={19}/>{s.region} · {s.name}<ChevronDown size={17}/></summary>
 <div className="menu">
 <button aria-pressed={near.auto&&!near.device} onClick={()=>{onSelect('auto');if(ref.current)ref.current.open=false}}>自動選站（IP 估算）{near.auto&&!near.device&&<Check size={16}/>}</button>
 <button disabled={near.busy} aria-pressed={near.device} onClick={()=>near.locate(()=>{onSelect('device');if(ref.current)ref.current.open=false})}>{near.busy?'正在定位…':'使用裝置位置'}{near.device&&<Check size={16}/>}</button>
 <p className="nearHelp" role="status">{near.error||'自動模式透過 GeoJS 估算 IP 位置。手動選站會關閉自動定位。'}</p>
 {report.stations.filter(x=>x.temp!=null).map(x=><button key={x.code} aria-label={x.region+x.name} aria-pressed={!near.auto&&x.code===s.code} onClick={()=>{onSelect(x.code);if(ref.current)ref.current.open=false}}><small>{x.region}</small>{x.name}{!near.auto&&s.code===x.code&&<Check size={16}/>}</button>)}</div>
 </details>
 <span className="nearDate">{dateText(time)}{near.status&&<small role="status">{near.status}</small>}</span></div>
 <div className="skyBody">
 <a className="degrees" href={'#stations?station='+s.code+'&layer=temp'} title="查看各站氣溫">{fmt(s.temp)}<sup>°C</sup></a>
 <div className="skyDescription">
 {showBrief&&report.weather&&<strong><WeatherIcon code={report.icon} desc={report.weather} large/>{report.weather}</strong>}
 <span title="陰涼處體感溫度依氣溫、濕度和風速估算">{apparent!=null?'體感約 '+fmt(apparent)+'°C':s.feel}</span>
 {heat!=null&&<span>酷熱指數 {fmt(heat)}°C</span>}
 </div>
 </div>
 <div className="skyRange"><span><ArrowUp/>最高 {fmt(s.hi)}°</span><span><ArrowDown/>最低 {fmt(s.lo)}°</span></div>
 {(stale||report.time!==s.time)&&<small>{s.time} {stale?'記錄':'觀測'}</small>}
 </section>
}
function Regional({report,query,select,initial,refreshKey,now}:{report:Report|null,query:string,select:(code:string)=>void,initial:string,refreshKey:number,now:number}){
 const params=new URLSearchParams(query)
 const hq=params.get('area')==='hengqin'||cooperationCodes.includes(params.get('station')||'')
 const feed=useFeed(hq?bureau+'hengqinActualWeather.json':'',refreshKey,60000)
 const zone=cooperationWeather(feed.data)
 const data=hq?zone:report
 const age=zone?now-epoch(zone.time):0
 return <>
  <div className="zoneSwitch">
   <div className="tabs" role="group" aria-label="觀測區域">
    <a href="#stations" aria-current={!hq?'page':undefined}>澳門</a>
    <a href="#stations?area=hengqin" aria-current={hq?'page':undefined}>合作區</a>
   </div>
   {data&&<span>{hq?'合作區':'澳門'} · {data.time.slice(5,16).replace('-','/')} 觀測</span>}
  </div>
  {hq&&<>
   {feed.notice}
   {!report&&<p className="notice">澳門觀測和警告暫未確認</p>}
   {feed.data&&!zone&&<p className="notice">暫無可用的合作區觀測。</p>}
   {zone&&(age>35*60000||age< -60000)&&<p className="notice">合作區觀測時間異常或延遲，請留意資料日期。</p>}
   {zone&&<div className="crossReadings panel">
    {[zone.stations.find(s=>s.code==='G1280'),...['UM','DC'].map(code=>report?.stations.find(s=>s.code===code))].map(s=>s&&
     <a key={s.code} href={'#stations?station='+s.code+'&layer=temp'}><span>{s.name}</span><b>{fmt(s.temp)}{s.temp!=null?'°C':''}</b><small>{s.time.slice(s.time.slice(0,10)===local(now).slice(0,10)?11:5)}</small></a>)}
   </div>}
   <p className="zoneNote">雨量欄的 / 表示沒有監測，— 表示暫無讀數。澳琴兩地分別更新。</p>
  </>}
  {data&&<Stations key={query} report={data} select={select} initial={initial} refreshKey={refreshKey} query={query}/>}
  {hq&&<a className="lifeSource" href="https://www.dsmg.gov.mo/zh-hant/realtime-weather" target="_blank" rel="noreferrer">氣象局分區天氣 ↗</a>}
 </>
}
function Stations({report,select,initial,refreshKey,query}:{query:string,refreshKey:number,report:Pick<Report,"stations"|"time">,select:(code:string)=>void,initial:string}){
 const params=new URLSearchParams(query)
 const [chosen,pick]=useState(params.get('station')||initial)
 const top=useRef<HTMLDivElement>(null)
 const geo:Record<string,number[]>=positions

 const [group,filter]=useState(params.get('area')==='bridges'?'橋樑':'全部'),[sort,order]=useState<{key:'temp'|'rh'|'wind'|'gust'|'rain'|'total'|'pressure',ascending:boolean}|null>(null)
 const hq=report.stations[0]?.region==="合作區"
 const rows=report.stations.filter(x=>x.region===group||group==='全部')
 if(sort)rows.sort((a,b)=>{const x=a[sort.key],y=b[sort.key];return x===null?y===null?0:1:y===null?-1:(sort.ascending?1:-1)*(x-y)})
 const cols=[['temp','氣溫 °C'],['rh','濕度 %'],['wind','風速 km/h'],['gust','陣風 km/h'],['rain','小時雨量 mm'],['total','累積雨量 mm'],['pressure','氣壓 hPa']] as const
 const selected=rows.find(x=>x.code===chosen)??rows[0]
 return <div ref={top} className={hq?"stationsPage hqPage":"stationsPage"}><div className="sectionHead"><h2><RadioTower/>分區觀測<small>{rows.filter(x=>geo[x.code]).length} 個站點</small></h2>
 <button title="匯出 CSV" aria-label="匯出各站 CSV" className="download" onClick={()=>download((hq?'合作區觀測_':'澳門各區觀測_')+report.time.slice(0,10),[['測站','分區','經度','緯度','觀測時間','風向',...cols.map(c=>c[1])],...rows.map(r=>[r.name,r.region,...(geo[r.code]||[null,null]),r.time,r.dir,...cols.map(c=>unmonitored(r,c[0])?'/':r[c[0]])])])}><Download size={17}/><span>匯出 CSV</span></button></div>
 {!hq&&<div className="groups">{['全部',...regions].map(g=><button key={g} aria-pressed={g===group} onClick={()=>filter(g)}>{g}</button>)}</div>}
 {selected&&<StationMap initialLayer={params.get('layer')} allStations={report.stations} rows={rows} selected={selected} onPick={pick} onOpen={select} time={report.time} refreshKey={refreshKey}/>}
 <section className="panel all"><h2>測站數據比較</h2><div className="scroll"><table><thead><tr><th>測站</th><th>風向</th>{cols.map(([key,title])=><th key={key}><button onClick={()=>order({key,ascending:sort?.key===key?!sort.ascending:false})}>{title}{sort?.key===key?(sort.ascending?<ArrowUp/>:<ArrowDown/>):<ArrowUpDown/>}</button></th>)}<th>觀測時間</th></tr></thead>
 <tbody>{rows.map(s=><tr key={s.code} className={s.code===selected?.code?'currentRow':''} onClick={()=>{pick(s.code);top.current?.scrollIntoView({block:'start'})}}><td><button>{s.name}</button></td><td>{s.dir||'—'}</td>{cols.map(([k])=><td key={k}>{unmonitored(s,k)?'/':fmt(s[k],k==='rh'?0:1)}</td>)}<td>{s.time.slice(11)}</td></tr>)}</tbody></table></div>
 <p className="note">點選站名可在地圖查看測站詳情。{hq?'雨量欄的 / 表示沒有監測，匯出 CSV 時保留原標記。':'累積雨量由當日零時起計，氣壓為海平面氣壓。「—」表示該站沒有提供數據。'}</p></section></div>
}
export default function Home(){
 const [mapQuery,mapLink]=useState('')
 const [refreshKey,reload]=useState(0)
 const [tab,setTab]=useState(0),[code,station]=useState(''),[dark,theme]=useState(false)
 const [report,setReport]=useState<TimedReport|null>(null),[hourly,setHours]=useState<Hourly|null>(null)
 const [now,clock]=useState(0),[online,connected]=useState(false),[confirmed,confirmWarnings]=useState(false)
 const [hoursOK,hoursStatus]=useState(false),[busy,loading]=useState(true),[attempted,attempt]=useState(false),[toast,say]=useState('')
 const lock=useRef(false),last=useRef(0),current=useRef<TimedReport|null>(null)
 async function refresh(manual=false){
  if(lock.current)return
  lock.current=true;loading(true);last.current=Date.now();say('')
  if(manual)reload(x=>x+1)
  const before=current.current?.time
  const obs=observations(r=>{
   const prev=current.current
   const merged=prev?combineReports(prev,r):r
   if(!merged.days.length&&r.days.length){
    merged.days=r.days;merged.issued=r.issued
   }
   current.current=merged
   setReport(merged);clock(Date.now());connected(true)
   if(bulletinTime(r))confirmWarnings(true)
  }).then(({received,confirmed})=>{
   connected(received);confirmWarnings(confirmed)
   return received
  }).catch(()=>{connected(false);confirmWarnings(false);return false})
  const received=await obs
  clock(Date.now());loading(false);attempt(true);lock.current=false
  if(manual){
   const time=current.current?.time
   say(!received||!time?'暫時無法取得最新觀測':time===before?'目前仍是 '+time.slice(11)+' 的觀測':'觀測已更新至 '+time.slice(11))
   setTimeout(()=>say(''),3500)
  }
 }
 useEffect(()=>{
  const hash=()=>{const [page,q='']=location.hash.slice(1).split('?');mapLink(q);setTab(Math.max(0,hashes.indexOf(page)));window.scrollTo(0,0)}
  hash();window.addEventListener('hashchange',hash)
  theme(stored('theme')==='dark');station(stored('station')||'auto')
  clock(Date.now());refresh()
  const check=()=>{clock(Date.now());if(!document.hidden&&Date.now()-last.current>=60000)refresh()}
  const resume=()=>{if(!document.hidden&&Date.now()-last.current>=10000)refresh()}
  const restored=(e:PageTransitionEvent)=>{if(e.persisted)refresh()}
  const timer=setInterval(check,5000)
  document.addEventListener('visibilitychange',resume)
  window.addEventListener('online',resume)
  window.addEventListener('pageshow',restored)
  return()=>{clearInterval(timer);window.removeEventListener('hashchange',hash);document.removeEventListener('visibilitychange',resume);window.removeEventListener('online',resume);window.removeEventListener('pageshow',restored)}
 },[])
 const forecastStamp=useRef({time:0,key:-1})
 const [fetchingHours,fetching]=useState(true)
 const forecastPage=tab===0||tab===2||(tab===6&&!mapQuery)
 useEffect(()=>{
  if(!forecastPage)return
  let alive=true
  function load(){
   if(document.hidden||forecastStamp.current.key===refreshKey&&Date.now()-forecastStamp.current.time<540000)return
   fetching(true)
   hourlyForecast().then(r=>{
    if(!alive)return
    forecastStamp.current={time:Date.now(),key:refreshKey}
    setHours(old=>old&&old.issued>r.issued?old:r)
    hoursStatus(Date.now()-epoch(r.issued)<28800000)
   }).catch(()=>{if(alive)hoursStatus(false)}).finally(()=>{if(alive)fetching(false)})
  }
  load()
  const timer=setInterval(load,60000)
  document.addEventListener('visibilitychange',load)
  return()=>{alive=false;clearInterval(timer);document.removeEventListener('visibilitychange',load)}
 },[forecastPage,refreshKey])
 const near=useNearby(report?.stations??[],code,tab===0,now,refreshKey)
 const selected=near.selected
 function choose(c:string){
  if(c==='device'){station('auto');return}
  near.reset();station(c);save('station',c)
  if(tab!==0)location.hash='overview'
 }
 const ok=!!report&&online&&now>=epoch(report.time)-60000&&now-epoch(report.time)<2100000
 const alertsOK=!!report&&ok&&confirmed&&now-epoch(bulletinTime(report))<2100000
 const age=report?Math.max(0,Math.floor((now-epoch(report.time))/60000)):0
 const active=alertsOK?report.alerts.filter(a=>a.active):[]
 const tc=active.some(a=>a.label==='熱帶氣旋')
 const tcStatus=!alertsOK||!report?.alerts[0]?.known?'狀態未確認':tc?'生效中':'未生效'
 const today=local(now).slice(0,10)
 const forecast=useWeek((tab===0||tab===2)&&now>0,today,refreshKey,report)
 const description=report?.descDate===today?report.description:forecast.week.days.find(d=>d.date===today)?.desc
 const status=!report?(busy?'同步中':'未能連線'):!ok?'暫存資料':<span>{report.time.slice(11)}<span className="readingAge">{age?age+' 分鐘前':'剛剛'}</span></span>
 const life={now,refreshKey,ok,station:selected,report,hourly:hourly&&hoursOK&&now-epoch(hourly.issued)<8*3600000?hourly:null}
 const chart=hourly?<Chart now={now} failed={!hoursOK} data={hourly}/>:<div className="panel empty">{fetchingHours?'正在讀取逐小時預報…':'逐小時預報暫時無法使用'}</div>
 return <div className={'shell'+(dark?' dark':'')}>
 <header><div className="wrap head">
 <a className="brand" href="#overview"><img src="./favicon.svg" alt="" width="43" height="40"/>澳門氣象站</a>
 <nav aria-label="桌面主選單" className="desktopNav">{[0,1,6,4,2,5,3].map(i=><a key={sections[i]} onPointerEnter={i===4?warmRadar:undefined} onFocus={i===4?warmRadar:undefined} href={'#'+hashes[i]} aria-current={tab===i?'page':undefined}>{sections[i]}{i===3&&active.length>0&&<em>{active.length}</em>}</a>)}</nav>
 <div className="controls">
 <span className={'state '+(ok&&age<15?'fresh':'')} role="status" title={report?report.time+' 測站觀測':undefined}>{status}</span>
 <button title="重新整理" aria-label="重新整理" disabled={busy} onClick={()=>refresh(true)}><RefreshCw size={18} className={busy?'spin':''}/></button>
 <button title={dark?'切換淺色模式':'切換深色模式'} aria-label="切換深色模式" aria-pressed={dark} onClick={()=>{theme(!dark);save('theme',dark?'light':'dark')}}>{dark?<Sun/>:<Moon/>}</button></div>
 </div></header>
 <nav aria-label="手機主選單" className="bottomNav">{mobileNav.map(([i,Icon,label])=>
  <a key={i} href={'#'+hashes[i]} onClick={()=>{if(location.hash==='#'+hashes[i])window.scrollTo(0,0)}} aria-current={(tab===5?4:tab===6?0:tab)===i?'page':undefined}>
   <span><Icon size={22} strokeWidth={2}/>{i===3&&active.length>0&&<em>{active.length}</em>}</span>{label}
  </a>)}</nav>
 <main className="wrap">
 {tab!==4&&tab!==6&&!(tab===1&&mapQuery.includes("hengqin"))&&!report&&tab!==2&&<section className="panel connection" role="status">
  {busy?<><RefreshCw size={24} className="spin"/>正在向澳門氣象局讀取觀測…</>:<>
   <TriangleAlert size={25}/>暫時無法取得氣象局觀測及警告
   <div><button onClick={()=>refresh(true)}>重新查詢</button><a href={source} target="_blank" rel="noreferrer">氣象局網站 ↗</a></div>
  </>}
 </section>}
 {tab===6&&attempted&&!report&&<div className="notice"><TriangleAlert size={18}/>暫時無法確認天氣警告。<a href={source} target="_blank" rel="noreferrer">查閱氣象局</a></div>}
 {(tab!==4||mapQuery==="rain")&&report&&!ok&&<div className="notice"><TriangleAlert size={18}/>未能取得最新觀測。氣象站記錄停留在 {report.time}，警告狀態未確認。<a href={source} target="_blank" rel="noreferrer">查閱氣象局</a></div>}
 {tab!==4&&ok&&attempted&&(!alertsOK||report.alerts.some(a=>!a.known))&&<div className="notice"><TriangleAlert size={18}/>部分或全部警告狀態未能確認，請<a href={source} target="_blank" rel="noreferrer">查閱氣象局</a></div>}
 {tab!==0&&tab!==3&&active.length>0&&<SignalNotice items={active}/>}
 {tab===0&&selected&&report&&<>
 <div className="homeAlert">
 {active.length>0&&<SignalNotice items={active}/>}
 <div className="homeLinks">
 <CycloneLink signal={tc} refreshKey={refreshKey}/>
 {(tc||active.some(a=>a.label==='強烈季候風'))&&<a href="#stations?area=bridges&layer=wind"><Wind size={18}/>橋樑風力<ArrowUpRight size={15}/></a>}
 </div></div>
 <div className="homeLead"><Hero near={near} s={selected} report={report} onSelect={choose} stale={!ok} cyclone={tc} now={now}/>
 <Metrics s={selected}/>
 <LifeShortcuts {...life}/>
 {hourly&&hoursOK&&<HourStrip data={hourly} now={now}/>}
 <MiniRadar refreshKey={refreshKey}/></div>
 <div className="grid homeOutlook">{chart}<Week forecast={forecast} today={today}/></div>
 <Highlights report={report}/>
 {description&&<section className="panel summary"><h2><CloudSun/>今日天氣</h2><p>{report.descDate===today&&report.overview}{description.replace(/[\r\n]/g,'')}</p></section>}
 <details className="method"><summary>體感、酷熱指數和露點如何計算？</summary>體感採用陰涼處表觀溫度公式，按本站氣溫、濕度及風速估算，未計入日曬。酷熱指數採用美國國家氣象局公式，僅在適用的高溫條件下顯示。露點優先採用氣象局讀數，缺值時以 Magnus 公式估算。估算值僅供參考，天氣警告以氣象局為準。</details>
 </>}
 {tab===0&&!report&&attempted&&<><Week forecast={forecast} today={today}/><LifeShortcuts {...life}/></>}
 {tab===6&&<LifePage view={mapQuery} {...life}/>}
 {tab===1&&<Regional query={mapQuery} report={report} now={now} select={choose} initial={selected?.code??'TG'} refreshKey={refreshKey}/>}
 {tab===2&&<div className={mapQuery==="hours"?"forecastPage hoursFirst":"forecastPage"}><Week full forecast={forecast} today={today}/>{chart}</div>}
 {(tab===4||tab===5)&&<Analysis key={tab===5?'cyclone':mapQuery} view={tab===5?'cyclone':mapQuery} report={report} refreshKey={refreshKey} signal={tcStatus}/>}
 {tab===3&&report&&<Alerts report={report} ok={alertsOK}/>}
 </main>
 <footer className="wrap"><span>資料來源　<a href={source} target="_blank" rel="noreferrer">澳門地球物理氣象局（SMG）</a></span>{tab===6?<span>澳門時間 UTC+8　·　各項資料分別更新</span>:tab===4&&['','radarMap','forecast','satellite','lightning'].includes(mapQuery)?<span>圖源見各圖說明　·　每 2 分鐘檢查新圖　·　以原圖標示為準</span>:<span>澳門時間 UTC+8　·　每分鐘直接查詢氣象局</span>}</footer>
 {toast&&<div role="status" className="toast">{toast}</div>}</div>
}
