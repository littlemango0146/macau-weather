import test from 'node:test'
import assert from 'node:assert/strict'
import {rainSum,thermal} from '../lib/insights.ts'
test('rain windows cross midnight and exclude the starting boundary',()=>{
 const rows=[['2026-12-12 22:00',20],['2026-12-12 23:00',1],['2026-12-13 00:00',0.2],['2026-12-13 01:00',0]]
 const end=rows.at(-1)[0]
 assert.equal(rainSum(rows,end,3),1.2)
 assert.equal(rainSum(rows,end,1),0)
 assert.equal(rainSum(rows,end,6),null)
 assert.equal(rainSum(rows.slice(1).reverse(),end,3),1.2)
 assert.equal(rainSum(rows.filter((_,i)=>i!==2),end,3),null)
})
test('thermal estimates respect missing wind and measured dew point',()=>{
 const s={temp:30,rh:70,wind:10,dew:null}
 const t=thermal(s)
 assert.equal(t.dew.toFixed(1),'23.9')
 assert.equal(t.heat.toFixed(1),'35.0')
 assert.equal(t.apparent.toFixed(1),'33.8')
 assert.equal(thermal({...s,wind:null}).apparent,null)
 assert.equal(thermal({...s,dew:23}).dew,23)
 assert.equal(thermal({...s,temp:20}).heat,null)
})
