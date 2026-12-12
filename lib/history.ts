export const cdn='https://cdn.dsmg.gov.mo/uploads/weather/zh-MO/'
export const seriesURL=cdn+'awsTimeSeries.json'
const kinds:Record<string,string>={precipitationHourly:'rain',tempearture:'temp',temperature:'temp',windSpeed10Min:'wind',humidity:'rh',seaPressureHourly:'pressure'}
export type History=Record<string,Record<string,[string,number|null][]>>
export function series(raw:any){
 const result:History={}
 for(const group of raw?.awsTimeSeries??[]){
  const key=kinds[group.awsTimeSeriesType]
  if(!key)continue
  for(const s of group.stations){
   if(!/^[A-Z0-9]{2,5}$/.test(s.stationCode))continue
   const rec=result[s.stationCode]??={}
   rec[key]=s.timeSeries.map((r:any)=>[String(r.timestamp).slice(0,16),r.value!=null&&String(r.value).trim()!==''&&Number.isFinite(+r.value)&&+r.value> -90?+r.value:null])
  }
 }
 if(!Object.keys(result).length)throw Error('No station history')
 return result
}
