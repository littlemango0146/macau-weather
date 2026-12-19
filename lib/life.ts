// The public bureau feeds use Macao civil time, even for ISO-shaped strings
// without a zone. Do not let the viewer's browser choose its own UTC offset.
export const minute=60000
export const hour=60*minute
export function stamp(value:unknown):number{
 if(typeof value!=='string')return NaN
 const match=/^(\d{4}-\d\d-\d\d)[ T]([01]\d|2[0-3]):([0-5]\d)(?::[0-5]\d)?$/.exec(value.trim().replaceAll('/','-'))
 if(!match||Number(match[1].slice(0,4))<2000)return NaN
 const ms=Date.parse(match[1]+'T'+match[2]+':'+match[3]+':00+08:00')
 return Number.isFinite(ms)&&new Date(ms+8*hour).toISOString().startsWith(match[1])?ms:NaN
}
export function fresh(t:number,now:number,age:number){return Number.isFinite(t)&&t<=now&&now-t<=age}
function read(x:unknown,min=0,max=Infinity){
 if(typeof x!=='number'&&(typeof x!=='string'||!/^[-+]?\d+(\.\d+)?$/.test(x.trim())))return null
 const n=Number(x)
 return Number.isFinite(n)&&n>=min&&n<=max?n:null
}
const label=(value:unknown)=>typeof value==='string'?value.trim():''
const list=(value:unknown):any[]=>Array.isArray(value)?value.filter(v=>v&&typeof v==='object'):[]
export const areas:Record<string,string>={'1':'內港區','2':'半島低窪區','3':'路氹低窪區'}
export function waterStations(raw:any,now:number){
 return list(raw?.ftgms?.stations).map(s=>{
  const time=stamp(s.recordDateTime)
  const level=s.waterLevelUnit==='m'?read(s.waterLevel):null
  const state=level==null||!Number.isFinite(time)||time>now?'缺測':fresh(time,now,15*minute)?'有效':'延遲'
  return {code:label(s.slug),name:label(s.name),area:label(s.categoryId),time,level,state}
 }).filter(s=>s.name&&s.code)
}
export function waterSummary(rows:ReturnType<typeof waterStations>){
 const current=rows.filter(s=>s.state==='有效'&&s.level!=null)
 const max=current.length?Math.max(...current.map(s=>s.level!)):null
 return {valid:current.length,max,top:current.filter(s=>s.level===max)}
}

export type Sample={t:number,v:number}
function samples(items:any,at:string,min:number,max:number){
 const values=new Map<number,number>()
 for(const item of list(items)){
  const t=stamp(item[at]),v=read(item.value,min,max)
  if(Number.isFinite(t)&&v!=null)values.set(t,v)
 }
 return [...values].map(([t,v])=>({t,v})).sort((a,b)=>a.t-b.t)
}
export function tideData(raw:any){
 const root=raw?.tide
 const station=list(root?.data).find(s=>s.stationCode==='SDV'&&(s.unit==='米'||s.unit==='m'))
 const actual=samples(station?.timeSeries,'timestamp',-5,15)
 const forecast=samples(root?.forecastData,'timestamp',-5,15)
 const sky=[root?.today,root?.tomorrow].map(row=>{
  const clock=(key:string)=>{
   const text=label(row?.[key]).padStart(5,'0')
   return /^([01]\d|2[0-3]):[0-5]\d$/.test(text)?text:'—'
  }
  return {day:label(row?.date),rise:clock('sunriseTime'),set:clock('sunsetTime'),moonrise:clock('moonriseTime'),moonset:clock('moonsetTime')}
 })
 return {actual,forecast,sky,issue:stamp(root?.updatedAt)}
}
// The feed includes hourly predictions and extra samples around tidal turns.
// Collapse flat tops caused by rounding, preferring a non-hourly sample.
// Skip gaps rather than treating the first point after a gap as an extremum.
export function tideTurns(points:Sample[]){
 const turns:(Sample&{type:'高潮'|'低潮'})[]=[]
 for(let i=1;i<points.length-1;i++){
  let end=i
  while(end+1<points.length&&points[end+1].v===points[i].v)end++
  if(end===points.length-1)break
  const span=points.slice(i-1,end+2)
  const start=points[i-1].v,mid=points[i].v,stop=points[end+1].v
  if(span.every((p,j)=>!j||p.t-span[j-1].t<=hour)&&(mid-start)*(mid-stop)>0){
   const p=points.slice(i,end+1).find(x=>x.t%hour!==0)??points[Math.floor((i+end)/2)]
   turns.push({...p,type:mid>start?'高潮':'低潮'})
  }
  i=end
 }
 return turns
}

// Check a complete day's hourly coverage before calling a value its daily
// extreme. The following midnight belongs to the next day's comparison.
export function tideExtremes(points:Sample[],start:number){
 const day=points.filter(p=>p.t>=start&&p.t<start+24*hour)
 if(day[0]?.t!==start||day.at(-1)!.t<start+23*hour||day.some((p,i)=>i>0&&p.t-day[i-1].t>hour))return []
 const choose=(sign:number)=>day.reduce((a,b)=>{
  const change=(b.v-a.v)*sign
  return change>0||(!change&&a.t%hour===0&&b.t%hour!==0)?b:a
 })
 return [choose(1),choose(-1)]
}

export const levels=['良好','普通','不良','非常不良','嚴重','有害']
export function grade(value:number|null){
 return value==null||value<0||value>500?-1:[50,100,200,300,400,500].findIndex(limit=>value<=limit)
}
export const substances=[['pm25','PM₂.₅'],['pm10','PM₁₀'],['no2','NO₂'],['o3','O₃'],['so2','SO₂'],['co','CO']] as const
export function airData(raw:any){
 const src=raw?.hourlyIndex
 const stations=list(src?.hos).map(s=>({
  code:label(s.code).toUpperCase(),name:label(s.stationName),index:read(s.realTimeIndex,0,500),
  values:substances.map(([k])=>read(s[k]))
 })).filter(s=>s.code&&s.name)
 return {time:stamp(src?.updatedAt),stations}
}
export function airTrend(raw:any,code:string,now:number){
 const row=list(raw?.hoHistory?.list).find(s=>label(s.code).toUpperCase()===code)
 return samples(row?.values,'time',0,500).filter(p=>p.t<=now&&now-p.t<24*hour)
}
export function airOutlook(raw:any,today:string){
 const src=raw?.hos
 return [src?.today,src?.tomorrow].flatMap(part=>{
  const rows=list(part?.hoList).map(s=>({
   name:label(s.label),range:label(s.forecastIndexRange),level:label(s.forecastIndexDescription),
   day:label(s.updatedAt).slice(0,10)
  })).filter(s=>s.name&&s.range&&Number.isFinite(stamp(s.day+' 00:00'))&&s.day>=today)
  if(!rows.length)return []
  // At midnight the original labels (e.g. tomorrow) may refer to the previous issue.
  const day=rows[0].day
  return [{day,part:label(src.updatedAt).startsWith(today)?label(part.description):'',rows:rows.filter(s=>s.day===day)}]
 })
}
