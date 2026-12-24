import {useEffect,useState} from 'react'
import {series,type History} from '../lib/history'
import {bureau,readJSON} from '../lib/live'
let saved:History|null=null,until=0,pending:Promise<History>|undefined
let lastKey=-1
function load(key:number){
 if(saved&&key===lastKey&&Date.now()<until)return Promise.resolve(saved)
 return pending??=readJSON(bureau+'awsTimeSeries.json',15000).then(series).then(data=>{
  saved=data
  lastKey=key
  until=Date.now()+90000
  return data
 }).finally(()=>{pending=undefined})
}
export function useSeries(time:string,refreshKey:number){
 const [data,set]=useState(saved)
 useEffect(()=>{
  if(!time)return
  let alive=true
  function get(){
   if(!document.hidden)load(refreshKey).then(result=>{if(alive)set(result)}).catch(()=>{if(alive)set(old=>old??{})})
  }
  get()
  const timer=setInterval(get,120000)
  document.addEventListener('visibilitychange',get)
  return()=>{alive=false;clearInterval(timer);document.removeEventListener('visibilitychange',get)}
 },[time,refreshKey])
 return data
}
