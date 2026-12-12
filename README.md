# 澳門氣象站 · Macao Weather

以繁體中文查看澳門地球物理氣象局的公開觀測和預報。網頁同時支援桌面、手機及深色模式。

[開啟氣象站](https://littlemango0146.github.io/macau-weather/) · [17 站地圖](https://littlemango0146.github.io/macau-weather/#stations) · [更新記錄](https://github.com/littlemango0146/macau-weather/actions/workflows/weather.yml)

## [天氣分析](https://littlemango0146.github.io/macau-weather/#analysis)

分析頁直接向澳門地球物理氣象局讀取圖集，開啟時及前景每兩分鐘檢查新圖。右上角的測站時間與圖像各自更新。可拖動時間軸、逐張切換、以 0.5、1 或 2 倍速度播放、放大及開啟原圖。

| 圖集 | 可選圖層 | 圖像時段 |
| --- | --- | --- |
| [天氣雷達](https://www.dsmg.gov.mo/api/images/get-images/radarMap) | 120 km、240 km | 通常 10 張，每 6 分鐘一張 |
| [氣象衛星](https://www.dsmg.gov.mo/api/images/get-images/satellite) | 紅外線、可見光 | 通常 10 張，每 30 分鐘一張，可見光夜間有空檔 |
| [閃電定位](https://www.dsmg.gov.mo/api/images/get-images/lightning) | 珠三角、雷達疊加 | 最近 10 張，每張珠三角圖涵蓋 30 分鐘 |
| [預測天氣圖](https://www.dsmg.gov.mo/api/images/get-images/forecast) | 海平面氣壓與降水、近地面風場與降水 | 通常 8 張，每 6 小時一張，預設選取最近的未來有效時間 |

圖像網址與時間依官方清單的檔名配對，畫面以澳門時間顯示。以原圖印刷的時刻、色標和氣象局公告為準。GitHub Actions 在發佈時透過 `node scripts/imagery.mjs` 為每個圖層備存一張原圖到 Pages。來源暫時無法讀取時，顯示備存圖和原本的時刻。備存圖不會逐張寫入 Git 歷史。

## GitHub Pages 及資料存檔

GitHub Actions 每 5 分鐘排程抓取氣象局資料（每小時第 2、7、12 分鐘起，依此類推），也能以 Run workflow 手動執行。實際執行時間可能受 GitHub 排隊和上游發布時間影響。網頁每分鐘檢查 GitHub 主分支的 JSON，連線失敗時改用 Pages 中的副本，不需要個人伺服器或 API 金鑰。觀測超過 35 分鐘會顯示暫存提示，並停止判定警告狀態。請以氣象局最新公布為準。

預設只讀 GitHub。若排程延遲，按「本頁直接查詢氣象局」可在本頁同時查詢氣象局與 GitHub，每分鐘比較觀測時間並顯示較新記錄。按「只讀取 GitHub」會停止直接查詢，重新載入網站也會恢復預設設定。直接查詢不會寫入儲存庫。部分測站即時資料沒有露點及本站氣壓，該時段顯示「—」。警告以綜合報告時間為準，分區觀測更新不會延長警告的有效顯示時間。

| 檔案 | 內容 |
| --- | --- |
| [all.json](public/data/all.json) | 分區觀測、七日預報、天氣概況及警告 |
| [hours.json](public/data/hours.json) | 逐小時預報 |
| [history.json](public/data/history.json) | 各站最近 24 小時曲線 |
| [archive](archive/) | 按澳門日期存放每次取得的新觀測和警告，每行一筆 JSON，按觀測時間去重 |

三個資料檔的版本均由 Git 保存。當氣象局暫時無法連線或回傳不完整資料，抓取程式會嘗試備援來源並保留上一次有效記錄。排程未執行期間可能出現空檔。公開的資料和程式均可在本儲存庫查看。

使用 Node.js 24、curl 和 npm 執行以下命令即可在本機重現 Pages 版本。

```sh
npm ci
npm run collect
npm run pages
python3 -m http.server 8000 --directory dist
```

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

## 獨立 Next.js 伺服器版本

```sh
npm run typecheck
npm run build
npm start
```

此模式可在本機向氣象局查詢。線上 GitHub Pages 版本使用上方的靜態建置及資料更新流程。

## 更新方式和資料來源

頁面在前景時每分鐘查詢一次，顯示時間採澳門時間 UTC+8。實際觀測時刻以氣象局發布時間為準。「—」表示沒有讀數。瀏覽器會保留上次成功查詢的資料。連線失敗且沒有本機記錄時，會標明專案內的舊觀測樣本及時間。警告狀態未確認時，請直接查閱[澳門地球物理氣象局](https://www.dsmg.gov.mo/)。

- 即時天氣及預報來自 [SMG 綜合資料](https://new-api.smg.gov.mo/weather_v2?selection=allweather&lang=c) 和 [逐小時預報](https://new-api.smg.gov.mo/weather_v2?selection=48detail)，並使用氣象局新版資料作備援。
- 站點經緯度來自[氣象局測站資料](https://www.dsmg.gov.mo/api/station-info/Weather?type=Weather)，觀測曲線來自[氣象局歷史序列](https://cdn.dsmg.gov.mo/uploads/weather/zh-MO/awsTimeSeries.json)。
- 底圖使用 [OpenFreeMap](https://openfreemap.org/)、[© OpenMapTiles](https://openmaptiles.org/) 及 [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) 的地理資料。地圖顏色分級供比較各站讀數，官方警告請以氣象局公布為準。
