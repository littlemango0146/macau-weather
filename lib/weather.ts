export const feeds={
 all:'https://new-api.smg.gov.mo/weather_v2?selection=allweather&lang=c',
 hours:'https://new-api.smg.gov.mo/weather_v2?selection=48detail'
}
export function local(t:number) {return new Date(t+28800000).toISOString().slice(0,16).replace('T',' ')}
export const epoch=(date:string)=>Date.parse(date.slice(0,16).replace(' ','T')+':00+08:00')
const num=(n:unknown)=> n!=null && String(n).trim()!=='' && Number.isFinite(Number(n)) && +String(n)>-90 ? Number(n):null
const value=(a:any)=>num(a?.dValue?.[0]??a?.Value?.[0])
const str=(a:any)=>typeof a?.[0]==='string'?a[0].trim():''
export const regions=['澳門半島','氹仔','路環','橫琴','橋樑']
const region=(c:string)=>regions[['DP FM EM PE MM','TG JA TV','KV DC KH','UM'].findIndex(g=>g.split(' ').includes(c))]||'橋樑'
function station(item:any){
 const x=item.station[0],code=str([x.$.code]),by=(key:string)=>value(x[key]?.[0])
 const rain=(type:string)=>value(x.Rainfall?.find((r:any)=>str(r.Type)===type))
 return {code,name:str(x.stationname),region:region(code),time:str(x.RecordTime),temp:by('Temperature'),hi:by('Temperature_daily_max'),lo:by('Temperature_daily_min'),rh:by('Humidity'),dew:by('DewPoint'),wind:by('WindSpeed'),gust:by('WindGust'),dir:str(x.WindDirection?.[0]?.WindDescription),angle:num(x.WindDirection?.[0]?.Degree?.[0]),pressure:by('MeanSeaLevelPressure'),localP:by('StationPressure'),feel:str(x.FeelsLike?.[0]?.FeelsLikeDescription),rain:rain('4'),total:rain('5')}
}
function day(d:any){
 const val=(k:string,t:string)=>value(d[k]?.find((r:any)=>str(r.Type)===t))
 return {date:str(d.ValidFor),weekday:str(d.c_DayOfWeek),hi:val('Temperature','1'),lo:val('Temperature','2'),rhmax:val('Humidity','1'),rhmin:val('Humidity','2'),desc:str(d.WeatherDescription),icon:str(d.WeatherStatus)}
}
export const warningTypes=[['typhoon','熱帶氣旋','TropicalCyclone'],['rainstorm','暴雨','Rainstorm'],['thunderstorm','雷暴','Thunderstorm'],['monsoon','強烈季候風','Monsoon'],['stormsurge','風暴潮','Stormsurge']]
// A cancellation can have a non-zero Status. The action takes precedence.
export function warningState(action:string,status:string,inforce:string,code:string){
 const cancelled=action==='CANCEL'
 const positive=/^[1-9]/.test(inforce)
 const active=!cancelled && action!=='NIL' && code!=='NIL' &&
   (status==='1'||positive) && status!=='0'
 const inactive=status==='0'&&!positive
 return {active,cancelled,known:cancelled||inactive||active}
}
// Signal colours and numbers must come from the same bulletin as the warning.
export function officialIcon(input:string){
 if(!input)return ''
 try{
  const url=new URL(input,'https://www.dsmg.gov.mo/')
  if(url.username||url.password||url.port||!['https:','http:'].includes(url.protocol)||
   !/(^|\.)d?smg\.gov\.mo$/.test(url.hostname)||!/[.](gif|png|svg|webp|jpe?g)$/i.test(url.pathname))return ''
  url.protocol='https:'
  return url.href
 }catch{return ''}
}
export function parseAll(j:any){
 const root=(k:string):any=>{try{const v=j['c_'+k];return Object.values(typeof v==='string'?JSON.parse(v):v)[0]}catch{return null}}
 const get=(k:string)=>root(k)?.Custom?.[0]
 const stations:Station[]=(get('actualweather')?.WeatherReport||[]).map(station)
 const brief=get('actual_brief'),week=get('7daysforecast'),desc=get('forecast')
 if(!stations.some(s=>s.temp!==null&&Number.isFinite(epoch(s.time))))throw Error('Missing observations')
 const days:Day[]=(week?.WeatherForecast||[]).map(day)
 const alerts=warningTypes.map(([k,label,tag])=>{
   const a=get(k)?.[tag]?.[0],status=str(a?.Status),inforce=str(a?.Inforce)
   const state=warningState(str(a?.Action).toUpperCase(),status,inforce,str(a?.Warncode).toUpperCase())
   const icon=state.active?officialIcon(str(a?.Icon?.[0]?.IconURL)):''
   return {label,...state,icon,desc:str(a?.Description)||str(a?.Major),issued:str(a?.IssuedAt)}
 })
 const u=get('actualUVI')?.ActualUVBReport?.[0]
 const uv={time:str(u?.RecordTime).replaceAll('/','-'),index:value(u?.['UV-Index']?.[0])}
 return {stations,days,alerts,uv,overview:str(desc?.TodaySituation),description:str(desc?.WeatherForecast?.[0]?.WeatherDescription),descDate:str(desc?.WeatherForecast?.[0]?.ValidFor),weather:str(brief?.Icon?.[0]?.IconDescription),icon:str(brief?.WeatherStatus),briefTime:str(brief?.ValidFor),issued:str(root('7daysforecast')?.System?.[0]?.SysPubdate),time:str(root('actualweather')?.System?.[0]?.SysPubdate)||stations[0].time}
}
function hour(x:any){return {time:str(x.ValidFor)+' '+str(x.f_time).slice(0,5),temp:value(x.Temperature?.[0]),rh:value(x.Humidity?.[0]),wind:value(x.Windspd?.[0]),icon:str(x.Weatherstatus?.[0]?.Value)}}
export function parseHours(j:any){
 const a=j.SevenDaysForecast
 const hours:Hour[]=a.Custom[0].WeatherForecast.map(hour).filter((h:Hour)=>Number.isFinite(epoch(h.time)))
 if(!hours.length)throw Error('Missing forecast')
 return {hours,issued:str(a.System[0].SysPubdate).slice(0,16)}
}
export type Station=ReturnType<typeof station>
export type Day=ReturnType<typeof day>
export type Hour=ReturnType<typeof hour>
export type Report=ReturnType<typeof parseAll>
export type Hourly=ReturnType<typeof parseHours>

// Secondary source for the bureau's new website. The separate station file also contains the bridge stations.
export function fromDSMG(j:any,obs:any):Report{
 const rt=obs.realTimeWeather,brief=j.hourlyWeather,w=j.sevenDaysForcast
 const readings:Station[]=rt.stations.map((x:any)=>bureauStation(x,rt.updatedAt))
 if(!readings.some(x=>x.temp!=null))throw Error('Missing readings')
 return {stations:readings,uv:{time:'',index:null},time:rt.updatedAt,briefTime:brief?.updatedAt||'',icon:brief?.weatherIconSlug?.replace(/^c/,'')||'',weather:brief?.weatherIconDescription||'',issued:w?.updatedAt||'',overview:'',description:j.forecast?.descriptionToday||'',descDate:j.forecast?.updatedAt?.slice(0,10)||'',
 days:parseWeek(j).days,
 alerts:warningTypes.map(([,label])=>({label,active:false,cancelled:false,known:false,icon:'',desc:'',issued:''}))}
}
export function hoursDSMG(raw:any):Hourly{
 const data=raw.fortyEightForecast
 return {issued:data.updatedAt,hours:data.hours.map((h:any)=>({time:h.day.slice(0,16),temp:num(h.temperature),wind:num(h.windspd),rh:num(h.humidity),icon:h.weatherStatus||''}))}
}

// Station readings can be published before the full bulletin. Never re-date
// warnings, or carry old sensor readings into a newer station observation.
export type TimedReport = Report & {bulletinTime?:string}
export const bulletinTime=(r:TimedReport)=>r.bulletinTime??r.time
export function combineReports(a:TimedReport,b:TimedReport,stationsOnly=false):TimedReport{
 const rich=(r:Report)=>r.stations.some(s=>s.dew!=null||s.localP!=null)
 const preferB=b.time>a.time||(b.time===a.time&&(rich(a)===rich(b)?b.stations.length>=a.stations.length:rich(b)))
 const obs=preferB?b:a
 const bulletin=!stationsOnly&&bulletinTime(b)>=bulletinTime(a)?b:a
 return {...bulletin,time:obs.time,stations:obs.stations,bulletinTime:bulletinTime(bulletin)}
}

function bureauStation(x:any,time:string):Station{
 const dirIndex=['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'].indexOf(x.windDirectionValue)
 return {code:x.slug,name:x.name,region:region(x.slug),time,temp:num(x.temperatureDetailValue??x.temperature),hi:num(x.temperatureDailyMax),lo:num(x.temperatureDailyMin),rh:num(x.humidity),dew:null,wind:num(x.windSpeed),gust:num(x.windGust),dir:x.windDirection||'',angle:dirIndex<0?null:dirIndex*22.5,pressure:num(x.meanSeaLevelPressure),localP:null,feel:x.tempDesc??'',rain:num(x.rainfallHour),total:num(x.rainfallDay)}
}

export const cooperationCodes=['G1280','G1226','G1232','G3905','G1217','G1224','G1292']
export function cooperationWeather(raw:any){
 const feed=raw?.hengqinActualWeather
 const time=feed?.updatedAt
 if(typeof time!=='string'||!Number.isFinite(epoch(time))||!Array.isArray(feed.stations))return null
 const stations=cooperationCodes.flatMap(code=>{
  const row=feed.stations.find((x:any)=>x?.slug===code)
  if(!row?.name||typeof row.name!=='string')return []
  const s=bureauStation(row,time)
  return [{...s,region:'合作區',rain:s.rain!=null&&s.rain>=0?s.rain:null,total:s.total!=null&&s.total>=0?s.total:null}]
 })
 return stations.length?{time,stations}:null
}
export function unmonitored(s:Station,field:string){
 return s.region==='合作區'&&((field==='rain'&&s.rain==null)||(field==='total'&&s.total==null))
}

export type Weekly=Pick<Report,'issued'|'days'>
export function parseWeek(raw:any):Weekly{
 const w=raw?.sevenDaysForcast??raw?.sevenDaysForecast
 return {issued:typeof w?.updatedAt==='string'?w.updatedAt.slice(0,16).replace('T',' '):'',
 days:(Array.isArray(w?.days)?w.days:[]).filter((d:any)=>typeof d?.day==="string").map((d:any)=>({date:d.day.slice(0,10),weekday:'日一二三四五六'[new Date(d.day.slice(0,10)+'T00:00:00Z').getUTCDay()],hi:num(d.temperatureDailyMax),lo:num(d.temperatureDailyMin),rhmax:num(d.humidityDailyMax),rhmin:num(d.humidityDailyMin),desc:d.weatherDescription||'',icon:d.weatherIconSlug?.replace(/^ww-c/,'')||''}))}
}

// Keep one coherent issue. An expired seven-row response is not a forecast.
export function bestWeek(today:string,...sources:(Weekly|null|undefined)[]):Weekly{
 const start=Date.parse(today+'T00:00:00Z')
 const valid=new Set(Array.from({length:8},(_,i)=>new Date(start+i*86400000).toISOString().slice(0,10)))
 let best:Weekly={days:[],issued:''}
 for(const source of sources){
  if(!source)continue
  const unique=new Map<string,Day>()
  for(const d of source.days)if(valid.has(d.date)&&(d.hi!=null||d.lo!=null||d.desc))unique.set(d.date,d)
  const days=[...unique.values()].sort((a,b)=>a.date.localeCompare(b.date)).slice(0,7)
  if(days.length&&(source.issued>best.issued||!best.days.length||source.issued===best.issued&&days.length>best.days.length))best={days,issued:source.issued}
 }
 return best
}

// The homepage summary has a shorter station list and its own warning timestamp.
export function mainReport(data:any):TimedReport{
 const r=fromDSMG(data,data)
 const stamp=typeof data.updateTime==='string'?data.updateTime.slice(0,16):''
 const time=epoch(stamp)
 const list=data.activeWarning
 if(!Array.isArray(list)||!Number.isFinite(time)||time>Date.now()+60000||
    Date.now()-time>=35*60000||Date.now()-epoch(r.time)>=35*60000)return {...r,bulletinTime:''}
 const matches=list.map(item=>{
  const title=typeof item?.title==='string'?item.title:''
  return warningTypes.find(([,label])=>title.includes(label)||(label==='熱帶氣旋'&&/風球|颱風信號/.test(title)))?.[1]
 })
 const complete=matches.every(Boolean)
 const alerts=r.alerts.map(a=>{
  const item=list[matches.indexOf(a.label)]
  if(!item)return {...a,known:complete}
  return {...a,active:true,known:true,icon:officialIcon(item.iconUrl),desc:item.title}
 })
 return {...r,alerts,bulletinTime:stamp}
}
