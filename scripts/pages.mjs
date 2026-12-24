import {build} from 'esbuild'
import {cp,mkdir,readFile,writeFile,rm} from 'node:fs/promises'
import {createHash} from 'node:crypto'
await rm('dist',{recursive:true,force:true})
await mkdir('dist',{recursive:true})
for(const file of ['favicon.svg','macau.webp'])await cp('public/'+file,'dist/'+file)
await build({
 stdin:{contents:`import './app/globals.css'
 import {createRoot} from 'react-dom/client'
 import Home from './app/page'
 createRoot(document.getElementById('root')).render(<Home/>)`,resolveDir:process.cwd(),loader:'tsx'},
 outfile:'dist/weather.js',bundle:true,jsx:'automatic',minify:true,target:'es2022',
 define:{'process.env.NODE_ENV':'"production"'},
 plugins:[{name:'pages-assets',setup(b){
  b.onResolve({filter:/^\/macau\.webp$/},()=>({path:'./macau.webp',external:true}))
 }}]
})
const hash=async name=>createHash('sha256').update(await readFile('dist/'+name)).digest('hex').slice(0,12)
await writeFile('dist/index.html',`<!doctype html>
<html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1,viewport-fit=cover">
<title>澳門氣象站 · Macao Weather</title><meta name="description" content="澳門 17 站及橫琴合作區 7 站觀測地圖、天氣雷達、衛星雲圖、閃電定位、潮汐、水浸監測、空氣質素、天氣預報和警告。資料來自澳門地球物理氣象局。">
<link rel="preconnect" href="https://new-api.smg.gov.mo" crossorigin>
<link rel="preconnect" href="https://www.dsmg.gov.mo" crossorigin>
<link rel="icon" href="./favicon.svg"><link rel="stylesheet" href="./weather.css?v=${await hash('weather.css')}">
<script defer src="./weather.js?v=${await hash('weather.js')}"></script></head>
<body><div id="root">正在讀取澳門氣象資料…</div><noscript>請啟用 JavaScript 查看互動地圖。</noscript></body></html>\n`)
