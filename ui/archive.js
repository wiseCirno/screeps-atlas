// Automatic snapshots and explicitly retained histories have separate lifetimes.
const day=86400000
export const retentionDays=[0,37,90,365,-1]
export function historyOptions(raw={}){
  const days=n=>retentionDays.includes(n)?n:0
  return {ledger:days(raw.ledger??(raw.keep?37:0)),quotes:days(raw.quotes)}
}
export const cutoff=(days,now)=>days===-1?-Infinity:now-days*day
export function compact(db,shard,now=Date.now(),days=37){
  const start=cutoff(days,now)
  const rows=Object.fromEntries(Object.entries(db.rows).filter(([,r])=>r.shard===shard&&r.at>=start))
  const prices={}
  for(const [type,price] of Object.entries(db.prices)){
    prices[type]={at:price.at,days:Object.fromEntries(Object.entries(price.days).filter(([d])=>Date.parse(d)>=start-7*day))}
  }
  return {rows,prices,at:db.at,page:db.page,complete:db.complete,w:db.w,missing:db.missing}
}

// The price sampler updates one instrument at a time. Writing by symbol avoids
// rewriting the history of every resource each time a new quote arrives.
export function trimQuote(row,days,now=Date.now()){
  const sampleStart=cutoff(days||90,now),historyStart=cutoff(days||180,now)
  const saved={...row}
  if(row.samples){
    const kept=row.samples.filter(([at])=>at>=sampleStart)
    saved.samples=days?kept:kept.slice(-2304)
  }
  if(row.history)saved.history=row.history.filter(p=>Date.parse(p.date)>=historyStart)
  return saved
}
function bookStore(key,action,value){
  return transaction('atlas-market','instruments',key+'.',action,value)
}
export function writeQuotes(key,data,days,changed){
  if(!days)return bookStore(key,'purge')
  const list=changed?[changed]:data.rows
  const records=list.map(row=>[row.type,trimQuote(row,days)])
  if(!changed)records.push(['@',{at:data.at,width:data.width,types:list.map(r=>r.type)}])
  return bookStore(key,'write',records)
}
export async function readQuotes(key,days,now=Date.now()){
  if(!days)return
  const records=await bookStore(key,'list')
  const meta=records.find(r=>r.types)
  if(!meta||meta.at<cutoff(days,now))return
  const byType=new Map(records.map(r=>[r.type,r]))
  const rows=meta.types.map(type=>byType.get(type)).filter(Boolean).map(row=>trimQuote(row,days,now))
  if(rows.length)return {at:meta.at,width:meta.width,rows}
}
export function archive(key,action,value){
  return transaction('atlas-ledger','ledgers',key,action,value)
}

export function snapshotStore(key,action,value){
  if(typeof indexedDB==='undefined')return Promise.resolve()
  return transaction('atlas-views-v1','snapshots',key,action,value)
}

function transaction(db,table,key,action,value){
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open(db,1)
    request.onupgradeneeded=()=>request.result.createObjectStore(table)
    request.onerror=()=>reject('cacheError')
    request.onsuccess=()=>{
      const connection=request.result
      const tx=connection.transaction(table,action==='get'||action==='list'?'readonly':'readwrite')
      const store=tx.objectStore(table)
      const range=()=>IDBKeyRange.bound(key,key+'\uffff')
      let task
      if(action==='list')task=store.getAll(range())
      else if(action==='write'){
        for(const [suffix,row] of value)store.put(row,key+suffix)
      }else if(action==='purge')task=store.delete(range())
      else if(action==='put')task=store.put(value,key)
      else if(action==='delete')task=store.delete(key)
      else task=store.get(key)
      tx.oncomplete=()=>{connection.close();resolve(task?.result)}
      tx.onabort=()=>{connection.close();reject('cacheError')}
    }
  })
}
