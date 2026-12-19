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
