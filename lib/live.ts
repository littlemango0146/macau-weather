import {epoch,feeds,parseAll,parseHours,hoursDSMG,fromDSMG,type TimedReport,type Hourly} from './weather'

export const bureau='https://www.dsmg.gov.mo/uploads/weather/zh-MO/'
export async function readJSON(url:string,timeout=9000){
 const response=await fetch(url,{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(timeout)})
 if(!response.ok)throw Error('HTTP '+response.status)
 return response.json()
}
function checkReport(report:TimedReport){
 const t=epoch(report.time)
 if(!Number.isFinite(t)||t>Date.now()+60000||!report.stations.some(s=>s.temp!==null))throw Error('Invalid observation')
 return report
}

// Publish the first valid result immediately. The full bulletin can arrive
// later than the station feed and remains the only source of warning status.
export async function observations(accept:(r:TimedReport)=>void){
 const raw=readJSON(bureau+'realTimeWeather.json')
 const stations=raw.then(data=>{
  const r=checkReport(fromDSMG({},data))
  accept({...r,bulletinTime:''})
  return r
 })
 const full=readJSON(feeds.all).then(data=>{
  const r=checkReport(parseAll(data))
  accept(r)
  return r
 })
 const [a,b]=await Promise.allSettled([full,stations])
 if(b.status==='fulfilled'&&(a.status==='rejected'||!a.value.days.length)){
  try{
   const alternate=fromDSMG(await readJSON(bureau+'main.json'),await raw)
   accept({...alternate,bulletinTime:''})
  }catch{/* Station readings remain available even if forecasts fail. */}
 }
 return {received:a.status==='fulfilled'||b.status==='fulfilled',confirmed:a.status==='fulfilled'}
}

export async function hourlyForecast():Promise<Hourly>{
 function valid(r:Hourly){
  const issued=epoch(r.issued)
  if(!Number.isFinite(issued)||issued>Date.now()+3600000||!r.hours.some(h=>h.temp!==null&&epoch(h.time)>Date.now()))throw Error('Invalid forecast')
  return r
 }
 let first:Hourly|undefined
 try{
  first=valid(parseHours(await readJSON(feeds.hours)))
  if(Date.now()-epoch(first.issued)<8*3600000)return first
 }catch{/* Try the second official forecast feed. */}
 try{
  const fallback=valid(hoursDSMG(await readJSON(bureau+'fortyEightForecast.json')))
  return first&&first.issued>fallback.issued?first:fallback
 }catch(e){if(first)return first;throw e}
}
