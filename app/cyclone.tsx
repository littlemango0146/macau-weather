import {useState} from 'react'
import {Orbit} from 'lucide-react'
import {Base,date,useFeed} from './pro-common'
import {parseTC,macau,distance,coord,type Coord} from '../lib/pro'
import {local} from '../lib/weather'
const root='https://www.jma.go.jp/bosai/typhoon/data/'
const types:Record<string,string>={TD:'熱帶低氣壓',TS:'熱帶風暴',STS:'強烈熱帶風暴',TY:'颱風',LOW:'低壓系統'}
function track(s:any):Coord[]{
 return Object.keys(s??{}).filter(k=>/^track\d+$/.test(k)).flatMap(k=>Object.values(s[k]).flat().filter(coord))
}
const lon=(x:number)=>x<0?x+360:x
function liveList(data:any):any[]{
 return Array.isArray(data)?data.filter(t=>t?.category!=='LOW'&&/^TC\d+$/.test(t?.tropicalCyclone)):[]
}
export function CycloneLink({signal,refreshKey}:{signal:boolean,refreshKey:number}){
 const live=useFeed(signal?'':root+'targetTc.json',refreshKey,300000)
 const count=!live.notice?liveList(live.data).length:0
 if(!signal&&!count)return null
 return <a href="#cyclone"><Orbit size={18}/>{signal?'熱帶氣旋路徑':'西北太平洋及南海 · '+count+' 個氣旋'} ›</a>
}
export function Cyclone({refreshKey,signal}:{refreshKey:number,signal:string}){
 const live=useFeed(root+'targetTc.json',refreshKey,300000)
 const past=useFeed(root+'pastTracks.json',refreshKey,3600000)
 const storms=liveList(live.data)
 const archive:any[]=Array.isArray(past.data)?past.data.filter((t:any)=>track(t).length&&!storms.some(a=>a.tropicalCyclone===t.tropicalCyclone)).reverse():[]
 const [pick,choose]=useState(''),[idx,focus]=useState(0)
 const list=[...storms,...archive]
 const storm=list.find(t=>t.tropicalCyclone===pick)??list[0]
 const current=!!storm&&storms.includes(storm)
 const detail=useFeed(current?root+storm.tropicalCyclone+'/specifications.json':'',refreshKey,300000)
 const history=track(past.data?.find?.((s:any)=>s.tropicalCyclone===storm?.tropicalCyclone))
 let spec:ReturnType<typeof parseTC>|undefined
 if(current&&detail.data){try{spec=parseTC(detail.data)}catch{}}
 const fc=spec?.points??[]
 const xy=fc.map(t=>t.xy)
 const all=[macau,...history,...xy]
 const xs=all.map(p=>lon(p[1])),ys=all.map(p=>p[0])
 const width=Math.max(22,Math.max(...xs)-Math.min(...xs)+8,(Math.max(...ys)-Math.min(...ys)+7)*4/3)
 const west=(Math.min(...xs)+Math.max(...xs)-width)/2,north=(Math.min(...ys)+Math.max(...ys)+width*.75)/2,k=900/width
 const pos=([a,b]:Coord)=>[(lon(b)-west)*k,(north-a)*k]
 const line=(p:Coord[])=>p.map(c=>pos(c).join(',')).join(' ')
 const point=fc[idx]??fc[0]
 const nearest=history.length?Math.min(...history.map(distance)):null
 return <section className="pro">
 <div className="sectionHead"><h2><Orbit/>熱帶氣旋</h2><a href="#warnings">澳門風球 · {signal} ›</a></div>
 {live.notice}
 {Array.isArray(live.data)&&<p className="proNote">日本氣象廳西北太平洋及南海清單 · {storms.length?'正在追蹤 '+storms.length+' 個系統':'清單內暫無活躍熱帶氣旋'} · {date(local(live.stamp!))} 查詢</p>}
 {live.data&&!Array.isArray(live.data)&&<p>未能確認氣旋清單，請查閱官方網站。</p>}
 {past.notice}
 {storm&&<div className="proGrid"><section className="panel">
 <div className="proTop"><b>{current?'現況及預測':'歷史回顧 · 非現況'}</b><select aria-label="選擇熱帶氣旋" value={storm.tropicalCyclone} onChange={e=>{choose(e.target.value);focus(0)}}>{list.map(s=><option key={s.tropicalCyclone} value={s.tropicalCyclone}>{storms.includes(s)?'追蹤中':'歷史'} · {s.typhoonNumber||s.tropicalCyclone} {types[s.category]}</option>)}</select></div>
 <svg className="proMap" viewBox="0 0 900 675" role="img" aria-label="氣旋路徑與澳門位置">
 <Base {...{west,north,width}}/>
 <polyline fill="none" stroke="#52e4ed" strokeWidth="5" points={line(history)}/>
 {history.map((p,i)=><circle key={i} cx={pos(p)[0]} cy={pos(p)[1]} r="4" fill="white"/>)}
 <polyline fill="none" stroke="#ffb663" strokeWidth="5" strokeDasharray="11 8" points={line(xy)}/>
 {fc.map((t,i)=><g key={i} transform={'translate('+pos(t.xy)+')'}>{t.radius>0&&<ellipse rx={k*t.radius/111/Math.cos(t.xy[0]*Math.PI/180)} ry={k*t.radius/111} stroke="#ffc46b" strokeWidth="2" fill="#ffbf5133"/>}<circle r={point===t?12:7} fill={t.current?'#ff5362':'#ffa638'} stroke="white" strokeWidth="3"/></g>)}
 </svg><p className="proNote">青線為歷史路徑。{current&&'紅點為分析位置，橙色虛線及圓圈為預測中心及其可能範圍，並非風力影響範圍。'}</p>
 </section><aside className="panel">
 <h2>{storm.typhoonNumber||storm.tropicalCyclone} {spec?.name} {current?types[storm.category]:'歷史路徑'}</h2>
 {current?<>
 {detail.notice}
 {detail.data&&!spec&&<p>未能解析最新位置，請查閱日本氣象廳。</p>}
 {point&&<>
 {Date.now()-fc[0].time>6*3600000&&<p className="notice">分析已超過六小時，請核對官方最新資料。</p>}
 <p>{point.current?'分析':'預測'} · {date(local(point.time))} · {types[point.kind]??point.kind}</p>
 <strong className="proNumber">距澳門 {distance(point.xy)} km</strong>
 <p>中心氣壓 {point.pressure??'—'} hPa<br/>最大持續風速 {point.speed?Math.round(point.speed):'—'} km/h</p>
 <div className="proList">{fc.map((t,i)=><button key={i} aria-pressed={t===point} onClick={()=>focus(i)}>{date(local(t.time))} {t.current?'分析':'預測'}<b>{distance(t.xy)} km</b></button>)}</div>
 </>}</>:<><p>已記錄的路徑點中，最近澳門約</p><strong className="proNumber">{nearest} km</strong><p>按 {history.length} 個中心位置估算。兩個記錄點之間可能更接近澳門。</p></>}
 <p className="proNote">時間以澳門為準。氣旋分類及路徑取自日本氣象廳，距離按澳門市中心估算。澳門信號以地球物理氣象局為準。</p>
 </aside></div>}
 <p className="proNote">路徑核對　<a href="https://www.jma.go.jp/bosai/map.html#5/20/130/&elem=root&typhoon=all&contents=typhoon">日本氣象廳</a>　<a href="https://www.hko.gov.hk/tc/wxinfo/currwx/tc_pos.htm">香港天文台</a>　<a href="https://www.dsmg.gov.mo/">澳門氣象局</a> · 底圖 Natural Earth</p>
 </section>
}
