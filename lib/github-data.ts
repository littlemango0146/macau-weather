const raw='https://raw.githubusercontent.com/littlemango0146/macau-weather/main/public/data/'
export async function readJSON(url:string,timeout=6500){
 const response=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(timeout)})
 if(!response.ok)throw Error('HTTP '+response.status)
 return response.json()
}
// Read new commits before Pages has rebuilt, keeping the deployed copy as backup.
export async function githubData(key:'all'|'hours'|'history',manual=false){
 const version=manual?Date.now():Math.floor(Date.now()/60000)
 const file=key+'.json?t='+version
 const read=async(base:string)=>{
  const d=await readJSON(base+file,key==='history'?10000:5000)
  if(key==='all'? !d?.stations?.length||!d.time : key==='hours'? !d?.hours?.length||!d.issued : !d?.TG?.temp?.length)throw Error('Invalid '+key)
  return d
 }
 try{return await read(raw)}catch{return read('./data/')}
}
