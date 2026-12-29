import {mainReport,epoch,feeds,parseAll,parseHours,hoursDSMG,fromDSMG,type TimedReport,type Hourly} from './weather'

export const bureau='https://www.dsmg.gov.mo/uploads/weather/zh-MO/'
export async function readJSON(url:string,timeout=9000){
 if(url===bureau+'hengqinActualWeather.json'||url===bureau+'fortyEightForecast.json')url+='?minute='+Math.floor(Date.now()/60000)
 const response=await fetch(url,{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(timeout)})
 if(!response.ok)throw Error('HTTP '+response.status)
 return response.json()
}
function checkReport(report:TimedReport){
 const t=epoch(report.time)
 if(!Number.isFinite(t)||t>Date.now()+60000||!report.stations.some(s=>s.temp!==null))throw Error('Invalid observation')
 return report
}

// no-store alone does not bypass shared caches. Change the URL each minute
// and retry once with a unique key on a stale or failed observation.
export async function observations(accept:(r:TimedReport)=>void){
 const minute=Math.floor(Date.now()/60000)
 let received=false,confirmed=false
 function publish(r:TimedReport){
  accept(r)
  received=true
  if(r.bulletinTime??r.time)confirmed=true
 }
 async function load(file:string,parse:(data:any)=>TimedReport){
  for(const suffix of ['?minute='+minute,'?retry='+Date.now()]){
   try{
    const r=checkReport(parse(await readJSON(bureau+file+suffix,6500)))
    publish(r)
    if(Date.now()-epoch(r.time)<15*60000)return
   }catch{/* Keep other feeds running. */}
  }
 }
 const stations=load('realTimeWeather.json',data=>({...fromDSMG({},data),bulletinTime:''}))
 const summary=load('main.json',mainReport)
 const detailed=readJSON(feeds.all,6500).then(data=>{
  const r=checkReport(parseAll(data))
  if(Date.now()-epoch(r.time)<35*60000)publish(r)
 })
 await Promise.allSettled([stations,summary,detailed])
 return {received,confirmed}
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
