import test from 'node:test'
import assert from 'node:assert/strict'
import {warningState} from '../lib/weather.ts'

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
