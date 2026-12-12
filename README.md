# 澳門氣象站 · Macao Weather

以繁體中文查看澳門地球物理氣象局的公開觀測和預報。網頁同時支援桌面、手機及深色模式。

## 功能

- **天氣總覽**　選擇測站，查閱氣溫、相對濕度、露點、風向、風速、氣壓和雨量。
- **分區觀測**　開啟 `/#stations` 查看 17 個站點，按地區篩選或點選地圖標記。可切換風速、陣風、氣溫、濕度、小時雨量、累積雨量和氣壓，並匯出含座標的 CSV。
- **測站記錄**　按資料供應情況顯示過去 24 小時的風速、氣溫、濕度、小時雨量或氣壓。陣風圖層配對風速記錄，累積雨量圖層配對每小時雨量。橋樑站只提供風力資料。
- **天氣預報及警告**　提供全澳逐小時及七日預報，列出熱帶氣旋、暴雨、雷暴、強烈季候風及風暴潮的警告狀態。

## 在電腦執行

安裝 Node.js 22.13 或更新版本及 npm。進入專案根目錄，執行以下命令。

```sh
npm ci
npm run dev
```

開啟 [本機首頁](http://localhost:3000) 或 [分區觀測地圖](http://localhost:3000/#stations)。

## 建置和部署

```sh
npm run typecheck
npm run build
npm start
```

專案以 Next.js App Router 執行，無需 API 金鑰。部署時請使用支援 Next.js 伺服器的環境。GitHub Pages 只提供靜態檔案，無法直接執行 `/api/weather` 與 `/api/history`。

## 更新方式和資料來源

頁面在前景時每 5 分鐘查詢一次，顯示時間採澳門時間 UTC+8。實際觀測時刻以氣象局發布時間為準。「—」表示沒有讀數。瀏覽器會保留上次成功查詢的資料。連線失敗且沒有本機記錄時，會標明專案內的舊觀測樣本及時間。警告狀態未確認時，請直接查閱[澳門地球物理氣象局](https://www.dsmg.gov.mo/)。

- 即時天氣及預報來自 [SMG 綜合資料](https://new-api.smg.gov.mo/weather_v2?selection=allweather&lang=c) 和 [逐小時預報](https://new-api.smg.gov.mo/weather_v2?selection=48detail)，並使用氣象局新版資料作備援。
- 站點經緯度來自[氣象局測站資料](https://www.dsmg.gov.mo/api/station-info/Weather?type=Weather)，觀測曲線來自[氣象局歷史序列](https://cdn.dsmg.gov.mo/uploads/weather/zh-MO/awsTimeSeries.json)。
- 底圖使用 [OpenFreeMap](https://openfreemap.org/)、[© OpenMapTiles](https://openmaptiles.org/) 及 [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) 的地理資料。地圖顏色分級供比較各站讀數，官方警告請以氣象局公布為準。
