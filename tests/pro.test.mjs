import {test} from 'node:test'
import assert from 'node:assert/strict'
import {parseTC,macau,distance,grid,gridUrl} from '../lib/pro.ts'
test('Macau grid and great-circle distance',()=>{
 assert.deepEqual(grid[31],macau)
 assert.equal(distance(macau),0)
 assert.equal(distance([23.19,113.55]),111)
 assert.equal(new URL(gridUrl(500)).searchParams.get('latitude').split(',').length,63)
})
test('track distinguishes analysed and forecast points from estimates',()=>{
 const point={position:{deg:[22,115]},maximumWind:{sustained:{kt:'50'}},pressure:'985'}
 const list=['Analysis','Estimate for 1 hour ahead','Forecast for 3 hours ahead'].map((en,i)=>({...point,part:{en},validtime:{UTC:'2026-09-10T0'+i+':00:00Z'}}))
 const {points}=parseTC(list)
 assert.equal(points.length,2)
 assert.equal(points[0].current,true)
 assert.equal(points[1].current,false)
 assert.equal(Math.round(points[0].speed),93)
 assert.throws(()=>parseTC(list.slice(1)))
})
