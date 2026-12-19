import {useEffect,useState} from 'react'
import {readJSON} from '../lib/live'
import {local} from '../lib/weather'
import {type Coord,macau,grid} from '../lib/pro'
import coast from '../lib/coast.json'
import './pro.css'
const saved=new Map<string,{data:any,stamp:number}>()
const active=new Map<string,Promise<any>>()
export function useFeed(url:string,key:number,ttl=600000){
 const [state,set]=useState({url,error:false,...saved.get(url)})
 const [retry,again]=useState(0)
 useEffect(()=>{
  if(!url)return
  let live=true
  async function get(force=false){
   if(document.hidden)return
   const old=saved.get(url)
   if(!force&&old&&Date.now()-old.stamp<ttl){if(live)set({url,...old,error:false});return}
   try{
    if(!active.has(url))active.set(url,readJSON(url,16000).finally(()=>active.delete(url)))
    const data=await active.get(url)
    if(!data||data.error)throw Error()
    const result={data,stamp:Date.now()}
    saved.set(url,result)
    if(live)set({url,...result,error:false})
   }catch{if(live)set({url,...old,error:true})}
  }
  get(retry>0||key>0)
  const resume=()=>get()
  const timer=setInterval(resume,ttl)
  document.addEventListener('visibilitychange',resume)
  return()=>{live=false;clearInterval(timer);document.removeEventListener('visibilitychange',resume)}
 },[url,key,retry,ttl])
 const current=state.url===url?state:undefined
 const error=current?.error
 const msg=error?(current?.data?'未能更新，顯示上次資料。':'暫時無法取得資料。'):!current?.data?'正在讀取資料…':''
 return {data:current?.data,stamp:current?.stamp,failed:!!error,notice:msg?<p role="status" className="proNote">{msg}{error&&<button onClick={()=>again(x=>x+1)}>重試</button>}</p>:null}
}
export const date=(t:string)=>t.slice(5,16).replace('-','/').replace('T',' ')
export function Credit({stamp}:{stamp?:number}){
 return <p className="proNote">澳門時間 UTC+8 {stamp&&' · '+date(local(stamp))+' 讀取'} · <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a> · 模式輸出僅供參考，預報以澳門氣象局為準。</p>
}
export const upperExtent={west:grid[0][1],north:grid[0][0],width:24}
const places: [string,Coord][]=[['澳門',macau],['台北',[25.04,121.56]],['海口',[20.04,110.34]],['馬尼拉',[14.6,120.98]],['上海',[31.23,121.47]],['東京',[35.68,139.69]],['河內',[21.03,105.85]],['武漢',[30.59,114.3]],['關島',[13.48,144.75]]]
const upperPlaces:[string,Coord][]=[...places,['福州',[26.08,119.3]],['南寧',[22.82,108.32]],['長沙',[28.23,112.94]],['昆明',[25.04,102.72]]]
// Reserve label and marker space in the same 900 x 675 coordinates as Base.
const cityBoxes=upperPlaces.map(([name,[lat,lon]],i)=>{
 const k=900/upperExtent.width
 return {x:(lon-upperExtent.west)*k,y:(upperExtent.north-lat)*k,w:i?name.length*15:56,h:i?42:79}
})
export function nearCity(x:number,y:number,pad:number){
 return cityBoxes.some(c=>Math.abs(x-c.x)<c.w+pad&&y>c.y-c.h-pad&&y<c.y+10+pad)
}
export function Base({west,north,width,upper=false}:{west:number,north:number,width:number,upper?:boolean}){
 const k=900/width
 return <>
  <path d={coast} transform={`scale(${k} ${-k}) translate(${-west} ${-north})`} stroke={upper?'#ffffffd9':'#7396ad'} strokeWidth={(upper?2.5:1.4)/k} fill={upper?'#152c541c':'#32556a'}/>
  {(upper?upperPlaces:places).map(([name,[lat,lon]],i)=>{
   const x=(lon-west)*k,y=(north-lat)*k
   if(x<36||x>864||y<42||y>657)return null
   if(upper&&i===0)return <g key={name} transform={`translate(${x} ${y})`}>
    <circle r="10" fill="#ffcf42" stroke="#122948" strokeWidth="4"/>
    <rect x="-54" y="-77" width="108" height="49" rx="14" fill="#102440" stroke="white" strokeWidth="2"/>
    <text textAnchor="middle" y="-41" fontWeight="750" fontSize="32" fill="#fff">澳門</text>
   </g>
   return <g key={name} transform={`translate(${x} ${y})`}><circle r={i?4:8} fill={i?'#dae7ff':'#ffce57'} stroke="#122d43" strokeWidth="2"/><text y={-13} textAnchor="middle" fill={i?'#fff':'#ffe38b'} fontWeight="700" fontSize={upper?27:i?22:30} stroke="#132c43" strokeWidth="5" paintOrder="stroke">{name}</text></g>
  })}
 </>
}
