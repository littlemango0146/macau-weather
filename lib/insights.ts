import type {Station} from './weather'
type Point=[string,number|null]
export function rainSum(points:Point[],end:string,hours:number){
 const rows=new Map(points)
 const stamp=Date.parse(end.replace(' ','T')+':00Z')
 if(!Number.isFinite(stamp))return null
 let total=0
 for(let i=0;i<hours;i++){
  const time=new Date(stamp-i*3600000).toISOString().slice(0,16).replace('T',' ')
  const v=rows.get(time)
  if(v==null||!Number.isFinite(v)||v<0)return null
  total+=v
 }
 return Math.round(total*10)/10
}
export function thermal({temp:t,rh:h,wind,dew}:Pick<Station,'temp'|'rh'|'wind'|'dew'>){
 if(t==null||h==null||h<=0||h>100)return {dew,apparent:null,heat:null}
 const a=Math.log(h/100)+17.62*t/(243.12+t)
 const vapour=h/100*6.105*Math.exp(17.27*t/(237.7+t))
 const apparent=wind==null||wind<0?null:t+.33*vapour-.70*wind/3.6-4
 // NWS heat index in shade, including low and high humidity adjustments.
 const f=t*1.8+32
 let heat=null
 if(f>=80&&(f+.5*(f+61+(f-68)*1.2+h*.094))/2>=80){
  let x=-42.379+2.04901523*f+10.14333127*h-.22475541*f*h-.00683783*f*f-.05481717*h*h+.00122874*f*f*h+.00085282*f*h*h-.00000199*f*f*h*h
  if(h<13&&f<=112)x-=(13-h)/4*Math.sqrt((17-Math.abs(f-95))/17)
  if(h>85&&f<=87)x+=(h-85)/10*(87-f)/5
  heat=(x-32)/1.8
 }
 return {dew:dew??243.12*a/(17.62-a),apparent,heat}
}
