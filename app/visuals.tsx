import {thermal} from '../lib/insights'
import {ChevronRight} from 'lucide-react'
import type {Station} from '../lib/weather'
export function fmt(v:number|null,digits=1){return v==null?'—':v.toFixed(digits)}
export function WeatherIcon({code='',desc='',large=false}:{code?:string,desc?:string,large?:boolean}){
 const storm=desc.includes('雷')||['29','14','15'].includes(code),rain=storm||desc.includes('雨')||['11','12','13'].includes(code)
 const clear=['01','a1'].includes(code)&&!rain,night=code.startsWith('a')
 const light=clear||['02','a2'].includes(code)||desc.includes('陽光')
 const sky='#eea72a',cloud=large?'#fff':'#a2b9cc'
 const path='M23 66C1 66 0 34 21 33C27 7 67 5 72 36C96 33 98 66 78 66Z'
 return <svg className={large?'weatherIcon large':'weatherIcon'} viewBox="0 0 96 92" aria-hidden="true">

 {light?<g transform={clear?'translate(48,46) scale(1.25)':'translate(62,32) scale(.93)'}>
 {night?<path d="M5-26A27 27 0 1 0 26 9A26 26 0 0 1 5-26" fill="#ffca4c"/>:<><circle r="23" fill={sky}/>{Array.from({length:8},(_,i)=><path key={i} d="M0 -29v-5" stroke="#ffb528" strokeWidth="5" strokeLinecap="round" transform={'rotate('+i*45+')'}/>)}</>}
 </g>:<path d={path} transform="translate(28 2) scale(.75)" fill={large?'#acccf1':'#93afcf'}/>}
 {!clear&&<path d={path} fill={cloud} transform={rain?'translate(-2 -2)':light?'translate(-1 16) scale(.91)':'translate(0 10)'}/>}
 {rain&&<g stroke={large?'#b4edff':'#288af2'} strokeWidth={large?5:7} strokeLinecap="round"><path d="M26 72l-5 10m48-10-5 10"/>{!storm&&<path d="M47 75l-5 12"/>}</g>}
 {storm&&<path d="M44 51h16L49 68h10L36 92l6-18H32Z" fill="#ffb311"/>}
 </svg>
}
export function Metrics({s}:{s:Station}){
 const items=[
 ['rh','相對濕度',fmt(s.rh,0),'%',(s.dew==null?'估算露點 ':'露點 ')+fmt(thermal(s).dew)+' °C'],
 ['wind','風速',fmt(s.wind),'km/h',[s.dir,s.gust!=null?'陣風 '+fmt(s.gust)+' km/h':''].filter(Boolean).join('　')],
 ['rain','每小時雨量',fmt(s.rain),'mm',s.total==null?'':'今日累積 '+fmt(s.total)+' mm'],
 ['pressure','海平面氣壓',fmt(s.pressure),'hPa',s.localP==null?'':'本站氣壓 '+fmt(s.localP)+' hPa']
 ] as const
 return <div className="metrics">{items.map(([key,title,n,u,extra])=><a className="metric" key={key} href={'#stations?station='+s.code+'&layer='+key} title={'在分區地圖查看'+s.name+title}>
 <div className="mTitle">{title}<ChevronRight size={15}/></div><div className="mVal">{n}<span>{u}</span></div>{extra&&<div className="extra">{extra}</div>}
 <span className="srText">查看{s.name}分區地圖及歷史記錄</span></a>)}</div>
}
