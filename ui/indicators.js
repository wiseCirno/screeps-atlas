// Price inputs are daily averages or sampled bid/ask midpoints. Aggregation never
// invents intraday ticks, volume or volatility. Dates and week boundaries are UTC.
const day=86400000
const date=at=>new Date(at).toISOString().slice(0,10)
export function priceSeries(row,frame){
  const weekly=frame==='weekK',sampled=frame==='dayK'||frame==='intraday'
  const entries=sampled?(row.samples||[]).map(([at,value])=>[at,value,null]):
    (row.history||[]).map(p=>[Date.parse(p.date),p.price,p.volume])
  const bars=[]
  for(const [at,value,volume] of entries){
    if(!Number.isFinite(at)||!Number.isFinite(value)||value<=0)continue
    const start=weekly?at-((new Date(at).getUTCDay()+6)%7)*day:at
    const stamp=frame==='intraday'?new Date(at).toISOString().slice(0,16).replace('T',' '):date(start)
    const last=bars.at(-1)
    if(!last||last.date!==stamp){
      bars.push({date:stamp,open:value,high:value,low:value,close:value,volume,count:1})
    }else{
      last.high=Math.max(last.high,value);last.low=Math.min(last.low,value)
      last.close=value
      if(volume!=null)last.volume+=volume
      last.count++
    }
  }
  return bars
}
const mean=a=>a.reduce((s,n)=>s+n,0)/a.length
const windowAt=(a,i,n)=>a.slice(Math.max(0,i+1-n),i+1)
const roll=(a,n,fn=mean)=>a.map((_,i)=>fn(windowAt(a,i,n)))
function smooth(values,alpha,seed=values[0]){
  let previous=seed
  return values.map(v=>previous+=alpha*(v-previous))
}
export const ema=(a,n)=>smooth(a,2/(n+1))
const subtract=(a,b)=>a.map((v,i)=>v-b[i])
function strength(a,n){
  const change=a.map((v,i)=>i?v-a[i-1]:0)
  const up=smooth(change.map(v=>Math.max(v,0)),1/n)
  const all=smooth(change.map(Math.abs),1/n)
  return up.map((v,i)=>all[i]?100*v/all[i]:50)
}
export const lowerStudies=['VOL','MACD','RSI','KDJ','BOLL %B','ATR','OBV','WR','CCI','BIAS','ROC']
export const overlays=['MA','EMA','BOLL','none']
export function studies(bars,overlay,study){
  const prices=bars.map(p=>p.close)
  const upper=[],lower=[]
  const line=(name,values,color)=>({name,values,color})
  const gold='#d99a40',blue='#528fe1',purple='#ad74dc'
  if(!prices.length)return {upper,lower}
  let mid,dev
  if(overlay==='BOLL'||study==='BOLL %B'){
    mid=roll(prices,20)
    dev=roll(prices,20,a=>{const m=mean(a);return 2*Math.sqrt(mean(a.map(v=>(v-m)**2)))})
  }
  if(overlay==='BOLL'){
    upper.push(line('MID20',mid,gold),line('UP',mid.map((v,i)=>v+dev[i]),blue),line('DN',subtract(mid,dev),purple))
  }else if(overlay==='MA'||overlay==='EMA'){
    for(const [n,color] of [[5,gold],[10,blue],[20,purple]]){
      upper.push(line(overlay+n,overlay==='MA'?roll(prices,n):ema(prices,n),color))
    }
  }
  let histogram=null
  const stoch=n=>roll(bars,n,part=>{
    const high=Math.max(...part.map(r=>r.high)),low=Math.min(...part.map(r=>r.low))
    return high===low?50:100*(part.at(-1).close-low)/(high-low)
  })
  switch(study){
    case 'MACD':{
      const dif=subtract(ema(prices,12),ema(prices,26)),dea=ema(dif,9)
      lower.push(line('DIF',dif,gold),line('DEA',dea,blue))
      histogram=subtract(dif,dea).map(x=>2*x)
      break
    }
    case 'RSI':
      lower.push(line('RSI6',strength(prices,6),gold),line('RSI14',strength(prices,14),purple))
      break
    case 'KDJ':{
      const k=smooth(stoch(9),1/3,50),d=smooth(k,1/3,50)
      lower.push(line('K',k,gold),line('D',d,blue),line('J',k.map((v,i)=>3*v-2*d[i]),purple))
      break
    }
    case 'BOLL %B':
      lower.push(line('%B20',prices.map((v,i)=>dev[i]?50+50*(v-mid[i])/dev[i]:50),purple))
      break
    case 'WR':
      lower.push(line('W%R14',stoch(14).map(x=>x-100),blue))
      break
    case 'CCI':
      lower.push(line('CCI14',roll(bars.map(p=>(p.high+p.low+p.close)/3),14,a=>{
        const avg=mean(a),deviation=mean(a.map(x=>Math.abs(x-avg)))
        return deviation?(a.at(-1)-avg)/(.015*deviation):0
      }),gold))
      break
    case 'ATR':{
      const tr=bars.map(({high,low},i)=>Math.max(high-low,Math.abs(high-(prices[i-1]??low)),Math.abs(low-(prices[i-1]??high))))
      lower.push(line('ATR14',smooth(tr,1/14),purple))
      break
    }
    case 'OBV':{
      let sum=0
      lower.push(line('OBV',bars.map((r,i)=>sum+=i?Math.sign(r.close-prices[i-1])*r.volume:0),blue))
      break
    }
    case 'BIAS':{
      const base=roll(prices,6)
      lower.push(line('BIAS6 %',prices.map((p,i)=>100*(p/base[i]-1)),gold))
      break
    }
    case 'ROC':
      lower.push(line('ROC10 %',prices.map((p,i)=>i<10?null:100*(p/prices[i-10]-1)),blue))
      break
    case 'VOL':{
      histogram=bars.map(r=>r.volume)
      lower.push(line('MA5',roll(histogram,5),gold))
      break
    }
  }
  return {upper,lower,histogram}
}
