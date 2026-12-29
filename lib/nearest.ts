export type Point={latitude:number,longitude:number}

export function point(raw:unknown):Point|null{
 if(!raw||typeof raw!=='object')return null
 const obj=raw as Record<string,unknown>
 const number=(v:unknown)=>typeof v==='number'||typeof v==='string'&&v.trim()?Number(v):NaN
 const latitude=number(obj.latitude),longitude=number(obj.longitude)
 return Math.abs(latitude)<=90&&Math.abs(longitude)<=180?{latitude,longitude}:null
}

// Coordinates in the station catalogue are ordered longitude, latitude.
export function distanceKm(p:Point,[lon,lat]:number[]){
 const rad=Math.PI/180
 const a=Math.sin((p.latitude-lat)*rad/2)**2+
  Math.cos(p.latitude*rad)*Math.cos(lat*rad)*Math.sin((p.longitude-lon)*rad/2)**2
 return 12742*Math.asin(Math.min(1,Math.sqrt(a)))
}
export const coverageKm=6
export function nearest<T extends {code:string,temp:number|null,region:string,time:string}>(
 p:Point|null,rows:T[],coords:Record<string,number[]>,now:number
){
 if(!p)return
 let best:T|undefined,limit=coverageKm
 for(const row of rows){
  if(!Number.isFinite(row.temp)||row.region==='橋樑'||!Object.hasOwn(coords,row.code))continue
  const age=now-Date.parse(row.time.slice(0,16).replace(' ','T')+':00+08:00')
  if(!Number.isFinite(age)||age< -60000||age>35*60000)continue
  const d=distanceKm(p,coords[row.code])
  if(d<limit){best=row;limit=d}
 }
 return best
}
