import test from 'node:test'
import assert from 'node:assert/strict'
import {buildSync} from 'esbuild'
import {local,mainReport,combineReports} from '../lib/weather.ts'

const js=buildSync({entryPoints:['lib/live.ts'],bundle:true,write:false,format:'esm'}).outputFiles[0].text
const {observations}=await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'))
const now=local(Date.now()),old=local(Date.now()-3600000)
const feed=(time,sites)=>({updateTime:time,realTimeWeather:{updatedAt:time,stations:sites.map(slug=>({slug,temperature:'20'}))}})

test('retry cached observations, retain more stations and independent warning status',async t=>{
 const urls=[]
 t.mock.method(globalThis,'fetch',async url=>{
  urls.push(url)
  if(url.includes('main.json'))return Response.json({...feed(now,['TG']),activeWarning:[]})
  if(url.includes('realTimeWeather.json'))return Response.json(feed(url.includes('?retry=')?now:old,['EM','TG']))
  throw Error('legacy API unavailable')
 })
 let report
 const result=await observations(r=>{report=report?combineReports(report,r):r})
 assert.ok(urls.some(u=>u.includes('realTimeWeather.json?minute=')))
 assert.ok(urls.some(u=>u.includes('realTimeWeather.json?retry=')))
 assert.equal(report.time,now)
 assert.equal(report.stations.length,2)
 assert.ok(result.confirmed&&report.alerts.every(a=>a.known&&!a.active))
})
test('missing, unrecognized and expired warning lists cannot imply an all-clear',()=>{
 const summary=feed(now,['TG'])
 for(const raw of [summary,{...summary,activeWarning:[{}]},{...summary,activeWarning:[],updateTime:old}]){
  assert.ok(mainReport(raw).alerts.every(a=>!a.known))
 }
 const r=mainReport({...summary,activeWarning:[{title:'強烈季候風信號'},{title:'其他'}]})
 assert.deepEqual(r.alerts.filter(a=>a.active).map(a=>a.label),['強烈季候風'])
 assert.ok(r.alerts.filter(a=>!a.active).every(a=>!a.known))
})
