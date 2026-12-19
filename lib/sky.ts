// Local wall time (UTC+8). These are visual transitions, not sunrise forecasts.
export function skyAt(time:string,code:string,description:string,cyclone:boolean){
 const month=Number(time.slice(5,7)),minute=Number(time.slice(11,13))*60+Number(time.slice(14,16))
 const summer=-Math.cos((month-1)*Math.PI/6)
 const morning=380-33*summer,evening=1110+39*summer
 const phase=minute<morning-24||minute>=evening+28?'night':minute<morning+23||minute>=evening-38?'dusk':'day'
 const storm=description.includes('雷')||['14','15','29'].includes(code)
 const rain=storm||description.includes('雨')||['11','12','13'].includes(code)
 const cloud=/陰|雲|霧|霾/.test(description)||['03','04','a3','a4'].includes(code)
 const sky=cyclone?'cyclone':storm?'storm':rain?'rain':cloud?'cloud':code||description?'fair':'neutral'
 return {phase,sky,rain}
}
