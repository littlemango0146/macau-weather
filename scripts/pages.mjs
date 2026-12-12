import {build} from 'esbuild'
import {cp,readFile,writeFile,rm} from 'node:fs/promises'
import {createHash} from 'node:crypto'
await rm('dist',{recursive:true,force:true})
await cp('public','dist',{recursive:true})
const [all,hours]=await Promise.all(['all','hours'].map(async name=>JSON.parse(await readFile('public/data/'+name+'.json','utf8'))))
await build({
 stdin:{contents:`import './app/globals.css'
 import {createRoot} from 'react-dom/client'
 import Home from './app/page'
 createRoot(document.getElementById('root')).render(<Home/>)`,resolveDir:process.cwd(),loader:'tsx'},
 outfile:'dist/weather.js',bundle:true,jsx:'automatic',minify:true,target:'es2022',
 define:{'process.env.NODE_ENV':'"production"','process.env.NEXT_PUBLIC_GITHUB_PAGES':'"1"'},
 plugins:[{name:'pages-assets',setup(b){
  b.onLoad({filter:/snapshot\.json$/},()=>({contents:JSON.stringify({all,hours}),loader:'json'}))
  b.onResolve({filter:/^\/macau\.webp$/},()=>({path:'./macau.webp',external:true}))
 }}]
})
const hash=async name=>createHash('sha256').update(await readFile('dist/'+name)).digest('hex').slice(0,12)
await writeFile('dist/index.html',`<!doctype html>
<html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>澳門氣象站 · Macao Weather</title><meta name="description" content="澳門 17 站分區觀測地圖、24 小時曲線、天氣預報和警告。數據來自澳門地球物理氣象局，由 GitHub Actions 定時更新。">
<link rel="icon" href="./favicon.svg"><link rel="stylesheet" href="./weather.css?v=${await hash('weather.css')}">
<script defer src="./weather.js?v=${await hash('weather.js')}"></script></head>
<body><div id="root">正在讀取澳門氣象資料…</div><noscript>請啟用 JavaScript 查看互動地圖。</noscript></body></html>\n`)
