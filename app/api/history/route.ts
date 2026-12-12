import {series,seriesURL} from '../../../lib/history'
export const dynamic='force-dynamic'
export async function GET(){
 try{
  const res=await fetch(seriesURL,{signal:AbortSignal.timeout(16500),cache:'no-store'})
  if(!res.ok)throw Error()
  return Response.json(series(await res.json()),{headers:{'Cache-Control':'private, max-age=120'}})
 }catch{return Response.json({error:'未能讀取測站記錄'},{status:502})}
}
