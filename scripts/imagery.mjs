// Bundle one original image per view into the Pages artifact, outside Git history.
import {mkdir,writeFile} from 'node:fs/promises'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {api,products,parseAlbums,initialIndex} from '../lib/imagery.ts'
import {local} from '../lib/weather.ts'
const run=promisify(execFile)
const root='dist/imagery/'
const data={}
await mkdir(root,{recursive:true})
async function get(url){
 const r=await run('curl',['--max-time','12','--connect-timeout','6','--compressed','--proto','=https','-fsS',url],{encoding:'buffer',maxBuffer:3000000})
 return r.stdout
}
async function collect(group){
 try{
  const albums=parseAlbums(group,JSON.parse((await get(api+group)).toString()))
  for(const [id,album] of Object.entries(albums)){
   try{
    const frame=album.frames[initialIndex(album,group==='forecast',local(Date.now()))]
    const bytes=await get(frame.url)
    const magic=bytes.subarray(0,4).toString('hex')
    const ext=magic==='89504e47'?'png':magic.startsWith('ffd8ff')?'jpg':null
    if(!ext||bytes.length<1024)throw Error('Invalid image')
    const file=id.replace('/','-')+'-'+frame.time.replace(/\D/g,'')+'.'+ext
    await writeFile(root+file,bytes)
    data[id]={issued:album.issued,backup:true,frames:[{time:frame.time,url:'./imagery/'+file}]}
   }catch(e){console.warn('No backup for',id,e.message.slice(0,150))}
  }
 }catch(e){console.warn('Image feed unavailable',group,e.message.slice(0,150))}
}
await Promise.all(Object.keys(products).map(collect))
await writeFile(root+'index.json',JSON.stringify(data))
console.log('Pages backup:',Object.keys(data).length,'views')
