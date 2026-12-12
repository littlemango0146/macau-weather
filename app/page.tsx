'use client'
import {useEffect,useRef,useState} from 'react'
import {MapPin,ChevronDown,RefreshCw,Moon,Sun,ArrowUp,ArrowDown,Bell,CloudSun,Download,Check,RadioTower,TriangleAlert,ShieldCheck,Clock3,ArrowUpDown} from 'lucide-react'
import {Analysis} from './analysis'
import {StationMap} from './station-map'
import positions from '../lib/stations.json'
import {Chart,Week,download} from './forecast'
import {WeatherIcon,Metrics,fmt} from './visuals'
import {epoch,local,regions,feeds,parseAll,parseHours,type Station,type Report,type Hourly} from '../lib/weather'
import {githubData,readJSON} from '../lib/github-data'
import {fromDSMG,combineReports,bulletinTime,type TimedReport} from '../lib/weather'
import snapshot from '../lib/snapshot.json'
const sections=['天氣總覽','分區觀測','七日預報','天氣警告','天氣分析']
const hashes=['overview','stations','forecast','warnings','analysis']
const pages=process.env.NEXT_PUBLIC_GITHUB_PAGES==='1'
const source='https://www.dsmg.gov.mo/'
const stored=(key:string)=>{try{return localStorage.getItem('mw:'+key)}catch{return null}}
const save=(key:string,value:string)=>{try{localStorage.setItem('mw:'+key,value)}catch{}}
function load(key:'all',manual:boolean):Promise<Report>
function load(key:'hours',manual:boolean):Promise<Hourly>
async function load(key:keyof typeof feeds,manual:boolean):Promise<any>{
 if(pages)return githubData(key,manual)
 const read=async(direct:boolean)=>{
  const response=await fetch(direct?feeds[key]:'/api/weather?type='+key,{cache:'no-store',signal:AbortSignal.timeout(direct?9500:10000)})
  if(!response.ok)throw Error('No response')
  const json:any=await response.json()
  const data=direct?(key==='all'?parseAll(json):parseHours(json)):json
  if(!data?.[key==='all'?'stations':'hours']?.length)throw Error('Invalid response')
  const stamp=epoch(key==='all'?data.time:data.issued)
  if(!Number.isFinite(stamp)||stamp>Date.now()+3600000||Date.now()-stamp>(key==='all'?35:480)*60000)throw Error('Stale upstream')
  return data
 }
 let done=false
 const server=read(false).then(v=>{done=true;return v})
 const browser=new Promise((resolve,reject)=>{let tried=false;const start=()=>{if(!done&&!tried){tried=true;read(true).then(resolve,reject)}};setTimeout(start,2300);server.catch(start)})
 return Promise.any([server,browser])
}
function dateText(time:string){const d=new Date(time.slice(0,10)+'T00:00:00Z');return d.getUTCFullYear()+'年'+(d.getUTCMonth()+1)+'月'+d.getUTCDate()+'日　星期'+'日一二三四五六'[d.getUTCDay()]}
function Hero({s,report,onSelect,stale}:{s:Station,report:Report,onSelect:(code:string)=>void,stale:boolean}){
 const ref=useRef<HTMLDetailsElement>(null)
 useEffect(()=>{const close=(e:PointerEvent)=>{if(ref.current&&!ref.current.contains(e.target as Node))ref.current.open=false};document.addEventListener('pointerdown',close);return()=>document.removeEventListener('pointerdown',close)},[])
 const showBrief=Math.abs(epoch(report.briefTime)-epoch(s.time))<7200000
 return <section className="hero">
 <div className="stationLine">
 <details ref={ref} onKeyDown={e=>{if(e.key==='Escape'&&ref.current)ref.current.open=false}}>
 <summary aria-label={'切換測站，現為'+s.name}><MapPin size={22} strokeWidth={2.25}/>{s.region} · {s.name}<ChevronDown size={18}/></summary>
 <div className="menu">{report.stations.filter(x=>x.temp!=null).map(x=><button key={x.code} aria-label={x.region+x.name} aria-pressed={x.code===s.code} onClick={()=>{onSelect(x.code);if(ref.current)ref.current.open=false}}><small>{x.region}</small>{x.name}{s.code===x.code&&<Check size={16}/>}</button>)}</div>
 </details>
 <span>{dateText(s.time)}</span></div>
 <div className="readout"><div className="temp">{fmt(s.temp)}<sup>°C</sup></div>
 {showBrief&&report.weather&&<WeatherIcon code={report.icon} desc={report.weather} large/>}
 <div className="condition" title="天氣狀況取自全澳簡報，體感取自所選測站"><strong>{showBrief?report.weather:''}</strong><span>{s.feel?'體感'+s.feel:''}</span></div>
 </div>
 <div className="extremes"><span><ArrowUp/>最高 {fmt(s.hi)}°</span><span><ArrowDown/>最低 {fmt(s.lo)}°</span><span><Clock3/>{s.time.slice(11)} {stale?'記錄':'觀測'}</span></div>
 </section>
}
function Stations({report,select,initial,direct}:{direct:boolean,report:Report,select:(code:string)=>void,initial:string}){
 const [chosen,pick]=useState(initial)
 const top=useRef<HTMLDivElement>(null)
 const geo:Record<string,number[]>=positions

 const [group,filter]=useState('全部'),[sort,order]=useState<{key:'temp'|'rh'|'wind'|'gust'|'rain'|'total'|'pressure',ascending:boolean}|null>(null)
 const rows=report.stations.filter(x=>x.region===group||group==='全部')
 if(sort)rows.sort((a,b)=>{const x=a[sort.key],y=b[sort.key];return x===null?y===null?0:1:y===null?-1:(sort.ascending?1:-1)*(x-y)})
 const cols=[['temp','氣溫 °C'],['rh','濕度 %'],['wind','風速 km/h'],['gust','陣風 km/h'],['rain','小時雨量 mm'],['total','累積雨量 mm'],['pressure','氣壓 hPa']] as const
 const selected=rows.find(x=>x.code===chosen)??rows[0]
 return <div ref={top} className="stationsPage"><div className="sectionHead"><h2><RadioTower/>分區觀測<small>{rows.filter(x=>geo[x.code]).length} 個站點</small></h2>
 <button className="download" onClick={()=>download('澳門各區觀測_'+report.time.slice(0,10),[['測站','分區','經度','緯度','觀測時間','風向',...cols.map(c=>c[1])],...rows.map(r=>[r.name,r.region,...(geo[r.code]||[null,null]),r.time,r.dir,...cols.map(c=>r[c[0]])])])}><Download size={17}/>匯出 CSV</button></div>
 <div className="groups">{['全部',...regions].map(g=><button key={g} aria-pressed={g===group} onClick={()=>filter(g)}>{g}</button>)}</div>
 {selected&&<StationMap rows={rows} selected={selected} onPick={pick} onOpen={select} time={report.time} direct={direct}/>}
 <section className="panel all"><h2>測站數據比較</h2><div className="scroll"><table><thead><tr><th>測站</th><th>風向</th>{cols.map(([key,title])=><th key={key}><button onClick={()=>order({key,ascending:sort?.key===key?!sort.ascending:false})}>{title}{sort?.key===key?(sort.ascending?<ArrowUp/>:<ArrowDown/>):<ArrowUpDown/>}</button></th>)}<th>觀測時間</th></tr></thead>
 <tbody>{rows.map(s=><tr key={s.code} className={s.code===selected?.code?'currentRow':''} onClick={()=>{pick(s.code);top.current?.scrollIntoView({block:'start'})}}><td><button>{s.name}</button></td><td>{s.dir||'—'}</td>{cols.map(([k])=><td key={k}>{fmt(s[k],k==='rh'?0:1)}</td>)}<td>{s.time.slice(11)}</td></tr>)}</tbody></table></div>
 <p className="note">點選站名可在地圖查看測站詳情。累積雨量由當日零時起計，氣壓為海平面氣壓。「—」表示該站沒有提供數據。</p></section></div>
}
function Alerts({report,ok,checked}:{report:Report,ok:boolean,checked:string}){
 return <section className="panel alerts"><div className="sectionHead"><h2><Bell/>天氣警告</h2>{ok&&<span className="date">{pages?bulletinTime(report)+' 綜合報告':checked+' 查詢'}</span>}</div>
 {report.alerts.map(a=><div key={a.label} className={'alert '+(ok&&a.active?'warn':'')}><div><strong>{a.label}</strong>{!ok||!a.known?<span>未能確認</span>:a.active?<span><TriangleAlert/>生效中</span>:<span><ShieldCheck/>未生效</span>}</div>{ok&&a.active&&<p>{a.desc} {a.issued}</p>}</div>)}
 <p className="note">此頁涵蓋以上五類警告。所有警告及最新防災資訊請以<a href={source} target="_blank" rel="noreferrer">氣象局官方公布</a>為準。</p></section>
}
export default function Home(){
 const [imgKey,reloadImages]=useState(0)
 const [tab,setTab]=useState(0),[code,station]=useState('TG'),[dark,theme]=useState(false)
 const [report,setReport]=useState<Report>(snapshot.all),[hourly,setHours]=useState<Hourly>(snapshot.hours)
 const [now,clock]=useState(epoch(snapshot.all.time)),[success,stamp]=useState(0),[hoursOK,hoursStatus]=useState(false),[busy,loading]=useState(true),[attempted,attempt]=useState(false),[toast,say]=useState('')
 const lock=useRef(false),last=useRef(0)
 const [direct,setDirect]=useState(false)
 const directMode=useRef(false)
 function switchSource(){
  directMode.current=!directMode.current
  setDirect(directMode.current)
  refresh(true)
 }
 const current=useRef<TimedReport>(snapshot.all),forecast=useRef<Hourly>(snapshot.hours)
 async function refresh(manual=false){
 if(lock.current)return
 lock.current=true;loading(true);last.current=Date.now();say('')
 const before=current.current.time
 function apply(r:TimedReport,stationsOnly=false){
  if(!Number.isFinite(epoch(r.time))||epoch(r.time)>Date.now()+60000||r.stations.length<17||!r.stations.some(x=>x.temp!=null))throw Error('Invalid observation')
  current.current=combineReports(current.current,r,stationsOnly)
  setReport(current.current)
  if(r.time>=current.current.time)stamp(Date.now())
  if(!directMode.current)save('all',JSON.stringify(current.current))
  return r.time>=current.current.time
 }
 function applyHours(r:Hourly){
  if(!Number.isFinite(epoch(r.issued))||epoch(r.issued)>Date.now()+3600000||!r.hours.length)throw Error('Invalid forecast')
  if(r.issued>=forecast.current.issued){
   forecast.current=r;setHours(r)
   if(!directMode.current)save('hours',JSON.stringify(r))
  }
  hoursStatus(Date.now()-epoch(forecast.current.issued)<28800000)
 }
 const reports=[load('all',manual).then(r=>apply(r))]
 const forecasts=[load('hours',manual).then(applyHours)]
 if(pages&&directMode.current){
  reports.push(readJSON(feeds.all).then(x=>apply(parseAll(x))))
  reports.push(readJSON('https://www.dsmg.gov.mo/uploads/weather/zh-MO/realTimeWeather.json').then(x=>apply(fromDSMG({},x),true)))
  forecasts.push(readJSON(feeds.hours).then(x=>applyHours(parseHours(x))))
 }
 const [observed,predicted]=await Promise.all([Promise.allSettled(reports),Promise.allSettled(forecasts)])
 const received=observed.some(x=>x.status==='fulfilled'&&x.value)
 if(!predicted.some(x=>x.status==='fulfilled'))hoursStatus(false)
 clock(Date.now());loading(false);attempt(true);lock.current=false
 if(manual){
  const time=current.current.time.slice(11)
  say(!received?'未取得較新資料，保留 '+time+' 的觀測':current.current.time>before?'觀測已更新至 '+time:'目前仍是 '+time+' 的觀測')
  setTimeout(()=>say(''),3500)
 }
 }
 useEffect(()=>{
 const hash=()=>{setTab(Math.max(0,hashes.indexOf(location.hash.slice(1))));window.scrollTo(0,0)}
 hash();window.addEventListener('hashchange',hash)
 theme(stored('theme')==='dark');station(stored('station')||'TG')
 try{
 const r=JSON.parse(stored('all')||'null'),h=JSON.parse(stored('hours')||'null')
 if(r?.stations?.length&&r.time>=snapshot.all.time&&epoch(r.time)<=Date.now()+60000){
  current.current=combineReports(snapshot.all,r);setReport(current.current)
 }
 if(h?.hours?.length&&h.issued>snapshot.hours.issued&&epoch(h.issued)<=Date.now()+3600000){forecast.current=h;setHours(h)}
 }catch{}
 clock(Date.now());refresh()
 const check=()=>{clock(Date.now());if(!document.hidden&&Date.now()-last.current>=60000)refresh()}
 const timer=setInterval(check,5000)
 document.addEventListener('visibilitychange',check)
 return()=>{clearInterval(timer);window.removeEventListener('hashchange',hash);document.removeEventListener('visibilitychange',check)}
 },[])
 const selected=report.stations.find(x=>x.code===code&&x.temp!==null)??report.stations.find(x=>x.temp!=null)!
 function choose(c:string){station(c);save('station',c);if(tab!==0)location.hash='overview'}
 const ok=!!success&&now>=epoch(report.time)-60000&&now-success<600000&&now-epoch(report.time)<2100000
 const alertsOK=ok&&now-epoch(bulletinTime(report))<2100000
 const age=Math.max(0,Math.floor((now-epoch(report.time))/60000))
 const active=alertsOK?report.alerts.filter(a=>a.active):[]
 const today=local(now).slice(0,10)
 const description=report.descDate===today?report.description:report.days.find(d=>d.date===today)?.desc
 return <div className={'shell'+(dark?' dark':'')}>
 <header><div className="wrap head">
 <a className="brand" href="#overview"><img src="./favicon.svg" alt="" width="43" height="40"/>澳門氣象站</a>
 <nav>{[0,1,4,2,3].map(i=><a key={sections[i]} href={'#'+hashes[i]} aria-current={tab===i?'page':undefined}>{sections[i]}{i===3&&active.length>0&&<em>{active.length}</em>}</a>)}</nav>
 <div className="controls">
 <span className={'state '+(ok&&age<15?'fresh':'')} role="status" title={report.time+' 測站觀測'}>{tab===4?'測站 '+report.time.slice(11):ok?report.time.slice(11)+' · '+(age?age+' 分鐘前':'剛剛'):!attempted?'同步中':'暫存資料'}</span>
 <button title="重新整理" aria-label="重新整理" disabled={busy} onClick={()=>{if(tab===4)reloadImages(x=>x+1);refresh(true)}}><RefreshCw size={18} className={busy?'spin':''}/></button>
 <button title={dark?'切換淺色模式':'切換深色模式'} aria-label="切換深色模式" aria-pressed={dark} onClick={()=>{theme(!dark);save('theme',dark?'light':'dark')}}>{dark?<Sun/>:<Moon/>}</button></div>
 </div></header>
 <main className="wrap">
 {tab!==4&&pages&&attempted&&(direct||age>=15||!ok)&&<div className="syncBar">
 <span>{direct?'正同步查詢氣象局及 GitHub':age>=15?'GitHub 的觀測距今已過 '+age+' 分鐘':'GitHub 資料暫未同步'}</span>
 <button disabled={busy} onClick={switchSource}>{direct?'只讀取 GitHub':'本頁直接查詢氣象局'}</button>
 </div>}
 {tab!==4&&attempted&&!ok&&<div className="notice"><TriangleAlert size={18}/>未能取得最新觀測。以下為 {report.time} 的記錄，警告狀態未確認。<a href={source} target="_blank" rel="noreferrer">查閱氣象局</a></div>}
 {tab!==4&&ok&&!alertsOK&&<div className="notice"><TriangleAlert size={18}/>警告資料未同步，請<a href={source} target="_blank" rel="noreferrer">查閱氣象局</a></div>}
 {tab!==3&&active.length>0&&<a className="notice" href="#warnings"><Bell size={18}/>{active.map(a=>a.label).join('、')}警告生效中，點此查看詳情</a>}
 {tab===0&&<>
 <Hero s={selected} report={report} onSelect={choose} stale={!ok}/>
 <Metrics s={selected}/>
 <div className="grid"><div className="left"><Chart now={now} failed={!hoursOK} data={hourly}/>
 {description&&<section className="panel summary"><h2><CloudSun/>今日天氣</h2><p>{report.descDate===today&&report.overview}{description.replace(/[\r\n]/g,'')}</p></section>}</div>
 <Week report={report} today={today}/></div>
 </>}
 {tab===1&&<Stations report={report} select={choose} initial={selected.code} direct={direct}/>}
 {tab===2&&<div className="forecastPage"><Week full report={report} today={today}/><Chart now={now} data={hourly} failed={!hoursOK}/></div>}
 {tab===4&&<Analysis refreshKey={imgKey}/>}
 {tab===3&&<Alerts report={report} ok={alertsOK} checked={local(success)}/>}
 </main>
 <footer className="wrap"><span>資料來源　<a href={source} target="_blank" rel="noreferrer">澳門地球物理氣象局（SMG）</a></span>{tab===4?<span>圖像由氣象局提供　·　每 2 分鐘檢查新圖　·　以原圖標示為準</span>:<span>天氣圖示及預報適用於全澳　·　澳門時間 UTC+8　·　{pages?<a href="https://github.com/littlemango0146/macau-weather/tree/main/public/data" target="_blank" rel="noreferrer">GitHub 資料 · 每分鐘檢查更新</a>:'每分鐘自動查詢'}</span>}</footer>
 {tab!==4&&pages&&!direct&&ok&&age<15&&<div className="wrap optIn"><button disabled={busy} onClick={switchSource}>本頁直接查詢氣象局</button></div>}
 {toast&&<div role="status" className="toast">{toast}</div>}</div>
}
