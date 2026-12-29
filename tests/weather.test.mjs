import test from 'node:test'
import assert from 'node:assert/strict'
import {warningState,officialIcon,parseAll} from '../lib/weather.ts'

test('cancellation overrides a nonzero status and a previous signal',()=>{
 for (const inforce of ['-', '1']) {
  assert.deepEqual(warningState('CANCEL','2',inforce,'NIL'),{active:false,known:true,cancelled:true})
 }
})
test('unavailable, contradictory or unknown status does not mean all clear',()=>{
 for (const args of [['','','',''],['','2','-',''],['NIL','1','0','NIL'],['','0','1','']]) {
  assert.deepEqual(warningState(...args),{active:false,known:false,cancelled:false})
 }
})
test('standard inactive and active signals are distinct',()=>{
 assert.deepEqual(warningState('NIL','0','0','NIL'),{active:false,known:true,cancelled:false})
 assert.deepEqual(warningState('ISSUE','1','',''),{active:true,known:true,cancelled:false})
 assert.equal(warningState('UPDATE','1','3','3').active,true)
})

test('signal icons are restricted to official image hosts',()=>{
 const icon='https://cdn.dsmg.gov.mo/assets/icons/monsoon.gif'
 assert.equal(officialIcon(icon),icon)
 assert.equal(officialIcon(icon.replace('https:', 'http:')),icon)
 for(const s of ['','javascript:foo','https://smg.gov.mo.ex.invalid/t.png','https://fakesmg.gov.mo/a.jpg','https://smg.gov.mo/no-image'])assert.equal(officialIcon(s),'')
})
test('all five signal types use their own bulletin icon only while active',()=>{
 const raw={c_actualweather:{feed:{Custom:[{WeatherReport:[{station:[{$:{code:'TG'},Temperature:[{dValue:['19']}],RecordTime:['2026-01-01 10:00']}]}]}]}}}
 const tags=['TropicalCyclone','Rainstorm','Thunderstorm','Monsoon','Stormsurge']
 const keys=['typhoon','rainstorm','thunderstorm','monsoon','stormsurge']
 for(const action of ['ISSUE','CANCEL']){
  const icons=keys.map(k=>'https://cdn.dsmg.gov.mo/assets/icons/'+k+'.gif')
  keys.forEach((k,i)=>{raw['c_'+k]={feed:{Custom:[{[tags[i]]:[{Action:[action],Status:['1'],Icon:[{IconURL:[icons[i]]}]}]}]}}})
  assert.deepEqual(parseAll(raw).alerts.map(a=>a.icon),icons.map(url=>action==='ISSUE'?url:''))
 }
})

import {cooperationCodes,cooperationWeather,unmonitored} from '../lib/weather.ts'
const zone=stations=>cooperationWeather({hengqinActualWeather:{updatedAt:'2026-12-24 12:10',stations}})
test('cooperation zone uses its own time, detailed temperatures and station set',()=>{
 const rows=cooperationCodes.map(slug=>({slug,name:slug,temperature:'23',temperatureDetailValue:'22.6',windDirectionValue:'NE'}))
 const report=zone([...rows,rows[0],{slug:'UM',name:'澳門大學'}])
 assert.equal(report.stations.length,7)
 assert.ok(report.stations.every(s=>s.region==='合作區'&&s.temp===22.6&&s.angle===45&&s.time===report.time))
 assert.equal(zone([]),null)
 assert.equal(cooperationWeather({}),null)
})
test('unmonitored rain stays distinct from zero and from missing Macao readings',()=>{
 const row={slug:'G1280',name:'橫琴東',rainfallHour:null,rainfallDay:'/'}
 const s=zone([row]).stations[0]
 assert.equal(s.rain,null)
 assert.equal(s.total,null)
 assert.ok(unmonitored(s,'rain')&&unmonitored(s,'total'))
 assert.ok(!unmonitored({...s,region:'澳門半島'},'rain'))
 const measured=zone([{...row,rainfallHour:0,rainfallDay:'1.2'}]).stations[0]
 assert.equal(measured.rain,0)
 assert.equal(measured.total,1.2)
 assert.ok(!unmonitored(measured,'rain'))
})

import {parseWeek,bestWeek} from '../lib/weather.ts'
test('an expired seven-day response cannot hide the current week across New Year',()=>{
 const issue=(start,issued)=>parseWeek({sevenDaysForcast:{updatedAt:issued,days:Array.from({length:7},(_,i)=>({
  day:new Date(Date.parse(start)+86400000*i).toISOString().slice(0,10),temperatureDailyMin:0,temperatureDailyMax:18,weatherIconSlug:'ww-c02'
 }))}})
 const old=issue('2026-12-21','2026-12-21 00:05')
 const live=issue('2026-12-29','2026-12-29 14:00')
 assert.equal(bestWeek('2026-12-29',old).days.length,0)
 for(const feeds of [[old,live],[live,old],[null,live]]){
  const w=bestWeek('2026-12-29',...feeds)
  assert.equal(w.days.length,7)
  assert.equal(w.days[0].lo,0)
  assert.equal(w.days[0].icon,'02')
  assert.equal(w.days[6].date,'2027-01-04')
  assert.equal(w.days[6].weekday,'一')
 }
 assert.equal(bestWeek('2026-12-30',live).days.length,6)
})
test('missing and duplicate forecast rows do not count as extra days',()=>{
 const row={day:'2026-12-29',weatherDescription:'多雲'}
 const result=parseWeek({sevenDaysForecast:{days:[null,row,row,{day:'2026-12-30'}]}})
 assert.equal(bestWeek('2026-12-29',result).days.length,1)
 assert.equal(parseWeek(null).days.length,0)
})
