import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {mkdir,readFile,writeFile,rename,appendFile} from 'node:fs/promises'
import {feeds,parseAll,parseHours,fromDSMG,hoursDSMG,epoch,local,combineReports,bulletinTime} from '../lib/weather.ts'
import {cdn,series} from '../lib/history.ts'

const run=promisify(execFile)
const root='public/data/'
await Promise.all([mkdir(root,{recursive:true}),mkdir('archive',{recursive:true})])
const now=Date.now()
console.log('Macau',local(now))
async function get(url){
 const {stdout}=await run('curl',['-fsSL','--compressed','--proto','=https','--max-time','20','--connect-timeout','8','-H','Accept: application/json',url],{maxBuffer:10*1024*1024})
 return JSON.parse(stdout.replace(/^\uFEFF/,''))
}
async function read(path){
 try{return await readFile(path,'utf8')}catch(e){if(e.code==='ENOENT')return '';throw e}
}
const lastHistory=d=>Object.values(d).flatMap(st=>Object.values(st).map(a=>a.at(-1)?.[0])).filter(Boolean).sort().at(-1)
const stamp={all:d=>d.time,hours:d=>d.issued,history:lastHistory}
const origins=[cdn,cdn.replace('cdn.','www.')]
const sources={
 all:[async()=>parseAll(await get(feeds.all)),...origins.map(base=>async()=>fromDSMG(...await Promise.all(['main','realTimeWeather'].map(name=>get(base+name+'.json')))))],
 hours:[async()=>parseHours(await get(feeds.hours)),...origins.map(base=>async()=>hoursDSMG(await get(base+'fortyEightForecast.json')))],
 history:origins.map(base=>async()=>series(await get(base+'awsTimeSeries.json')))
}
function valid(key,d){
 if(key==='all')return new Set(d.stations.map(s=>s.code)).size>=17 && d.days.length>=6 && d.stations.some(s=>s.temp!=null)
 if(key==='hours')return d.hours.length>=24 && d.hours.some(h=>h.temp!=null)
 return Object.keys(d).length>=17 && d.TG?.temp?.length>10
}
// The real-time station feed often leads the comprehensive report by one cycle.
async function latestStations(){
 for(const base of origins){
  try{
   const d=fromDSMG({},await get(base+'realTimeWeather.json'))
   if(new Set(d.stations.map(s=>s.code)).size>=17 && epoch(d.time)<=Date.now()+60000)return d
  }catch(e){console.warn('Station feed:',e.message.slice(0,160))}
 }
}
const live=latestStations()
async function collect(key){
 const path=root+key+'.json'
 const previous=JSON.parse(await read(path)||'null')
 let best=previous, ts=best?epoch(stamp[key](best)):0
 const maxAge={all:20,hours:240,history:40}[key]*60000
 for(const [index,load] of sources[key].entries()){
  try{
   const candidate=await load()
   const time=epoch(stamp[key](candidate))
   if(!valid(key,candidate)||!Number.isFinite(time)||time>now+3600000)throw Error('Incomplete or invalid data')
   console.log(key,index,stamp[key](candidate))
   if(key==='all' && best && index===0){
    best=combineReports(best,candidate)
    ts=epoch(best.time)
   }else if(time>ts||(time===ts&&index===0)){best=candidate;ts=time}
   if(now-time<maxAge)break
  }catch(e){console.warn(key,index,e.message.slice(0,240))}
 }
 if(!best)throw Error('No valid data for '+key)
 if(key==='all'){
  const obs=await live
  if(obs&&obs.time>best.time){
   best=combineReports(best,obs,true)
   ts=epoch(best.time)
  }
  console.log('Selected station time',best.time,'bulletin',bulletinTime(best))
 }
 if(now-ts>maxAge)console.warn('::warning::'+key+' delayed since '+stamp[key](best))
 if(best!==previous){
  await writeFile(path+'.tmp',JSON.stringify(best)+'\n')
  await rename(path+'.tmp',path)
 }
 if(key==='all'){
  const file='archive/'+best.time.slice(0,10)+'.jsonl'
  const prev=(await read(file)).trim().split('\n').at(-1)
  if(!prev||JSON.parse(prev).time<best.time)await appendFile(file,JSON.stringify({time:best.time,stations:best.stations,bulletinTime:bulletinTime(best),alerts:best.alerts})+'\n')
 }
}
const results=await Promise.allSettled(Object.keys(sources).map(collect))
for(const r of results)if(r.status==='rejected'){console.error(r.reason);process.exitCode=1}
