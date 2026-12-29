import {thermal} from '../lib/insights'
import {useId} from 'react'
import {Droplet,Wind,CloudRain,Gauge,ChevronRight} from 'lucide-react'
import {unmonitored,type Station} from '../lib/weather'
export function fmt(v:number|null,digits=1){return v==null?'—':v.toFixed(digits)}
export function WeatherIcon({code='',desc='',large=false}:{code?:string,desc?:string,large?:boolean}){
 const id=useId().replace(/:/g,'')
 const storm=desc.includes('雷')||['29','14','15'].includes(code),rain=storm||desc.includes('雨')||['11','12','13'].includes(code)
 const clear=['01','a1'].includes(code)&&!rain,night=code.startsWith('a')
 const light=clear||['02','a2'].includes(code)||desc.includes('陽光')
 const sky='url(#'+id+'sky)',cloud='url(#'+id+'cloud)'
 const path='M23 66C1 66 0 34 21 33C27 7 67 5 72 36C96 33 98 66 78 66Z'
 return <svg className={large?'weatherIcon large':'weatherIcon'} viewBox="0 0 96 92" aria-hidden="true">
 <defs>
 <linearGradient id={id+'sky'} x2=".3" y2="1"><stop stopColor="#ffde55"/><stop offset="1" stopColor="#ff9d17"/></linearGradient>
 <linearGradient id={id+'cloud'} x2=".12" y2="1"><stop stopColor={large?'#fff':'#ebf5ff'}/><stop offset=".52" stopColor={large?'#f7fcff':'#c3d8ef'}/><stop offset="1" stopColor={large?'#bfddfa':'#91add2'}/></linearGradient>
 </defs>
 {light?<g transform={clear?'translate(48,46) scale(1.25)':'translate(62,32) scale(.93)'}>
 {night?<path d="M5-26A27 27 0 1 0 26 9A26 26 0 0 1 5-26" fill="#ffca4c"/>:<><circle r="23" fill={sky}/>{Array.from({length:8},(_,i)=><path key={i} d="M0 -29v-5" stroke="#ffb528" strokeWidth="5" strokeLinecap="round" transform={'rotate('+i*45+')'}/>)}</>}
 </g>:<path d={path} transform="translate(28 2) scale(.75)" fill={large?'#acccf1':'#93afcf'}/>}
 {!clear&&<path d={path} fill={cloud} transform={rain?'translate(-2 -2)':light?'translate(-1 16) scale(.91)':'translate(0 10)'}/>}
 {rain&&<g stroke={large?'#b4edff':'#288af2'} strokeWidth={large?5:7} strokeLinecap="round"><path d="M26 72l-5 10m48-10-5 10"/>{!storm&&<path d="M47 75l-5 12"/>}</g>}
 {storm&&<path d="M44 51h16L49 68h10L36 92l6-18H32Z" fill="#ffb311"/>}
 </svg>
}
function Dial({angle,pressure=false}:{angle:number|null,pressure?:boolean}){
 const rotate=pressure?Math.min(135,Math.max(-135,((angle??1010)-1010)*3)):angle??0
 return <svg viewBox="0 0 88 88" aria-hidden="true" className="dial">
 <circle cx="44" cy="44" r="41" fill="currentColor" opacity=".06"/>
 {Array.from({length:48},(_,i)=>pressure&&i>18&&i<30?null:<path key={i} d={i%4?'M44 7v3':'M44 6v6'} transform={'rotate('+i*7.5+' 44 44)'} stroke="currentColor" strokeWidth={i%4?1.1:2.1} opacity={i%4?.4:.85} strokeLinecap="round"/>)}
 {!pressure&&['N','E','S','W'].map((l,i)=><text key={l} x={[44,69,44,19][i]} y={[22,47,72,47][i]} fontSize="10" fontWeight="bold" textAnchor="middle" fill="currentColor">{l}</text>)}
 {angle!=null&&<g transform={'rotate('+rotate+' 44 44)'}><path d={pressure?'M44 14L49 45L39 45Z':'M44 24L50 44H38Z'} fill="currentColor"/>{!pressure&&<path d="M44 64L50 44H38Z" fill="currentColor" opacity=".3"/>}<circle cx="44" cy="44" r={pressure?5:2.5} fill="white" stroke="currentColor" strokeWidth={pressure?3:1}/></g>}
 {pressure&&<path d="M36 67h16" stroke="currentColor" strokeWidth="3" strokeLinecap="round"/>}
 </svg>
}
function Water({rh}:{rh:number|null}){
 const id=useId().replace(/:/g,'')
 return <svg viewBox="0 0 88 88" aria-hidden="true" className="dial">
 <circle cx="44" cy="44" r="37" fill="currentColor" opacity=".09"/>
 <clipPath id={id}><circle cx="44" cy="44" r="31"/></clipPath>
 <g clipPath={'url(#'+id+')'} fill="currentColor"><g transform={'translate(0 '+(75-(rh??0)*.62)+')'}><path d="M0 0 Q23 -11 44 0T88 0V80H0Z" opacity=".24"/><path d="M0 1 Q23 13 44 1T88 1V80H0Z" opacity=".45"/></g></g>
 <circle cx="44" cy="44" r="36" stroke="currentColor" opacity=".15" strokeWidth="4" fill="none"/>
 <circle cx="44" cy="44" r="36" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeDasharray={((rh??0)*2.262)+' 227'} transform="rotate(-90 44 44)" fill="none"/>
 <path d="M44 28Q24 57 44 58Q64 57 44 28" fill={rh&&rh>60?'#fff':'currentColor'}/>
 </svg>
}
function Rain(){return <svg viewBox="0 0 88 88" className="dial" aria-hidden="true">
 <g fill="currentColor"><ellipse cx="44" cy="66" rx="40" ry="12" opacity=".09"/><ellipse cx="44" cy="65" rx="28" ry="8" opacity=".17"/><ellipse cx="44" cy="64" rx="16" ry="4" opacity=".28"/>
 <path d="M44 17C40 25 27 38 27 47C27 68 61 68 61 47C61 38 48 25 44 17" opacity=".75"/><path d="M19 11Q5 33 19 33Q33 33 19 11M70 25Q58 44 70 44Q82 44 70 25" opacity=".42"/></g>
 <path d="M33 46q0 7 7 9" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round"/>
 </svg>}
export function Metrics({s}:{s:Station}){
 const keys=['rh','wind','rain','pressure']
 const noRain=unmonitored(s,'rain')
 const items=[
 [Droplet,'相對濕度',fmt(s.rh,0),'%',(s.dew==null?'估算露點 ':'露點 ')+fmt(thermal(s).dew)+' °C',<Water key="a" rh={s.rh}/>],
 [Wind,'風速',fmt(s.wind),'km/h',(s.dir||'—')+' · 陣風 '+fmt(s.gust),<Dial key="b" angle={s.angle}/>],
 [CloudRain,'每小時雨量',noRain?'/':fmt(s.rain),noRain?'':'mm',unmonitored(s,'total')?'沒有監測雨量':'今日累積 '+fmt(s.total)+' mm',<Rain key="c"/>],
 [Gauge,'海平面氣壓',fmt(s.pressure),'hPa',s.localP==null?'本站氣壓 —':'本站 '+fmt(s.localP)+' hPa',<Dial key="d" pressure angle={s.pressure}/>]
 ] as const
 return <div className="metrics">{items.map(([Icon,title,n,u,extra,graphic],i)=><a className="panel metric" key={title} href={'#stations?station='+s.code+'&layer='+keys[i]} title={'在分區地圖查看'+s.name+title}>
 <div className="mTitle"><Icon size={20} strokeWidth={2.2}/>{title}<ChevronRight size={15}/></div><div className="mVal">{n}<span>{u}</span></div><div className="extra">{extra}</div>{graphic}
 <span className="srText">查看{s.name}分區地圖及歷史記錄</span></a>)}</div>
}
