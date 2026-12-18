import {snapshotStore} from './archive.js'
export const lifetimes=[0,15,30,60,120,360,720,1440]
export const lifetime=value=>value!=null&&lifetimes.includes(Number(value))?Number(value):60
const fresh=(data,minutes,now)=>data&&Number.isFinite(data.at)&&data.at<=now&&now-data.at<(minutes||60)*60000

// A slot belongs to one account, shard and dashboard. Only completed data is
// serialized. In-flight promises, authentication and errors remain in memory.
export class Snapshots{
  constructor(store=snapshotStore){
    this.store=store
    this.slots=new Map()
  }
  slot(key){
    if(!this.slots.has(key))this.slots.set(key,{})
    return this.slots.get(key)
  }
  async drop(key){
    this.slots.delete(key)
    await this.store(key,'delete')
  }
  async forget(prefix){
    for(const key of this.slots.keys())if(key.startsWith(prefix))this.slots.delete(key)
    await this.store(prefix,'purge')
  }
  read(key,{minutes,persist,force=false,loaded,restore,valid=()=>true},fetch){
    const s=this.slot(key)
    if(s.pending)return s.pending
    const current=()=>this.slots.get(key)===s
    const reusable=()=>!force&&fresh(s.data,minutes,Date.now())&&valid(s.data)
    if(reusable())return Promise.resolve(s.data)
    if(!force&&s.retry>Date.now())return s.data?Promise.resolve(s.data):Promise.reject(s.error)
    const obtain=async()=>{
      s.progress='';s.error=''
      if(!s.opened){
        s.opened=true
        if(persist||restore){
          let data=persist?await this.store(key,'get').catch(()=>{s.error='cacheError'}):null
          if(restore)data=await restore(data).catch(()=>{s.error='cacheError';return data})
          if(!current())throw 'cancelled'
          if(data&&Number.isFinite(data.at)){
            s.data=data
            if(reusable())return data
            loaded?.()
          }
        }
      }
      try{
        const data=await fetch(s)
        if(!current())throw 'cancelled'
        s.data=data;s.preview=null;s.retry=0
        if(persist)await this.store(key,'put',data).catch(()=>{s.error='cacheError'})
        return data
      }catch(err){
        s.error=err?.message||String(err)
        s.retry=Date.now()+60000
        throw err
      }
    }
    s.pending=obtain().finally(()=>{s.pending=null})
    return s.pending
  }
}
