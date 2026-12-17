import {series,combine,roomSnapshot,coordinates,battleRows,rank,normalize,statement,expand,recipes} from './logic.js'
const day=86400000,bin=10800000

export async function overview(call,extras=[],terrain={}){
  const account=await call('me')
  const overview=await call('overview')
  const homes=overview.shards?.[call.shard]?.rooms||[]
  const rooms=[],skipped=[]
  for(const name of new Set([...homes,...extras])){
    const home=homes.includes(name)
    try{
      const {objects}=await call('objects',name)
      const live=roomSnapshot(objects,account.id,home)
      const history=series((await call('history',name)).stats)
      if(!terrain[name]){
        const result=await call('terrain',name).catch(()=>null)
        const raw=result?.terrain?.[0]?.terrain
        if(/^[0-3]{2500}$/.test(raw))terrain[name]=raw
      }
      rooms.push({name,home,history,...live,terrain:terrain[name]})
    }catch(e){
      if(home||e==='limited'||e==='cancelled')throw e
      skipped.push(name)
    }
  }
  const history=rooms.length?combine(rooms):[]
  const {time:tick}=await call('time')
  return {at:Date.now(),tick,account,rooms,history,skipped}
}

export async function battles(call,progress){
  const {width,height}=await call('world')
  const all=coordinates(width,height)
  const rows=[]
  let tick=0
  const start=Date.now()
  for(let i=0;i<all.length;i+=2500){
    const rooms=all.slice(i,i+2500)
    const group=await call('map',rooms)
    rows.push(...battleRows(group,rooms))
    tick=group.gameTime
    progress(Math.min(all.length,i+2500),all.length)
  }
  if(Math.floor(start/bin)!==Math.floor(Date.now()/bin))throw 'incomplete'
  const log=(await call('recent').catch(()=>null))?.pvp?.[call.shard]
  const latest=new Map((log?.rooms||[]).map(r=>[r._id,r.lastPvpTime]))
  for(const row of rows)row.last=latest.get(row.room)||null
  return {width,height,tick:Math.max(tick,log?.time||0),scanned:all.length,at:Date.now(),
    rows:rank(rows),total:rows.reduce((v,r)=>v+r.damage,0)}
}

// Pages are account-wide. Price history, freight and the report are shard-specific.
export async function market(call,db,progress){
  const shard=call.shard
  if(!db.w)db.w=(await call('world')).width
  const known=Object.values(db.rows).reduce((n,row)=>Math.max(row.at,n),0)
  for(let i=0;i<4;i++){
    const n=i===0?0:db.page||1
    const {list,page,hasMore}=await call('ledger',n)
    if(page!==n||!Array.isArray(list))throw 'incomplete'
    const overlap=list.some(row=>Object.hasOwn(db.rows,row._id))||known&&Date.parse(list.at(-1)?.date)<=known
    for(const item of list){
      if(item._id&&Number.isFinite(Date.parse(item.date))&&Number.isFinite(item.change))
        db.rows[item._id]=normalize(item)
    }
    progress(Object.keys(db.rows).length)
    if(!list.length||!hasMore||Date.parse(list.at(-1).date)<Date.now()-37*day){
      db.complete=true
      break
    }
    if(n===0){
      if(overlap&&db.complete)break
      if(!overlap&&known){db.complete=false;db.page=1}
    }else db.page=n+1
  }
  const needs=new Set(['energy'])
  for(const r of Object.values(db.rows)){
    if(r.shard===shard&&r.kind==='market.sell'&&Object.hasOwn(recipes,r.type)){
      for(const input of Object.keys(expand(r.type,1)))needs.add(input)
    }
  }
  let missing=false
  for(const type of needs){
    if(Date.now()-(db.prices[type]?.at||0)<3600000)continue
    try{
      const {stats}=await call('price',type)
      const days=db.prices[type]?.days||{}
      for(const d of stats)if(d.volume>0&&d.avgPrice>0)days[d.date]=d.avgPrice
      db.prices[type]={at:Date.now(),days}
    }catch(e){
      if(e==='cancelled')throw e
      missing=true
      if(e==='limited')break
    }
  }
  return {at:Date.now(),rows:statement(db,shard),partial:!db.complete,missing}
}

export async function production(call){
  let {data}=await call('production')
  if(typeof data==='string'&&data.startsWith('gz:')){
    const bytes=Uint8Array.from(atob(data.slice(3)),c=>c.charCodeAt(0))
    const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
    data=await new Response(stream).json()
  }
  if(!Array.isArray(data))return []
  return data.filter(p=>p&&/^[EW]\d{1,3}[NS]\d{1,3}$/.test(p.room)&&typeof p.product==='string'&&
    Number.isSafeInteger(p.amount)&&p.amount>0&&typeof p.step==='string').slice(0,128)
    .map(({room,product,amount,step})=>({room,amount,product:product.slice(0,48),step:step.slice(0,64)}))
}
