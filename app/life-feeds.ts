import {useMemo} from 'react'
import {bureau} from '../lib/live'
import {airData,waterStations,tideData,waterSummary,minute,fresh} from '../lib/life'
import {useFeed} from './pro-common'

export function useAir(key:number,now:number){
 const feed=useFeed(bureau+'hourlyIndex.json',key,10*minute)
 const air=useMemo(()=>airData(feed.data),[feed.data])
 const readings=air.stations.flatMap(s=>s.index==null?[]:[s.index])
 const current=fresh(air.time,now,90*minute)
 return {...feed,...air,current,readings}
}
export function useWater(key:number,now:number){
 const feed=useFeed(bureau+'ftgms.json',key,2*minute)
 const rows=waterStations(feed.data,now)
 return {...feed,rows,...waterSummary(rows)}
}
export function useTides(key:number,now:number){
 const feed=useFeed(bureau+'tide.json',key,5*minute)
 const tide=useMemo(()=>tideData(feed.data),[feed.data])
 const latest=tide.actual.filter(p=>p.t<=now).at(-1)
 return {...feed,...tide,latest,current:!!latest&&fresh(latest.t,now,20*minute)}
}
