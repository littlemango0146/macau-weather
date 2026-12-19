import test from 'node:test'
import assert from 'node:assert/strict'
import {airData,airTrend,airOutlook,grade,levels,waterStations,waterSummary,tideData,tideTurns,tideExtremes,stamp,fresh,minute,hour} from '../lib/life.ts'
import {parseAll} from '../lib/weather.ts'

const now=Date.parse('2026-12-31T16:10Z')
test('timestamps use Macao time and reject invalid days and missing-value dates',()=>{
 assert.equal(stamp('2027/01/01 00:10'),now)
 assert.equal(stamp('2027-01-01T00:10:00'),now)
 for(const t of [null,'','2027-02-29 12:00','0001-01-01T00:00:00','2026-12-31 24:00','2027-01-01 00:61'])assert.ok(Number.isNaN(stamp(t)))
 assert.equal(fresh(now+minute,now,15*minute),false)
})
test('water summaries count zero, reject missing or future data, and ignore delayed peaks',()=>{
 function row(slug,waterLevel,recordDateTime='2027-01-01T00:10:00',waterLevelUnit='m'){
  return {slug,name:slug,categoryId:'2',recordDateTime,waterLevel,waterLevelUnit}
 }
 const data={ftgms:{stations:[
  row('A','0'),row('B','0.12','2026-12-31T23:55:00'),row('C','1.2','2026-12-31T23:54:00'),
  row('D','---'),row('E','0.9','0001-01-01T00:00:00'),row('F','0.9','2027-01-01T00:11:00'),
  row('G','2',undefined,'cm'),row('H',0.12),row('I',null),row('J',' '),row('K','-99')
 ]}}
 const rows=waterStations(data,now)
 assert.deepEqual(rows.map(r=>r.state),['有效','有效','延遲','缺測','缺測','缺測','缺測','有效','缺測','缺測','缺測'])
 const {max,valid,top}=waterSummary(rows)
 assert.equal(valid,3)
 assert.equal(max,.12)
 assert.deepEqual(top.map(r=>r.code),['B','H'])
 assert.equal(waterSummary([rows[0]]).max,0)
 assert.equal(waterSummary(rows.filter(r=>r.state!=='有效')).max,null)
 assert.equal(waterSummary(waterStations(null,now)).valid,0)
})
test('tide observations stay separate from predictions and sun/moon times use local dates',()=>{
 const p=(timestamp,value)=>({timestamp,value})
 const t=tideData({tide:{today:{date:'2027-01-01',sunriseTime:'6:59',moonriseTime:'---'},
  data:[{stationCode:'OTHER',unit:'米',timeSeries:[p('2027-01-01 00:00','2')]},
   {stationCode:'SDV',unit:'米',timeSeries:[p('2027-01-01 00:10','-0.1'),p('2027-01-01 00:05','---')]}],
  forecastData:[p('2027-01-01 00:10','1.6'),p('2027-01-01 00:00',0),p('2027-01-01 00:10','1.7')]}})
 assert.deepEqual(t.actual,[{t:now,v:-.1}])
 assert.deepEqual(t.forecast,[{t:now-10*minute,v:0},{t:now,v:1.7}])
 assert.equal(t.sky[0].rise,'06:59')
 assert.equal(t.sky[0].moonrise,'—')
})
test('tide turns resolve rounded plateaus across midnight without inventing extrema across gaps',()=>{
 const start=now-10*minute
 const p=(offset,v)=>({t:start+offset*minute,v})
 const points=[p(-60,1),p(0,2),p(4,2),p(60,1.5),p(120,1),p(180,1.5),p(300,1),p(360,2)]
 assert.deepEqual(tideTurns(points),[{...p(4,2),type:'高潮'},{...p(120,1),type:'低潮'}])
 assert.deepEqual(tideTurns([]),[])
})
test('Macao AQI thresholds, station codes and missing pollutants are preserved',()=>{
 assert.deepEqual(levels,['良好','普通','不良','非常不良','嚴重','有害'])
 assert.deepEqual([null,-1,0,50,51,100,101,200,201,300,301,400,401,500,501].map(grade),[-1,-1,0,0,1,1,2,2,3,3,4,4,5,5,-1])
 const a=airData({hourlyIndex:{updatedAt:'2020-01-01 00:00',hos:[
  {code:'tg',stationName:'大潭山',realTimeIndex:'0',pm25:0,pm10:'---',no2:16.5,so2:'',co:'0.7'},
  {code:'CD',stationName:'石排灣',realTimeIndex:null}
 ]}})
 assert.equal(fresh(a.time,now,90*minute),false)
 assert.deepEqual(a.stations[0],{code:'TG',name:'大潭山',index:0,values:[0,null,16.5,null,null,.7]})
 assert.equal(a.stations[1].index,null)
})
test('AQI chart shows only the selected station and preceding 24 hours',()=>{
 const raw={hoHistory:{list:[{code:'TG',values:[
  {time:'2026-12-31 00:00',value:23},{time:'2027-01-01 01:00',value:21},
  {time:'2026-12-31 23:00',value:0},{time:'2027-01-01 00:00',value:'--'}
 ]}]}}
 assert.deepEqual(airTrend(raw,'TG',now),[{t:now-hour-10*minute,v:0}])
 assert.deepEqual(airTrend(raw,'CD',now),[])
})
test('a previous issue cannot label a forecast for today as tomorrow',()=>{
 const part=(description,day)=>({description,hoList:[{label:'路邊',updatedAt:day+' 00:00',forecastIndexRange:'20-40',forecastIndexDescription:'良好'}]})
 const raw={hos:{updatedAt:'2026-12-31 17:30',today:part('今晚','2026-12-31'),tomorrow:part('明日','2027-01-01')}}
 assert.deepEqual(airOutlook(raw,'2026-12-31').map(p=>p.part),['今晚','明日'])
 const outlook=airOutlook(raw,'2027-01-01')
 assert.equal(outlook.length,1)
 assert.equal(outlook[0].part,'')
 assert.equal(outlook[0].day,'2027-01-01')
 assert.deepEqual(airOutlook(raw,'2027-01-02'),[])
})
test('the UV index retains nighttime zero and its own observation time',()=>{
 const raw={c_actualweather:{feed:{Custom:[{WeatherReport:[{station:[{$:{code:'TG'},Temperature:[{dValue:['16']}],RecordTime:['2027-01-01 00:10']}]}]}]}}}
 assert.equal(parseAll(raw).uv.index,null)
 raw.c_actualUVI={feed:{Custom:[{ActualUVBReport:[{RecordTime:['2026/12/31 23:45'],'UV-Index':[{Value:['0']}]}]}]}}
 assert.deepEqual(parseAll(raw).uv,{index:0,time:'2026-12-31 23:45'})
})

test('daily tide extrema consider midnight, prefer a precise turn and skip incomplete days',()=>{
 const start=now-10*minute
 const day=Array.from({length:25},(_,i)=>({t:start+i*hour,v:i===24?7:i===0?4:i===8?1:2}))
 const low={t:start+8*hour+minute,v:1}
 day.splice(9,0,low)
 assert.deepEqual(tideExtremes(day,start),[day[0],low])
 assert.deepEqual(tideExtremes(day.slice(0,12),start),[])
 assert.deepEqual(tideExtremes(day.filter((_,i)=>i!==4),start),[])
 assert.deepEqual(tideExtremes([],start),[])
})
