import {useRef} from 'react'
import type {Frame} from '../lib/imagery'
import {radar,cloud} from '../lib/remote-images'
import delta from '../lib/delta.json'

// OpenFreeMap / OpenMapTiles, OpenStreetMap contributors (ODbL).
// Simplified water and motorways, z8 tiles clipped to the z7 radar footprint.
const cities=[
 ['廣州',113.26,23.13],['佛山',113.12,23.02],['東莞',113.75,23.02],
 ['深圳',114.06,22.55],['香港',114.17,22.30],['惠州',114.42,23.11],
 ['中山',113.39,22.52],['江門',113.08,22.58],['珠海',113.57,22.27],
 ['台山',112.79,22.25],['開平',112.70,22.38],['斗門',113.30,22.21],
 ['南沙',113.54,22.80],['大亞灣',114.65,22.62]
] as const
const scale=['#cec087','#88ddee','#00a3e0','#0077aa','#005588','#ffee00','#ffaa00','#ff4400','#c10000','#ffaaff','#ff77ff','#ffffff']
const merc=(lat:number)=>Math.asinh(Math.tan(lat*Math.PI/180))/(2*Math.PI)
function coordinates(lon:number,lat:number,sat:boolean){
 return sat?[500+(lon-112.5)*16000/360,1500-16000*merc(lat)]
  :[500+(lon-113.7)*128000/360,500+(merc(22.4)-merc(lat))*128000]
}
function Labels({sat,time,legend=false}:{sat:boolean,time:string,legend?:boolean}){
 const [x,y]=coordinates(113.55,22.19,sat)
 return <svg viewBox="0 0 1000 1000" aria-hidden="true">
  {!legend?<><g fill="#f3f8ff" fontSize="30" textAnchor="middle" stroke="#111a24" strokeWidth="5" paintOrder="stroke" fontWeight="600">
   {!sat&&cities.map(([name,lon,lat])=>{
    const [a,b]=coordinates(lon,lat,false)
    return <g key={name}><circle cx={a} cy={b} r="4"/><text x={a} y={b-12}>{name}</text></g>
   })}
  </g>
  <g transform={`translate(${x} ${y})`}>
   <circle r="13" fill="#007ae5" stroke="white" strokeWidth="5"/>
   <path d="M12 0H40" stroke="white" strokeWidth="4"/>
   <rect x="36" y="-29" width="116" height="58" rx="14" fill="white" stroke="#162636" strokeWidth="2"/>
   <text x="94" y="12" fontSize="36" fontWeight="800" textAnchor="middle" fill="#112239">澳門</text>
  </g>
  </>:<>
  <rect x="25" y="22" width={sat?485:389} height="58" rx="13" fill="#0b1626df"/>
  <text x="46" y="61" fill="white" fontSize="30" fontWeight="600">{time}</text>
  {!sat&&<g transform="translate(40 845)">
   <rect width="920" height="118" fill="#0c1521ed" rx="20"/>
   <text x="28" y="41" fill="white" fontSize="28">雷達反射率（dBZ）</text>
   {scale.map((color,i)=><g key={color} transform={`translate(${28+i*72} 55)`}>
    <rect fill={color} width="69" height="16" rx="5"/>
    <text x="34" y="50" textAnchor="middle" fontSize="28" fill="white">{10+i*5}</text>
   </g>)}
  </g>}
 </>}
 </svg>
}
export function Picture({id,frame,title,done,error,show,transform}:{transform?:string,id:string,frame:Frame,title:string,done?:()=>void,error?:()=>void,show:boolean}){
 const count=useRef(0)
 const urls=frame.tiles??[frame.url]
 const sat=id===cloud
 const images=urls.map(url=><img key={url} alt="" referrerPolicy="no-referrer" fetchPriority="high" src={url} onLoad={()=>{if(++count.current===urls.length)done?.()}} onError={error}/>)
 return <div role="img" aria-label={title+' '+frame.time} style={{visibility:show?'visible':'hidden'}} className={sat||id===radar?'regional':'originalFrame'}>
  <div className="radarLayers" style={{transform}}>
  {id===radar&&<svg viewBox="0 0 1000 1000" aria-hidden="true">
   <path d={delta.roads} fill="none" stroke="#505962" strokeWidth="1.6"/>
   <path d={delta.water} fill="#172f40" stroke="#4d6877" fillRule="evenodd"/>
  </svg>}
  {sat?<div className="satGrid">{images}</div>:images}
  {(sat||id===radar)&&<Labels sat={sat} time=""/>}
  </div>
  {(sat||id===radar)&&<Labels legend sat={sat} time={(sat?frame.url.includes('/REP/')?'向日葵 · 彩色':'向日葵 · 紅外':'珠三角雷達')+'　'+frame.time.slice(5).replace('-','/')}/>}
 </div>
}
