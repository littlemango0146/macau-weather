import {feeds,parseAll,parseHours,fromDSMG,hoursDSMG,epoch} from '../../../lib/weather'
import {cdn} from '../../../lib/history'
export const dynamic='force-dynamic'
async function get(url:string,timeout:number){
 const res=await fetch(url,{headers:{Accept:'application/json'},cache:'no-store',signal:AbortSignal.timeout(timeout)})
 if(!res.ok)throw Error('Upstream error')
 return res.json()
}
export async function GET(req:Request){
 const key=new URL(req.url).searchParams.get('type')==='hours'?'hours':'all'
 try{
 const data=await get(feeds[key],4000).then(raw=>{
  const d=key==='hours'?parseHours(raw):parseAll(raw)
  const age=Date.now()-epoch('time' in d?d.time:d.issued)
  if(!Number.isFinite(age)||age>(key==='hours'?480:35)*60000)throw Error('Expired data')
  return d
 }).catch(async()=>{
   if(key==='hours')return hoursDSMG(await get(cdn+'fortyEightForecast.json',5000))
   const [main,rt]=await Promise.all(['main','realTimeWeather'].map(n=>get(cdn+n+'.json',5000)))
   return fromDSMG(main,rt)
 })
 return Response.json(data,{headers:{'Cache-Control':'private, max-age=30'}})
 }catch{return Response.json({error:'無法讀取氣象局資料'},{status:502,headers:{'Cache-Control':'no-store'}})}
}
