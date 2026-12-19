import {useState} from 'react'
import {Bell,ChevronRight,Clock3,CloudLightning,CloudRain,History,ShieldCheck,TriangleAlert,Wind,Waves,Tornado,CircleHelp} from 'lucide-react'
import {bulletinTime,type TimedReport} from '../lib/weather'
import './warnings.css'

type Signal=TimedReport['alerts'][number]
const symbols:Record<string,typeof Wind>={'強烈季候風':Wind,'雷暴':CloudLightning,'熱帶氣旋':Tornado,'暴雨':CloudRain,'風暴潮':Waves}
// Only single-level warnings can safely use a fixed fallback.
const fallback:Record<string,string>={
 '強烈季候風':'https://cdn.dsmg.gov.mo/uploads/media/warning/monsoon.png',
 '雷暴':'https://cdn.dsmg.gov.mo/uploads/media/page/thunderstorm.jpg'
}
function SignalIcon({item}:{item:Signal}){
 const [failed,set]=useState<string[]>([])
 const url=[item.icon,fallback[item.label]].find(u=>u&&!failed.includes(u))
 return <span className="signalIcon">{url?<img src={url} alt={item.label+'信號圖示'} referrerPolicy="no-referrer" onError={()=>set(old=>[...old,url])}/>:<TriangleAlert aria-label="圖示暫缺"/>}</span>
}
function title(item:Signal){
 return item.label+(['熱帶氣旋','強烈季候風'].includes(item.label)?'信號':'警告')
}
export function SignalNotice({items}:{items:Signal[]}){
 return <a className="signalBanner" href="#warnings">
  <div>{items.map(item=><span className="signalTag" key={item.label}><SignalIcon item={item}/>{title(item)}</span>)}</div>
  <b>生效中<ChevronRight size={17}/></b>
 </a>
}
export function Alerts({report,ok}:{report:TimedReport,ok:boolean}){
 const active=report.alerts.filter(a=>ok&&a.active&&a.known)
 const rest=report.alerts.filter(a=>!active.includes(a))
 return <section className="signals">
  <div className="signalHead"><h2><Bell/>天氣警告</h2>{ok&&<span>綜合報告　{bulletinTime(report).slice(0,16)}</span>}</div>
  {active.map(item=><article key={item.label} className="signalLive panel">
   <div className="signalMain"><SignalIcon item={item}/>
    <div><h3>{title(item)}</h3>{item.issued&&<small><Clock3 size={14}/>公告於 {item.issued.slice(0,16)}</small>}</div>
    <b>生效中</b>
   </div>
   {item.desc&&<p>{item.desc}</p>}
  </article>)}
  {!!rest.length&&<section className="panel signalOthers">
   {rest.map(item=>{
    const Icon=symbols[item.label]??Bell
    const known=ok&&item.known
    return <div key={item.label}>
     <div className="signalRow"><Icon/><strong>{item.label}</strong>
      {!known?<span><CircleHelp/>未能確認</span>:item.cancelled?<span><History/>已取消</span>:<span><ShieldCheck className="safeIcon"/>未生效</span>}
     </div>
     {known&&item.cancelled&&<>{item.desc&&<p>{item.desc}</p>}{item.issued&&<small>公告時間　{item.issued}</small>}</>}
    </div>
   })}
  </section>}
  <p className="signalFoot">本頁顯示五類警告。信號圖示及公告取自<a href="https://www.dsmg.gov.mo/zh-hant" target="_blank" rel="noreferrer">澳門地球物理氣象局</a>，最新警告及防災資訊以官方公布為準。</p>
 </section>
}
