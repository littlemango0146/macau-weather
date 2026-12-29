import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {point,distanceKm,nearest} from '../lib/nearest.ts'

const coords=JSON.parse(readFileSync(new URL('../lib/stations.json',import.meta.url)))
const now=Date.parse('2026-12-29T12:10:00+08:00')
const row=(code,temp=20,time='2026-12-29 12:05')=>({code,temp,time,region:'澳門'})
const pick=(p,rows)=>nearest(p,rows,coords,now)?.code
const at=code=>point({longitude:coords[code][0],latitude:coords[code][1]})

test('IP coordinates are validated and catalogue order is longitude first',()=>{
 for(const latitude of [null,' ',true,'NaN',91])assert.equal(point({latitude,longitude:113}),null)
 const p=point({latitude:'22.2072',longitude:'113.56'})
 assert.ok(distanceKm(p,coords.EM)<0.01)
 assert.equal(pick(p,[row('TG'),row('EM')]),'EM')
})
test('compares both sides of the cooperation zone boundary',()=>{
 const rows=[row('TG'),row('UM'),row('G1280')]
 for(const code of ['UM','G1280'])assert.equal(pick(at(code),rows),code)
})
test('skip bridge, missing and stale records but accept zero',()=>{
 for(const skip of [{...row('EM'),region:'橋樑'},row('EM',null),row('EM',19,'2026-12-29 11:34'),row('EM',20,'')])
  assert.equal(pick(at('EM'),[skip,row('DP',0)]),'DP')
})
test('no match outside coverage or with unavailable location',()=>{
 for(const p of [null,{latitude:22.3,longitude:114.17}])assert.equal(pick(p,[row('TG')]),undefined)
})
