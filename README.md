# 澳門氣象站 · Macao Weather

以繁體中文查看澳門地球物理氣象局的公開觀測和預報。網頁同時支援桌面、手機及深色模式。

[開啟氣象站](https://littlemango0146.github.io/macau-weather/) · [17 站地圖](https://littlemango0146.github.io/macau-weather/#stations) · [網站發佈記錄](https://github.com/littlemango0146/macau-weather/actions/workflows/weather.yml)

## [橫琴粵澳深度合作區](https://littlemango0146.github.io/macau-weather/#stations?area=hengqin)

在分區觀測切換澳門和合作區。合作區直接讀取[氣象局的獨立觀測資料](https://www.dsmg.gov.mo/uploads/weather/zh-MO/hengqinActualWeather.json)，每分鐘查詢一次。橫琴東、橫琴大橋、芒洲濕地公園、二井灣、中心溝、橫琴西及長灣隧道南共七站。澳門大學保留在澳門組別。兩組各有觀測時間，澳門的全澳統計及歷史曲線只使用澳門組別。

雨量「/」代表沒有監測，地圖、表格及 CSV 均保留這個區別。0 mm 是有效零讀數。合作區底圖 lib/hengqin-shapes.json 使用下述 OpenFreeMap 資料和相同授權。

## 氣象簡圖

[查看今日最高氣溫簡圖](https://littlemango0146.github.io/macau-weather/#stations?station=TG&layer=hi)

分區觀測採用灰階氣象簡圖，地圖連結可指定測站和圖層。簡圖保留海岸、大橋和少量主幹道。風速和陣風涵蓋橋樑站，其餘圖層在簡圖中省略只測風的橋樑站。

氣溫圖可切換即時、今日最高、今日最低。最高和最低取自各站當日實測極值，圖上時間為觀測報告時間。簡圖分色界線為 13、18、23、28 °C，供視覺比較，與氣象局警告信號無關。小螢幕的圖例位於地圖下方。

灰階輪廓取自 [OpenFreeMap](https://openfreemap.org/) 供應的 [OpenMapTiles](https://openmaptiles.org/) 向量圖資，© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，依 ODbL 1.0 使用。lib/macao-shapes.json 為簡化幾何資料，採相同授權。底圖使用 Web Mercator 投影。

## 分區觀測與歷史比較

從天氣總覽點選氣溫、濕度、風速、每小時雨量或海平面氣壓，即可在地圖查看相同測站和圖層。網址會跟着選擇變更，可直接分享，例如[大潭山小時雨量](https://littlemango0146.github.io/macau-weather/#stations?station=TG&layer=rain)。

在測站詳情的「過去 24 小時」圖表點選「放大比較」，可保留本站並自選另外兩站，比較 6、12 或 24 小時的走勢。拖動、點按或按左右鍵查看同一時刻的數值。CSV 按所選時段及測站匯出，採澳門時間。逐時雨量每小時一筆，其他曲線每 5 分鐘一筆。沒有資料的位置保留空白。歷史記錄的截止時間可能早於即時讀數。

警告判讀會優先檢查氣象局的取消指令，已取消的公告顯示公告時間，不再計入生效數量。狀態未明時請以氣象局公布為準。

## [天氣分析](https://littlemango0146.github.io/macau-weather/#analysis)

分析頁直接向澳門地球物理氣象局讀取圖集，開啟時及前景每兩分鐘檢查新圖。右上角的測站時間與圖像各自更新。可拖動時間軸、逐張切換、以 0.5、1 或 2 倍速度播放、放大及開啟原圖。

| 圖集 | 可選圖層 | 圖像時段 |
| --- | --- | --- |
| [天氣雷達](https://www.dsmg.gov.mo/api/images/get-images/radarMap) | 120 km、240 km | 通常 10 張，每 6 分鐘一張 |
| [氣象衛星](https://www.dsmg.gov.mo/api/images/get-images/satellite) | 紅外線、可見光 | 通常 10 張，每 30 分鐘一張，可見光夜間有空檔 |
| [閃電定位](https://www.dsmg.gov.mo/api/images/get-images/lightning) | 珠三角、雷達疊加 | 最近 10 張，每張珠三角圖涵蓋 30 分鐘 |
| [預測天氣圖](https://www.dsmg.gov.mo/api/images/get-images/forecast) | 海平面氣壓與降水、近地面風場與降水 | 通常 8 張，每 6 小時一張，預設選取最近的未來有效時間 |

圖像網址與時間依官方清單的檔名配對，畫面以澳門時間顯示。以原圖印刷的時刻、色標和氣象局公告為準。連線失敗時可重新載入圖像，或前往氣象局網站查看。

## [生活氣象](https://littlemango0146.github.io/macau-weather/#life)

首頁四個捷徑顯示雨具提示、最新實測潮位、低窪地區水位和空氣質素指數。手機版在四項實況下方進入。所有時間均為澳門時間。

- [生活指南](https://littlemango0146.github.io/macau-weather/#life) 按所選測站實況和未來六小時全澳預報提供雨具、穿衣及晾曬提示。紫外線和各橋樑風力按原觀測時刻列出。生活提示由本站整理，僅供參考。
- [潮汐日照](https://littlemango0146.github.io/macau-weather/#life?tide) 對照青洲塘實測及天文潮預測，並列出日月時間。高低潮時刻從[氣象局預測序列](https://www.dsmg.gov.mo/uploads/weather/zh-MO/tide.json)的轉折點整理，遇到相同高度優先選用整點以外的時刻。曲線可滑動或用左右鍵查看。
- [水浸監測](https://littlemango0146.github.io/macau-weather/#life?water) 可按內港、半島及路氹篩選[水位站](https://www.dsmg.gov.mo/uploads/weather/zh-MO/ftgms.json)。本站只以最近 15 分鐘的有效讀數計算最高水位。零值只代表該測點，無法據此判斷道路通行情況。
- [空氣質素](https://littlemango0146.github.io/macau-weather/#life?air) 可按站查看[指數及污染物](https://www.dsmg.gov.mo/uploads/weather/zh-MO/hourlyIndex.json)、[過去 24 小時走勢](https://www.dsmg.gov.mo/uploads/weather/zh-MO/hoHistory.json)和[分時段預報](https://www.dsmg.gov.mo/uploads/weather/zh-MO/hos.json)。圖表保留資料空檔。

瀏覽相關頁面時，瀏覽器每 2 分鐘檢查水位，每 5 分鐘檢查潮汐，每 10 分鐘檢查空氣指數及走勢，每 15 分鐘檢查空氣預報。首頁只取摘要所需的資料，切到空氣質素頁才讀取走勢和預報。實際更新時間以氣象局發布為準。

## 即時讀取與網站發佈

開啟網頁後，瀏覽器直接向氣象局查詢綜合天氣、各站即時讀數和逐小時預報。分區歷史曲線及分析圖像在進入對應頁面時才讀取。比較各來源的發布時間，可避免較慢回傳的舊讀數蓋過新觀測。沒有測量的欄位顯示「—」，例如部分即時觀測沒有露點及本站氣壓。

GitHub Actions 僅在推送至 main 或手動發佈時建置網站。發佈內容只有網站程式、底圖、背景與圖示。沒有定時抓取或寫入儲存庫的工作，過往版本的資料仍存在 Git 提交歷史中。測站名稱和位置等固定資訊用於地圖定位。24 小時曲線的原始序列由[氣象局](https://www.dsmg.gov.mo/uploads/weather/zh-MO/awsTimeSeries.json)提供。

在電腦重現 GitHub Pages 版本可執行以下命令。

```sh
npm ci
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

頁面在前景時每分鐘查詢一次氣象站實況，顯示時間採澳門時間 UTC+8。實際觀測時刻以氣象局發布時間為準。「—」表示沒有讀數。觀測與預報只保留在當前網頁的記憶體，重新整理會重新查詢。首次查詢失敗時可重試；開啟期間更新失敗時保留畫面並提示。瀏覽器只會儲存偏好的測站和深色模式。警告狀態未確認時，請直接查閱[澳門地球物理氣象局](https://www.dsmg.gov.mo/)。

- 即時天氣及預報來自 [SMG 綜合資料](https://new-api.smg.gov.mo/weather_v2?selection=allweather&lang=c) 和 [逐小時預報](https://new-api.smg.gov.mo/weather_v2?selection=48detail)，並使用氣象局新版資料作備援。
- 站點經緯度來自[氣象局測站資料](https://www.dsmg.gov.mo/api/station-info/Weather?type=Weather)，觀測曲線來自[氣象局歷史序列](https://www.dsmg.gov.mo/uploads/weather/zh-MO/awsTimeSeries.json)。
- 底圖使用 [OpenFreeMap](https://openfreemap.org/)、[© OpenMapTiles](https://openmaptiles.org/) 及 [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) 的地理資料。地圖顏色分級供比較各站讀數，官方警告請以氣象局公布為準。

### 首頁自動選站

首次開啟時，瀏覽器會向 [GeoJS](https://get.geojs.io/v1/ip/geo.json) 查詢 IP 所在地。GeoJS 會收到連線的公網 IP，網絡出口位置可能與實際位置有差距。點選首頁站名可改用裝置位置（只限當次頁面），或固定澳門測站。固定選站後會記住站號並停止 IP 查詢，直到重新選擇「自動選站（IP 估算）」。

網站在瀏覽器內計算距離，不會把 IP 或座標寫入本機儲存或 GitHub。自動選站會比較澳門及橫琴合作區半徑 6 公里內的測站，略過橋樑、缺少氣溫及超過 35 分鐘的讀數。定位失敗或沒有合適測站時優先顯示大潭山，並在日期下方提示原因。
