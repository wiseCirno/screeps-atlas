// Opt-in storage. Only normalized rows for the selected shard, prices and
// the account-wide pagination cursor are eligible for persistence.
const windowMs=37*86400000
export function compact(db,shard,now=Date.now()){
  const rows=Object.fromEntries(Object.entries(db.rows).filter(([,r])=>r.shard===shard&&r.at>=now-windowMs))
  const prices={}
  for(const [type,{at,days}] of Object.entries(db.prices)){
    prices[type]={at,days:Object.fromEntries(Object.entries(days).filter(([d])=>Date.parse(d)>=now-windowMs-7*86400000))}
  }
  return {rows,prices,page:db.page,complete:db.complete,w:db.w}
}
export function archive(key,action,value){
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open('atlas-ledger',1)
    request.onupgradeneeded=()=>request.result.createObjectStore('ledgers')
    request.onerror=()=>reject('cacheError')
    request.onsuccess=()=>{
      const connection=request.result
      const tx=connection.transaction('ledgers',action==='get'?'readonly':'readwrite')
      const store=tx.objectStore('ledgers')
      const task=action==='put'?store.put(value,key):action==='delete'?store.delete(key):store.get(key)
      tx.oncomplete=()=>{connection.close();resolve(task.result)}
      tx.onabort=()=>{connection.close();reject('cacheError')}
    }
  })
}
