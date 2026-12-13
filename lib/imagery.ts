export const api='https://www.dsmg.gov.mo/api/images/get-images/'
export const products={
 radarMap:['delta','120km','240km'],
 satellite:['himawari','IR','VIS'],
 lightning:['prd','combined'],
 forecast:['mslp','weather']
} as const
export type Group=keyof typeof products
export type Frame={time:string,url:string,tiles?:string[]}
export type Album={issued:string,frames:Frame[]}
export type Albums=Record<string,Album>

function minute(s:unknown){
 if(typeof s!=='string'||!/^\d{4}-\d\d-\d\d \d\d:\d\d(:\d\d)?$/.test(s))return ''
 const t=s.slice(0,16)
 return Number.isFinite(Date.parse(t.replace(' ','T')+':00+08:00'))?t:''
}

// The feed reuses filenames. Match by name, never by position, and key
// the image cache by the official frame time and release time.
export function parseAlbums(group:Group,raw:any){
 const result:Albums={}
 for(const variant of products[group]){
  const id=group+'/'+variant, entry=raw?.data?.[id]
  if(!Array.isArray(entry?.fileInfos)||!Array.isArray(entry.images))continue
  const base='https://cdn.dsmg.gov.mo/uploads/dsmg/'+id+'/'
  const issued=minute(entry.updatedAt)
  const frames=new Map<string,Frame>()
  for(const item of entry.fileInfos){
   const time=minute(item?.time)
   if(!time||!issued||!/^[-\w]+\.(?:png|jpe?g|webp)$/i.test(item?.file))continue
   const url=base+item.file
   if(!entry.images.includes(url))continue
   frames.set(time,{time,url:url+'?v='+(time+issued).replace(/\D/g,'')})
  }
  if(frames.size)result[id]={issued,frames:[...frames.values()].sort((a,b)=>a.time.localeCompare(b.time)).slice(-10)}
 }
 return result
}
export function initialIndex(album:Album,forecast:boolean,now:string){
 if(forecast){
  const next=album.frames.findIndex(frame=>frame.time>=now)
  if(next>=0)return next
 }
 return album.frames.length-1
}
