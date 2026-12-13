export type Coord=[number,number] // latitude, longitude
export const macau:Coord=[22.19,113.55]
export function distance([lat,lon]:Coord){
 const r=Math.PI/180
 const a=Math.sin((lat-macau[0])*r/2)**2+Math.cos(lat*r)*Math.cos(macau[0]*r)*Math.sin((lon-macau[1])*r/2)**2
 return Math.round(12742*Math.asin(Math.sqrt(Math.min(1,a))))
}
export function coord(a:any):a is Coord{
 return Array.isArray(a)&&a.length===2&&a.every(Number.isFinite)&&Math.abs(a[0])<=90&&Math.abs(a[1])<=180
}
export function parseTC(raw:any[]){
 const title=raw.find(t=>t.part==='title')
 const points=raw.filter(t=>coord(t.position?.deg)&&Number.isFinite(Date.parse(t.validtime?.UTC))&&(t.part?.en==='Analysis'||t.part?.en?.startsWith('Forecast'))).map(t=>({
  xy:t.position.deg as Coord,time:Date.parse(t.validtime.UTC),current:t.part.en==='Analysis',kind:String(t.category?.en??''),
  speed:Number(t.maximumWind?.sustained?.kt)*1.852||null,pressure:Number(t.pressure)||null,radius:Number(t.probabilityCircleRadius?.km)||0
 })).sort((a,b)=>a.time-b.time)
 if(!points[0]?.current)throw Error('Missing analysis')
 return {name:String(title?.name?.en??''),points}
}
export const grid=Array.from({length:63},(_,i):Coord=>[31.19-3*Math.floor(i/9),101.55+3*(i%9)])
export const variables=['temperature_2m','precipitation','wind_speed_10m','pressure_msl']
const api='https://api.open-meteo.com/v1/forecast?'
export const modelUrl=api+'latitude=22.19&longitude=113.55&hourly='+variables.join(',')+'&models=gfs_global,ecmwf_ifs025&forecast_days=4&timezone=Asia%2FMacau'
export function gridUrl(level:number){
 const fields=['temperature','geopotential_height','wind_speed','wind_direction'].map(v=>v+'_'+level+'hPa')
 return api+'latitude='+grid.map(p=>p[0].toFixed(2)).join(',')+'&longitude='+grid.map(p=>p[1].toFixed(2)).join(',')+'&hourly='+fields.join(',')+'&models=gfs_global&forecast_hours=25&timezone=Asia%2FMacau'
}
