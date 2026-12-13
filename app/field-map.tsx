import {useEffect,useRef} from 'react'
export const ramp=['#514da6','#3175c2','#12a4c7','#43bfaa','#c5ce77','#ffaf59','#de5355']
const rgb=ramp.map(c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)))
type Samples=(number|null)[][]
// Bilinear shading of a 9 by 7 sample grid. Do not interpolate across missing data.
export function FieldMap({values,field,lo,hi,interval}:{values:Samples,field:number,lo:number,hi:number,interval:number}){
 const ref=useRef<HTMLCanvasElement>(null)
 useEffect(()=>{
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
 const heights=values.map(row=>row[2])
 const valid=heights.filter((x):x is number=>x!=null)
 const contours=[]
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
     const [x,y]=points[0]
     if(!label.length&&x>50&&x<850&&y>40&&y<635&&Math.abs(x-450)>60&&Math.abs(x/112.5-Math.round(x/112.5))>.27)label=points[0]
    }
   }
  }
  contours.push(<g key={z}><path d={path} stroke="#112c49aa" strokeWidth="2" fill="none"/>{label.length>0&&<text x={label[0]} y={label[1]+6} fontSize="19" textAnchor="middle" fill="#11253c" stroke="#fff9" strokeWidth="5" paintOrder="stroke">{z}</text>}</g>)
 }
 return <><foreignObject x="0" y="0" width="900" height="675"><canvas ref={ref} width={600} height={450} style={{width:'100%',height:'100%'}}/></foreignObject>{contours}</>
}
