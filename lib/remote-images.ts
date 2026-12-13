import {local} from './weather'
import {api,parseAlbums,type Group,type Albums,type Frame} from './imagery'
import {readJSON} from './live'

export const radar='radarMap/delta', cloud='satellite/himawari'
const jma='https://www.jma.go.jp/bosai/himawari/data/satimg/'
export function radarAlbum(raw:any):Albums{
 const frames:Frame[]=[]
 for(const {time,path} of raw.radar.past.slice(-13)){
  if(!Number.isSafeInteger(time)||!/^\/v2\/radar\/[a-z0-9_-]+$/i.test(path))continue
  frames.push({time:local(time*1000),url:'https://tilecache.rainviewer.com'+path+'/512/7/22.4/113.7/2/1_0.png'})
 }
 if(!frames.length)throw Error('Missing radar')
 return {[radar]:{issued:local(raw.generated*1000),frames}}
}
export function satelliteAlbum(raw:any):Albums{
 const frames:Frame[]=[]
 for(const {basetime:b,validtime:v} of raw.slice(-12)){
  if(!/^\d{14}$/.test(b)||!/^\d{14}$/.test(v))continue
  const time=local(Date.UTC(+v.slice(0,4),+v.slice(4,6)-1,+v.slice(6,8),+v.slice(8,10),+v.slice(10,12)))
  const hour=Number(time.slice(11,13))
  const mode=hour>=7&&hour<18?'REP/ETC':'B13/TBB'
  const tiles=['25/13','26/13','25/14','26/14'].map(x=>jma+b+'/fd/'+v+'/'+mode+'/5/'+x+'.jpg')
  frames.push({time,url:tiles[0],tiles})
 }
 if(!frames.length)throw Error('Missing satellite')
 return {[cloud]:{issued:frames[frames.length-1].time,frames}}
}
const pending=new Map<string,Promise<Albums>>()
export function fetchImages(group:Group,id:string){
 const key=id===radar||id===cloud?id:group
 const existing=pending.get(key)
 if(existing)return existing
 const task=(id===radar?readJSON('https://api.rainviewer.com/public/weather-maps.json',6500).then(radarAlbum)
  :id===cloud?readJSON(jma+'targetTimes_fd.json',6500).then(satelliteAlbum)
  :readJSON(api+group,9000).then(raw=>parseAlbums(group,raw))).finally(()=>pending.delete(key))
 pending.set(key,task)
 return task
}
const cache=new Map<string,HTMLImageElement>()
export function preload(frame:Frame){
 for(const url of frame.tiles??[frame.url]){
  if(cache.has(url))continue
  const img=new Image()
  img.referrerPolicy='no-referrer'
  img.fetchPriority='low'
  img.onerror=()=>cache.delete(url)
  cache.set(url,img)
  if(cache.size>32)cache.delete(cache.keys().next().value!)
  img.src=url
 }
}
