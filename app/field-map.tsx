import {nearCity} from './pro-common'
import {useLayoutEffect,useRef} from 'react'
export const ramp=['#443e96','#245eb1','#1689bc','#139c98','#9bbb64','#ebac50','#d45341']
const rgb=ramp.map(c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)))
type Samples=(number|null)[][]
// Bilinear shading of a 9 by 7 sample grid. Do not interpolate across missing data.
export function Shading({values,field,lo,hi}:{values:Samples,field:number,lo:number,hi:number}){
 const ref=useRef<HTMLCanvasElement>(null)
 useLayoutEffect(()=>{
  const ctx=ref.current?.getContext('2d')
  if(!ctx)return
  const w=600,h=450,img=ctx.createImageData(w,h)
  const matrix=values.map(row=>row[field])
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const col=Math.floor(x/75),row=Math.floor(y/75),i=col+row*9
   const a=matrix[i],b=matrix[i+1],c=matrix[i+9],d=matrix[i+10]
   if(a==null||b==null||c==null||d==null)continue
   const u=x/75-col,v=y/75-row
   const f=((1-u)*a+u*b)*(1-v)+((1-u)*c+u*d)*v
   const scale=Math.min(6,Math.max(0,6*(f-lo)/(hi-lo)))
   const j=Math.min(5,Math.floor(scale)),p=4*(y*w+x)
   for(let k=0;k<3;k++)img.data[p+k]=rgb[j][k]+(rgb[j+1][k]-rgb[j][k])*(scale-j)
   img.data[p+3]=255
  }
  ctx.putImageData(img,0,0)
 },[values,field,lo,hi])
 // Keep the canvas outside the SVG so WebKit never composites it over the labels.
 return <canvas ref={ref} width={600} height={450} aria-hidden="true"/>
}
export function Contours({values,interval}:{values:Samples,interval:number}){
 const heights=values.map(row=>row[2])
 const valid=heights.filter((x):x is number=>x!=null)
 const contours=[]
 const labels:number[][]=[]
 // Split each cell into triangles and interpolate height crossings along edges.
 for(let z=Math.ceil(Math.min(...valid)/interval)*interval;z<Math.max(...valid);z+=interval){
  let path='',label:number[]=[]
  for(let i=0;i<54;i++){
   if(i%9===8)continue
   for(const corners of [[i,i+1,i+10],[i,i+9,i+10]]){
    if(corners.some(j=>heights[j]==null))continue
    const points:number[][]=[]
    corners.forEach((a,k)=>{
     const b=corners[(k+1)%3],h1=heights[a]!,h2=heights[b]!
     if((h1<z)===(h2<z))return
     const f=(z-h1)/(h2-h1)
     points.push([(a%9*(1-f)+b%9*f)*112.5,(Math.floor(a/9)*(1-f)+Math.floor(b/9)*f)*112.5])
    })
    if(points.length===2){
     path+='M'+points[0]+'L'+points[1]
     if(label.length)continue
     // Try the midpoint too, keeping the height clear of wind rows and place names.
     for(const t of [.5,0,1]){
      const [x,y]=points[0].map((v,i)=>v*(1-t)+t*points[1][i])
      if(x<60||x>840||y<74||y>601||nearCity(x,y,47))continue
      if(Math.abs(y-112.5*Math.round(y/112.5))<44)continue
      if(labels.some(([a,b])=>Math.abs(a-x)<110&&Math.abs(b-y)<46))continue
      label=[x,y]
      labels.push(label)
      break
     }
    }
   }
  }
  contours.push(<g key={z}><path d={path} stroke="#081f42" strokeOpacity=".63" strokeWidth="2" fill="none"/>
   {label.length>0&&<text x={label[0]} y={label[1]+7} fontSize="23" fontWeight="650" textAnchor="middle" fill="white" stroke="#123454" strokeWidth="5" paintOrder="stroke">{z}</text>}</g>)
 }
 return <>{contours}</>
}
