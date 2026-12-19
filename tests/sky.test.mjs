import test from 'node:test'
import assert from 'node:assert/strict'
import {skyAt} from '../lib/sky.ts'

test('Macao local time selects the sky independently of UI theme',()=>{
 const at=t=>skyAt('2026-12-19 '+t,'01','天晴',false).phase
 assert.equal(at('06:45'),'dusk')
 assert.equal(at('12:55'),'day')
 assert.equal(at('17:30'),'dusk')
 assert.equal(at('21:30'),'night')
 assert.equal(skyAt('2026-06-19 17:30','01','',false).phase,'day')
})
test('precipitation needs a current weather indication, independent of signal',()=>{
 const at=(c,d,s=false)=>skyAt('2026-12-19 21:30',c,d,s)
 assert.deepEqual(at('11','雨'),{phase:'night',sky:'rain',rain:true})
 assert.equal(at('','大致多雲').sky,'cloud')
 assert.equal(at('','').sky,'neutral')
 assert.equal(at('','雷雨',true).rain,true)
 assert.equal(at('','',true).rain,false)
})
