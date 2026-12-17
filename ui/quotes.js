import {expand,recipes,freight} from './logic.js'

// The index count is not an order count. Non-shard account items may occur twice.
const globalItems=new Set(['pixel','accessKey','cpuUnlock','subscriptionToken'])
const favorites=['energy','oxidant','battery','O','H','X','L','U','Z','K','power','GH2O']
const positive=n=>Number.isFinite(n)&&n>0
export function catalogue(list){
  if(!Array.isArray(list))throw 'incomplete'
  const rows=new Map()
  for(const {_id:type,avgPrice} of list){
    if(typeof type!=='string'||!/^\w{1,48}$/.test(type)||globalItems.has(type))continue
    rows.set(type,{type,reference:positive(avgPrice)?avgPrice:null})
  }
  const priority=type=>favorites.includes(type)?favorites.indexOf(type):100
  return [...rows.values()].sort((a,b)=>priority(a.type)-priority(b.type)||a.type.localeCompare(b.type))
}

export function orderBook(list){
  if(!Array.isArray(list))throw 'incomplete'
  const buy=[],sell=[]
  for(const {type,price,amount,roomName} of list){
    if(!positive(amount)||!positive(price)||!['buy','sell'].includes(type))continue
    const orders=type==='buy'?buy:sell
    orders.push({price,amount,room:roomName})
  }
  buy.sort((a,b)=>b.price-a.price||b.amount-a.amount)
  sell.sort((a,b)=>a.price-b.price||b.amount-a.amount)
  return {buyCount:buy.length,sellCount:sell.length,bid:buy[0]?.price??null,ask:sell[0]?.price??null,
    demand:buy.reduce((n,o)=>n+o.amount,0),supply:sell.reduce((n,o)=>n+o.amount,0),buy,sell:sell.slice(0,5)}
}

export function marketHistory(stats){
  if(!Array.isArray(stats))throw 'incomplete'
  const history=stats.filter(r=>positive(r.avgPrice)&&positive(r.volume)&&/^\d{4}-\d{2}-\d{2}$/.test(r.date))
    .map(({date,volume,avgPrice})=>({date,volume,price:avgPrice})).sort((a,b)=>a.date.localeCompare(b.date)).slice(-15)
  const latest=history.at(-1),before=history.at(-2)
  const numbers=history.map(d=>d.price)
  return {history,latest:latest?.price??null,volume:latest?.volume??null,
    delta:before?100*(latest.price/before.price-1):null,
    hi:numbers.length?Math.max(...numbers):null,lo:numbers.length?Math.min(...numbers):null}
}

// Estimate one sale to an existing bid. Ranked independently, never place an order.
// Raw inputs use the index as an opportunity cost. Crafted products expand to raw inputs.
export function opportunities(rows,homes,width){
  const prices=new Map(rows.map(r=>[r.type,r.reference])),energy=prices.get('energy')
  if(!positive(energy)||!width||!homes.length)return []
  const out=[]
  for(const {type,buy} of rows){
    if(!buy?.length)continue
    const crafted=Object.hasOwn(recipes,type)
    const basis=Object.entries(expand(type,1)).reduce((sum,[k,amount])=>sum+amount*(prices.get(k)??NaN),0)
    if(!positive(basis))continue
    let best
    for(const o of buy){
      if(o.price<=basis||!o.room||homes.some(h=>h.name===o.room))continue
      for(const home of homes){
        if(!home.stock)continue
        const stock=home.stock[type]||0
        const amount=Math.min(o.amount,1000,stock||1000)
        const fee=freight({home:home.name,other:o.room,pays:true,amount},width)
        if(fee==null)continue
        const margin=(o.price-basis)*amount-fee*energy
        if(margin<=0)continue
        const stocked=stock>0&&home.stock.energy>=fee+(type==='energy'?amount:0)
        if(!best||stocked>best.stocked||(stocked===best.stocked&&margin>best.margin)){
          best={type,home:home.name,to:o.room,amount,price:o.price,stock,basis,fee,margin,crafted,stocked}
        }
      }
    }
    if(best)out.push(best)
  }
  return out.sort((a,b)=>Number(b.stocked)-Number(a.stocked)||b.margin-a.margin).slice(0,5)
}

export async function quoteIndex(call){
  const {list}=await call('catalog')
  const {width}=await call('world')
  return {at:Date.now(),rows:catalogue(list),width}
}

export async function quoteDetail(call,type){
  const orders=await call('orderbook',type)
  const book=orderBook(orders.list)
  try{
    const {stats}=await call('price',type)
    return {...book,...marketHistory(stats)}
  }catch(e){
    if(e==='cancelled'||e==='denied')throw e
    return {...book,historyError:String(e)}
  }
}
