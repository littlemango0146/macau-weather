import {useState} from 'react'
import {ArrowUpRight,ArrowUp,ArrowDown,CloudSun,Wind,Sun,Sunrise,Sunset,Moon,Shirt,Umbrella,Leaf,Waves,MapPin,ChevronRight,Clock3,Droplets,Footprints} from 'lucide-react'
import {thermal} from '../lib/insights'
import {local,epoch,type Station,type Report,type Hourly} from '../lib/weather'
import {bureau} from '../lib/live'
import {stamp,fresh,hour,minute,tideTurns,tideExtremes,areas,waterSummary,grade,levels,substances,airTrend,airOutlook} from '../lib/life'
import {useFeed} from './pro-common'
import {useWater,useAir,useTides} from './life-feeds'
import {Timeline} from './life-chart'
import {fmt} from './visuals'
import './life.css'

const root='https://www.dsmg.gov.mo/zh-hant/'
const tabs=[
 ['guide','生活指南',CloudSun,'#de8121'],
 ['tide','潮汐日照',Waves,'#117cd9'],
 ['water','水浸監測',Droplets,'#078dad'],
 ['air','空氣質素',Leaf,'#09876c']
] as const
const link=(k:string)=>k==='guide'?'#life':'#life?'+k
type Props={now:number,refreshKey:number}
type LocalInfo=Props&{station?:Station,report:Report|null,hourly:Hourly|null,ok:boolean}
const clock=(ms:number)=>local(ms).slice(11,16)
const centimetres=(m:number)=>Number((m*100).toFixed(1))+' cm'
const date=(ms:number)=>local(ms).slice(5,16).replace('-','/')
function Source({url,children}:{url:string,children:React.ReactNode}){
 return <a className="lifeSource" href={root+url} target="_blank" rel="noreferrer">{children}<ArrowUpRight size={15}/></a>
}
function shower({now,hourly,ok,report,station}:LocalInfo){
 const next=hourly?.hours.filter(h=>epoch(h.time)>now&&epoch(h.time)<=now+6*hour)??[]
 const rain=next.find(h=>['11','12','13','14','15','29'].includes(String(h.icon)))
 const wet=ok&&report&&fresh(stamp(report.briefTime),now,2*hour)&&/[雨雷]/.test(report.weather)
 if(rain)return ['帶備雨具','全澳逐時預報顯示，'+(rain.time.slice(0,10)===local(now).slice(0,10)?'今日':'明日')+' '+rain.time.slice(11,16)+' 有雨。']
 if(wet)return ['帶備雨具','氣象局最新天氣簡報提到'+report.weather+'。']
 if(ok&&station&&fresh(stamp(station.time),now,35*minute)&&station.rain!=null&&station.rain>0)return ['帶備雨具',station.name+' 錄得小時雨量 '+fmt(station.rain)+' mm。']
 if(next.filter(h=>h.icon).length===6)return ['留意雨區','未來六小時逐時圖示未見降雨，出門前可再看雷達。']
 return ['查看雷達','暫未取得完整逐時預報。']
}

export function LifeShortcuts(props:LocalInfo){
 const {now,refreshKey}=props
 const tide=useTides(refreshKey,now),water=useWater(refreshKey,now),air=useAir(refreshKey,now)
 const pending=(feed:{data:any,failed:boolean})=>feed.failed?'未能更新':feed.data?'暫缺':'讀取中'
 const a=air.readings
 const items=[shower(props)[0],
  tide.failed?pending(tide):tide.current?tide.latest!.v.toFixed(2)+' m':tide.latest?'資料延遲':pending(tide),
  water.failed?pending(water):water.max==null?pending(water):water.max>0?'最高 '+centimetres(water.max):water.valid+'/'+water.rows.length+' 站有效',
  air.failed?pending(air):a.length&&air.current?'AQI '+(Math.min(...a)===Math.max(...a)?a[0]:Math.min(...a)+'–'+Math.max(...a)):a.length?'資料延遲':pending(air)]
 return <div className="lifeShortcuts panel">
  {tabs.map(([key,title,Icon,color],i)=><a key={key} href={link(key)}>
   <span><Icon size={19} style={{color}}/>{title}<ChevronRight size={14}/></span><b>{items[i]}</b>
  </a>)}
 </div>
}

export function LifePage(props:LocalInfo&{view:string}){
 const current=tabs.find(t=>t[0]===props.view)?.[0]??'guide'
 return <section className="life">
  <div className="lifeTitle"><h2><CloudSun/>生活氣象</h2>
   <div className="lifeTabs">{tabs.map(([key,title,Icon])=><a key={key} href={link(key)} aria-current={key===current?'page':undefined}><Icon size={18}/>{title}</a>)}</div>
  </div>
  {current==='guide'?<Guide {...props}/>:current==='tide'?<Tides {...props}/>:current==='water'?<Water {...props}/>:<Air {...props}/>}
 </section>
}

function Guide(props:LocalInfo){
 const {now,station,report,ok,refreshKey}=props
 const s=station&&ok&&fresh(stamp(station.time),now,35*minute)?station:null
 const temp=s?thermal(s).apparent??s.temp:null
 const outfit=temp==null?'等候觀測':temp<13?'厚外套':temp<19?'薄外套':temp<25?'輕便長袖':'輕薄衣物'
 const [advice,rainDetail]=shower(props)
 const uv=report?.uv
 const index=uv&&uv.index!=null&&uv.index>=0&&fresh(stamp(uv.time),now,60*minute)?uv.index:null
 const bridges=ok?report?.stations.filter(t=>t.region==='橋樑'&&t.wind!=null&&fresh(stamp(t.time),now,35*minute)).sort((a,b)=>b.wind!-a.wind!)??[]:[]
 const wet=advice==='帶備雨具'||(s?.rh!=null&&s.rh>=85)
 const tips=[
  [Umbrella,'雨具',advice,rainDetail,'#analysis'],
  [Shirt,'穿衣',outfit,s&&temp!=null?(thermal(s).apparent!=null?'體感約 ':'氣溫 ')+fmt(temp)+'°C，可按個人習慣調整。':'本區讀數暫缺。','#overview'],
  [Wind,'晾曬',wet?'宜在室內晾曬':s?.rh!=null?'留意濕度':'等候觀測',s?.rh!=null?'相對濕度 '+fmt(s.rh,0)+'%。'+(s.rh>=85?'衣物較難乾。':wet?'戶外晾衣要留意雨勢。':'可再查看雨帶位置。'):'暫未有濕度讀數。','#analysis?rain'],
  [Sun,'紫外線',index==null?'暫缺':'UV '+index,index==null?'近一小時未有有效讀數。':'澳門 '+uv!.time.slice(11,16)+' 觀測，日間指數可隨雲量改變。',''],
  [Footprints,'戶外活動','查看空氣預報','比較各區指數，查看氣象局分時段預測。','#life?air'],
  [Waves,'沿岸出行','查看實測水位','查看內港、半島和路氹各低窪地點的讀數。','#life?water']
 ] as const
 return <div className="lifeGrid">
  <section className="panel">
   <div className="lifeHead"><h3><MapPin/>{s?.name??'澳門'} · 出門前</h3><small>{s&&s.time.slice(11)+' 觀測'}</small></div>
   <p className="lifeNote">本站按測站實況與全澳預報整理，供日常參考。</p>
   <div className="tipGrid">{tips.map(([Icon,label,title,detail,href])=>{
    const content=<><span><Icon size={18}/>{label}{href&&<ChevronRight size={15}/>}</span><b>{title}</b><p>{detail}</p></>
    return href?<a key={label} href={href}>{content}</a>:<div key={label}>{content}</div>
   })}</div>
  </section>
  <aside className="lifeStack">
   <section className="panel">
    <div className="lifeHead"><h3><Wind/>橋樑風力</h3><a href="#stations?area=bridges&layer=wind">地圖 ›</a></div>
    <p className="lifeNote">按風速排列，單位為 km/h。</p>
    {bridges.length?<div className="bridgeReadings"><div><span>測站</span><span>風向</span><span>風速</span><span>陣風</span></div>
     {bridges.map(b=><a href={'#stations?area=bridges&station='+b.code+'&layer=wind'} key={b.code}><span>{b.name}<small>{b.time.slice(11)}</small></span><span>{b.dir||'—'}</span><b>{fmt(b.wind)}</b><strong>{fmt(b.gust)}</strong></a>)}</div>:<p className="lifeNote">未能確認最新橋樑觀測。</p>}
    <a className="lifeSource" href="#warnings">查閱澳門天氣警告 <ChevronRight size={16}/></a>
   </section>
   <Daylight now={now} refreshKey={refreshKey}/>
  </aside>
 </div>
}
function Daylight({now,refreshKey}:{now:number,refreshKey:number}){
 const tide=useTides(refreshKey,now)
 const day=tide.sky.find(s=>s.day===local(now).slice(0,10))
 if(!day)return null
 return <a className="panel sunLink" href="#life?tide"><span><Sunrise/>日出 {day.rise}</span><span><Sunset/>日落 {day.set}</span><ChevronRight size={16}/></a>
}
function Tides({now,refreshKey}:Props){
 const feed=useTides(refreshKey,now)
 const [ahead,choose]=useState(0)
 const day=local(now+ahead*24*hour).slice(0,10)
 const start=stamp(day+' 00:00')
 const light=feed.sky.find(s=>s.day===day)
 const turns=tideTurns(feed.forecast)
 const next=turns.find(p=>p.t>now&&p.t<start+48*hour)
 const highLow=turns.filter(p=>p.t>=start&&p.t<start+24*hour)
 const last=feed.latest
 const extremes=ahead?tideExtremes(feed.forecast,start):[]
 const forecast={title:'預測',color:'var(--green)',data:feed.forecast,gap:hour,dashed:true}
 return <div className="lifeGrid">
  <section className="panel">
   <div className="lifeHead"><h3><Waves/>澳門潮汐</h3><div className="tabs">{['今日','明日'].map((d,i)=><button key={d} aria-pressed={ahead===i} onClick={()=>choose(i)}>{d}</button>)}</div></div>
   {feed.notice}
   <div className="tidePair">
    {ahead?['最高','最低'].map((type,i)=>{
     const point=extremes[i]
     return <div key={type}><span>明日{type}潮位預測</span><strong>{point?point.v.toFixed(2):'—'} <small>m</small></strong><span>{point?date(point.t):'暫缺'}</span></div>
    }):<><div><span>青洲塘實測{last&&!feed.current?' · 延遲':''}</span><strong>{last?last.v.toFixed(2):'—'} <small>m</small></strong><span>{last?date(last.t):'未有讀數'}</span></div>
    <div><span>下一次{next?.type??'高低潮'}預測</span><strong>{next?next.v.toFixed(2):'—'} <small>m</small></strong><span>{next?date(next.t):'暫缺'}</span></div></>}
   </div>
   <Timeline key={day} label="澳門潮位（米）" start={start} end={start+24*hour} now={ahead?start:now} unit="m"
    series={ahead?[forecast]:[{title:'實測',color:'var(--accent)',data:feed.actual.filter(p=>p.t<=now),gap:5*minute},forecast]}/>
   <p className="lifeNote">{ahead?'虛線為明日天文潮預測。':'實線為青洲塘觀測，虛線為天文潮預測。兩者取樣時間不同，沒有對應讀數時顯示「—」。'}潮位和街道水浸高度分開顯示。</p>
   <a className="lifeSource" href="#life?water">查看低窪地區水位 <ChevronRight size={15}/></a>
  </section>
  <aside className="lifeStack">
   <section className="panel"><div className="lifeHead"><h3><Clock3/>{day.slice(5).replace('-','/')} 高低潮</h3><small>預測</small></div>
    {highLow.map(p=><div className="turnRow" key={p.t}><span>{p.type==='高潮'?<ArrowUp/>:<ArrowDown/>}{p.type}</span><b>{clock(p.t)}</b><strong>{p.v.toFixed(2)} m</strong></div>)}
    <p className="lifeNote">{highLow.length?'高低潮時刻按氣象局預測序列整理，實際潮位會受天氣影響。':'這一天暫無完整的潮汐轉折資料。'}</p>
   </section>
   <section className="panel"><div className="lifeHead"><h3><Sun/>{day.slice(5).replace('-','/')} 日月時間</h3></div>
    <div className="sunTimes">{([[Sunrise,'日出',light?.rise],[Sunset,'日落',light?.set],[Moon,'月出',light?.moonrise],[Moon,'月落',light?.moonset]] as const).map(([Icon,text,t])=><div key={String(text)}><span><Icon size={18}/>{String(text)}</span><b>{String(t??'—')}</b></div>)}</div>
    <Source url="tidesun">氣象局潮汐及日出日落</Source>
   </section>
  </aside>
 </div>
}

function Water({now,refreshKey}:Props){
 const feed=useWater(refreshKey,now)
 const [area,choose]=useState(''),[cm,unit]=useState(true)
 const rows=feed.rows.filter(s=>!area||s.area===area).sort((a,b)=>(b.state==='有效'?b.level!:-1)-(a.state==='有效'?a.level!:-1))
 const {max,valid,top}=waterSummary(rows)
 const value=(n:number)=>cm?centimetres(n):n.toFixed(3).replace(/(\.\d\d)0$/,'$1')+' m'
 const delayed=rows.filter(s=>s.state==='延遲').length
 return <section className="panel waterPanel">
  <div className="lifeHead"><h3><Droplets/>低窪地區水位</h3>
   <div className="tabs">{['cm','m'].map((u,i)=><button key={u} aria-pressed={cm===!i} onClick={()=>unit(!i)}>{u}</button>)}</div>
  </div>
  <div className="areaChoices" role="group" aria-label="水位分區">{['',...Object.keys(areas)].map(k=><button aria-pressed={k===area} key={k} onClick={()=>choose(k)}>{areas[k]??'全部'}</button>)}</div>
  {feed.notice}
  {rows.length>0?<div className="waterSummary">
   <div><span>最高有效讀數</span><strong>{max==null?'暫缺':value(max)}</strong>
    <span>{max==null?'目前無有效站點':max===0?'有效站點均為零':top[0].name+(top.length>1?' 等 '+top.length+' 站':'')}</span></div>
   <div><span>有效測站</span><strong>{valid} / {rows.length}</strong><span>{delayed} 延遲 · {rows.length-valid-delayed} 缺測</span></div>
  </div>:feed.data?<p className="lifeDelayed">暫未取得這個區域的監測站資料。</p>:null}
  <p className="lifeNote">只統計最近 15 分鐘有讀數的站點，按水位由高至低排列。零讀數只代表該監測點，無法據此確認附近街道的通行情況。</p>
  <div className="waterList">
   {rows.map(s=><div key={s.code} className={s.state!=='有效'?'inactive':s.level!>0?'wet':''}>
    <div><b>{s.name}</b><small>{areas[s.area]||'其他'} · {s.state==='缺測'?'缺測':s.state==='延遲'?date(s.time)+' 延遲':clock(s.time)}</small></div>
    <strong>{s.state==='有效'?value(s.level!):'—'}</strong>
   </div>)}
  </div>
  <div className="lifeHead"><Source url="water-level">氣象局水位監測</Source><a className="lifeSource" href="#warnings">查閱警告 ›</a></div>
 </section>
}
function Air({now,refreshKey}:Props){
 const feed=useAir(refreshKey,now)
 const history=useFeed(bureau+'hoHistory.json',refreshKey,10*minute)
 const outlook=useFeed(bureau+'hos.json',refreshKey,15*minute)
 const [code,select]=useState('')
 const station=feed.stations.find(s=>s.code===code)??feed.stations.find(s=>s.index!=null)??feed.stations[0]
 const valid=feed.readings
 const issued=stamp(outlook.data?.hos?.updatedAt)
 const periods=airOutlook(outlook.data,local(now).slice(0,10))
 const historyRows=airTrend(history.data,station?.code??'',now)
 const latest=Math.floor(now/hour)*hour
 return <div className="lifeGrid">
  <div className="lifeStack">
   <section className="panel">
    <div className="lifeHead"><h3><Leaf/>空氣質素指數</h3><small>{Number.isFinite(feed.time)?date(feed.time)+' 更新':''}</small></div>
    {feed.notice}
    {feed.data&&!feed.current&&<p className="lifeDelayed">未能確認最近 90 分鐘的更新，以下為過往資料。</p>}
    <p className="lifeNote">{valid.length?(Math.max(...valid)===Math.min(...valid)?'AQI '+valid[0]:'各站 AQI 介乎 '+Math.min(...valid)+' 至 '+Math.max(...valid))+'。選擇測站查看污染物及過去 24 小時的指數。':feed.data?'暫無可用指數。':''}</p>
    <div className="airSites">{feed.stations.map(s=>{
     const level=grade(s.index)
     return <button key={s.code} aria-pressed={s.code===station?.code} onClick={()=>select(s.code)}>
      <span>{s.name.split('（')[0]}</span><small>{s.name.split('（')[1]?.replace('）','')}</small>
      <div><b>{s.index??'—'}</b><span className={'airGrade grade'+level}>{levels[level]??'缺測'}</span></div>
     </button>
    })}</div>
    <details className="aqScale"><summary>澳門 AQI 分級</summary><div>{levels.map((l,i)=><span key={l}><i className={'airGrade grade'+i}>{l}</i>{['0–50','51–100','101–200','201–300','301–400','401–500'][i]}</span>)}</div></details>
   </section>
   {station&&<section className="panel">
    <div className="lifeHead"><h3>{station.name.split('（')[0]} · 過去 24 小時</h3></div>
    {history.notice}
    <Timeline key={station.code} label="過去24小時澳門空氣質素指數" series={[{title:'AQI',data:historyRows,color:'var(--green)',gap:hour}]} unit="AQI" now={now} start={latest-24*hour} end={latest}/>
   </section>}
  </div>
  <aside className="lifeStack">
   {station&&<section className="panel"><h3>{station.name.split('（')[0]} · 污染物</h3>
    <p className="lifeNote">{Number.isFinite(feed.time)?date(feed.time):'時間暫缺'} {feed.current?'更新':'過往資料'}</p>
    <div className="airValues">{substances.map(([key,name],i)=><div key={key}><span>{name}</span><strong>{fmt(station.values[i])} <small>{key==='co'?'mg':'μg'}/m³</small></strong></div>)}</div>
    <Source url="air-quality">氣象局空氣質量說明</Source>
   </section>}
   <section className="panel">
    <div className="lifeHead"><h3><CloudSun/>分時段預報</h3>{Number.isFinite(issued)&&<small>{date(issued)} 發布</small>}</div>
    {outlook.notice}
    {periods.map(p=><div className="airPeriod" key={p.day+p.part}>
     <h4>{p.day.slice(5).replace('-','/')}　{p.part}</h4>
     {p.rows.map(s=><div key={s.name}><span>{s.name}</span><b>{s.range}</b><small>{s.level}</small></div>)}
    </div>)}
    {outlook.data&&!periods.length&&<p className="lifeNote">未有適用的預報。</p>}
    <Source url="air-quality-index">氣象局預報與活動建議</Source>
   </section>
  </aside>
 </div>
}
