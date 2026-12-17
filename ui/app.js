import {t} from './i18n.js'
import {num} from './common.js'
import {Snapshots,lifetime} from './snapshots.js'
import {overview,market,production,sharedMap} from './data.js'
import {createFeed,retainQuotes,mergeDetail} from './market-feed.js'
import {quoteIndex} from './quotes.js'
import {archive,compact,snapshotStore} from './archive.js'
import {demo} from './sample.js'

const invoke=window.__TAURI__?.core?.invoke
export const stored=key=>localStorage.getItem('atlas.'+key)
export const save=(key,value)=>localStorage.setItem('atlas.'+key,value)
let auth,feed
const cache=new Snapshots(),db=new Map(),terrain=new Map()
export function retention(user){return lifetime(stored('minutes.'+user.profile.id))}
function policy(user,force=false){
  const minutes=retention(user)
  return {minutes,force,persist:!!minutes&&!user.demo&&stored('remember')==='on'}
}
export async function configureCache(user,minutes){
  if(!minutes){stopMarket();await cache.forget(user.profile.id+'.')}
  save('minutes.'+user.profile.id,String(minutes))
}
export async function forgetViews(user){
  stopMarket()
  if(user&&!user.demo)await cache.forget(user.profile.id+'.')
}
export function firstOwnedShard(names,overview){
  return names.find(s=>overview?.shards?.[s]?.rooms?.length>0)??names[0]
}
export async function shardNames(account){
  const key=account.profile.id+'.shards'
  const data=await cache.read(key,policy(account),async()=>{
    const result=await request('read',{session:account.session,kind:'shards',shard:'shard0',arg:null})
    const names=(result?.shards||[]).map(s=>s.name).filter(n=>/^shard\d+$/.test(n)).sort()
    if(!names.length)throw 'incomplete'
    const rooms=await request('read',{session:account.session,kind:'overview',shard:names[0],arg:null}).catch(()=>null)
    if(rooms)account.initialOverview={at:Date.now(),rooms}
    return {at:Date.now(),names,first:rooms?firstOwnedShard(names,rooms):null,badge:account.profile.badge}
  }).catch(()=>cache.slot(key).data)
  account.first=data?.first
  // Older snapshots contain only shard names. Reuse existing room data offline.
  if(!account.first&&data?.names&&policy(account).persist){
    for(const name of data.names){
      const saved=await snapshotStore(account.profile.id+'.'+name+'.overview','get').catch(()=>null)
      if(saved?.rooms?.some(r=>r.home)){account.first=name;break}
    }
  }
  account.profile.badge??=data?.badge
  return data?.names||[]
}
export const request=(cmd,args)=>invoke?invoke(cmd,args):Promise.reject('unavailable')
export const desc=err=>t(['invalid','denied','network','limited','incomplete','unavailable','cacheError','vault','browser'].includes(String(err))?String(err):'unavailable')
function gateway(account,s){
  const call=async(kind,arg=null)=>{
    if(auth!==account)throw 'cancelled'
    if(kind==='overview'&&account.initialOverview){
      const initial=account.initialOverview
      delete account.initialOverview
      if(Date.now()-initial.at<60000)return initial.rooms
    }
    const response=await invoke('read',{session:account.session,shard:s,kind,arg})
    if(auth!==account)throw 'cancelled'
    return response
  }
  call.shard=s
  return call
}
export function clearAccount(){
  auth=null
  stopMarket()
  cache.slots.clear();db.clear();terrain.clear()
}
export async function saveOptions(user,s,opt){
  const key=user.profile.id+'.'+s
  const prev=JSON.parse(stored(key)||'{}')
  save(key,JSON.stringify(opt))
  try{
    if(!user.demo){
      if(!opt.keep&&prev.keep)await archive(key,'delete')
      else if(opt.keep&&db.has(key))await archive(key,'put',compact(db.get(key),s))
    }
  }catch(e){
    save(key,JSON.stringify(prev));throw e
  }
  if(String(opt.extras)!==String(prev.extras||[]))await cache.drop(key+'.overview')
  if(opt.jobs!==!!prev.jobs||(!opt.keep&&prev.keep))await cache.drop(key+'.market')
}

export function mountBoard(user,shard,page,notify){
  if(feed&&feed.shard!==shard)stopMarket()
  auth=user
  const key=user.profile.id+'.'+shard
  const opt=JSON.parse(stored(key)||'{}')
  const section=page==='territories'?'conflicts':page
  const view=key+'.'+section
  let alive=true,last
  const display=()=>{
    if(!alive||auth!==user)return
    const slot=cache.slot(view)
    const next={homes:page==='quotes'?cache.slot(key+'.overview').data?.rooms:null,plans:user.demo||opt.jobs,snapshot:slot.data,busy:!!slot.pending,progress:slot.progress,error:slot.error}
    if(!last||Object.keys(next).some(k=>next[k]!==last[k]))notify(last=next)
  }
  const sync=force=>{
    if(!alive||auth!==user)return
    const slot=cache.slot(view)
    if(!slot.pending){
      const config={...policy(user,force),loaded:display}
      if(section==='overview')config.valid=data=>String(data.extras||[])===String(opt.extras||[])
      if(section==='market')config.valid=data=>!!data.jobs===!!opt.jobs
      cache.read(view,config,record=>load(record,user,shard,section,opt,force)).then(display,display)
    }
    display()
  }
  const onVisible=()=>{if(!document.hidden)sync(false)}
  const timer=setInterval(onVisible,1500)
  document.addEventListener('visibilitychange',onVisible)
  sync(false)
  // A workspace switch can take us straight to Market without an Overview visit.
  if(page==='quotes'&&!cache.slot(key+'.overview').data){
    const options={...policy(user),valid:data=>String(data.extras||[])===String(opt.extras||[]),loaded:display}
    cache.read(key+'.overview',options,record=>load(record,user,shard,'overview',opt,false)).then(display,display)
  }
  return {
    refresh:()=>sync(true),
    destroy(){
      alive=false
      clearInterval(timer)
      document.removeEventListener('visibilitychange',onVisible)
    }
  }
}
async function load(record,account,s,page,opt,force){
  const call=gateway(account,s)
  const progress=(n,total)=>{record.progress=num(n)+(total?' / '+num(total):'')}
  const key=account.profile.id+'.'+s
  if(account.demo)return demo(page,s)
  const scan=target=>sharedMap()(call,account.profile.id,(done,total)=>{
    progress(done,total)
    target.progress=record.progress
  })
  if(page==='conflicts')return scan(record)
  if(page==='quotes')return {...retainQuotes(await quoteIndex(call),record.data),force}
  if(page==='overview'){
    if(!terrain.has(key))terrain.set(key,{})
    const map=()=>cache.read(key+'.conflicts',policy(account,force),scan)
    const result=await overview(call,opt.extras,terrain.get(key),map,progress)
    return {...result,extras:opt.extras||[]}
  }
  if(!db.has(key)){
    const prior=opt.keep?await archive(key,'get'):null
    if(auth!==account)throw 'cancelled'
    db.set(key,prior||{rows:{},prices:{}})
  }
  const result=await market(call,db.get(key),progress,force?0:(retention(account)||60)*60000)
  if(auth===account&&JSON.parse(stored(key)||'{}').keep){
    await archive(key,'put',compact(db.get(key),s)).catch(()=>{record.error='cacheError'})
  }
  if(opt.jobs)result.plans=await production(call).catch(()=>null)
  return {...result,jobs:!!opt.jobs}
}

export function stopMarket(){
  feed?.stop()
  feed=null
}
export function followMarket(user,shard,priority){
  if(user.demo||auth!==user)return
  const key=user.profile.id+'.'+shard+'.quotes'
  const slot=cache.slot(key)
  if(!slot.data)return
  if(!feed||feed.slot!==slot){
    stopMarket()
    const quotaKey='quotas.'+user.profile.id
    const valid=()=>auth===user&&cache.slots.get(key)===slot
    const runner=createFeed({
      read:gateway(user,shard),
      get:()=>valid()&&{data:slot.data,busy:!!slot.pending,ttl:(retention(user)||60)*60000},
      due:JSON.parse(stored(quotaKey)||'{}'),
      saveDue:d=>save(quotaKey,JSON.stringify(d)),
      async commit(kind,type,data,time){
        if(!valid())return
        slot.data={...slot.data,rows:slot.data.rows.map(r=>r.type===type?mergeDetail(r,kind,data,time):r)}
        if(policy(user).persist)await snapshotStore(key,'put',slot.data).catch(()=>{slot.error='cacheError'})
      }
    })
    feed={...runner,slot,shard}
  }
  feed.prioritize(priority)
  return feed
}
