import {useEffect,useRef,useState} from 'react'
import {point,nearest,coverageKm,distanceKm,type Point} from '../lib/nearest'
import {cooperationCodes,cooperationWeather,type Station} from '../lib/weather'
import {bureau} from '../lib/live'
import {useFeed} from './pro-common'
import positions from '../lib/stations.json'

const coords:Record<string,number[]>=positions
export function useNearby(rows:Station[],code:string,home:boolean,now:number,refreshKey:number){
 const [ip,setIP]=useState<Point|null|undefined>()
 const [device,setDevice]=useState<Point|null>(null)
 const [busy,setBusy]=useState(false)
 const [error,notice]=useState('')
 const [retry,again]=useState(0)
 const request=useRef(0)
 const auto=code==='auto'
 const enabled=home&&auto&&!device
 useEffect(()=>{
  if(!enabled)return
  const controller=new AbortController()
  let live=true
  const timer=setTimeout(()=>controller.abort(),4500)
  fetch('https://get.geojs.io/v1/ip/geo.json',{credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',signal:controller.signal})
   .then(r=>r.ok?r.json():null).then(raw=>{if(live)setIP(point(raw))})
   .catch(()=>{if(live)setIP(null)}).finally(()=>clearTimeout(timer))
  return()=>{live=false;clearTimeout(timer);controller.abort()}
 },[enabled,retry,refreshKey])
 const location=auto?device??ip??null:null
 const local=nearest(location,rows,coords,now)
 const limit=location&&local?distanceKm(location,coords[local.code]):coverageKm
 const checkZone=!!location&&cooperationCodes.some(c=>distanceKm(location,coords[c])<limit)
 const zone=useFeed(checkZone?bureau+'hengqinActualWeather.json':'',refreshKey,60000)
 const available=checkZone?rows.concat(cooperationWeather(zone.data)?.stations??[]):rows
 const match=nearest(location,available,coords,now)
 const fallback=rows.find(s=>s.code==='TG'&&s.temp!=null)??rows.find(s=>s.temp!=null)
 const selected=auto?match??fallback:rows.find(s=>s.code===code&&s.temp!=null)??fallback
 const status=!auto?(selected?.code===code?'':'指定站暫缺'):busy?'定位中':!device&&ip===undefined?'IP 定位中':
  !location?'IP 定位失敗':checkZone&&!zone.data&&!zone.failed?'查詢附近測站':!match?'附近無有效測站':device?'裝置定位':'IP 估算'
 function reset(){
  request.current++
  setBusy(false);notice('');setDevice(null);setIP(undefined);again(n=>n+1)
 }
 function locate(onSuccess:()=>void){
  const id=++request.current
  notice('')
  if(!navigator.geolocation){notice('瀏覽器未支援定位');return}
  setBusy(true)
  navigator.geolocation.getCurrentPosition(({coords})=>{
   if(request.current!==id)return
   setBusy(false)
   const pos=point(coords)
   if(!pos){notice('未能取得位置');return}
   setDevice(pos)
   onSuccess()
  },()=>{
   if(request.current!==id)return
   setBusy(false);notice('未取得裝置位置，已保留原選站方式。')
  },{timeout:9000,maximumAge:60000,enableHighAccuracy:true})
 }
 return {selected,status,auto,device:!!device,busy,error,reset,locate}
}
