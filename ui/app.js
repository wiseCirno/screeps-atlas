import {t} from './i18n.js'
import {scanActivity} from './activity.js'
import {standings} from './account.js'
import {num} from './common.js'
import {Snapshots,lifetime} from './snapshots.js'
import {overview,market,ledgerView,sharedMap} from './data.js'
import {createFeed,retainQuotes,mergeDetail} from './market-feed.js'
import {quoteIndex} from './quotes.js'
import {archive,compact,snapshotStore,readQuotes,writeQuotes,trimQuote,historyOptions} from './archive.js'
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
  if(!account.profile.badge&&account.session&&data?.names?.length){
    // Credential Manager stores identity only. Prefer the last verified view.
    const shard=data.first||account.first||stored('shard.'+account.profile.id)||data.names[0]
    const cached=policy(account).persist?await snapshotStore(account.profile.id+'.'+shard+'.overview','get').catch(()=>null):null
    account.profile.badge=cached?.account?.badge
    if(!account.profile.badge){
      const profile=await request('read',{session:account.session,kind:'me',shard,arg:null}).catch(()=>null)
      if(profile?.id===account.profile.id&&profile.badge){
        account.profile.badge=profile.badge
        account.initialProfile={at:Date.now(),profile}
      }
    }
  }
  return data?.names||[]
}
export const request=(cmd,args)=>invoke?invoke(cmd,args):Promise.reject('unavailable')
export const desc=err=>t(['invalid','denied','network','limited','incomplete','unavailable','cacheError','vault','browser'].includes(String(err))?String(err):'unavailable')
function gateway(account,s,force=false){
  const call=async(kind,arg=null)=>{
    if(auth!==account)throw 'cancelled'
    if(kind==='me')return cache.read(account.profile.id+'.profile',policy(account,force),async()=>{
      if(!force&&account.initialProfile&&Date.now()-account.initialProfile.at<60000){
        const {profile,at}=account.initialProfile
        delete account.initialProfile
        return {...profile,at}
      }
      delete account.initialProfile
      const profile=await invoke('read',{session:account.session,shard:s,kind,arg})
      if(auth!==account||profile.id!==account.profile.id)throw 'cancelled'
      return {...profile,at:Date.now()}
    })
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
const preferences=key=>historyOptions(JSON.parse(stored(key)||'{}'))
// Entries from 0.2 predate badges. Keep the old view onscreen during its one-time refresh.
const currentMap=data=>!data.owners||data.badgeVersion===1||Object.keys(data.badges||{}).length>0
const currentOverview=data=>!data.account||Object.hasOwn(data.account,'badge')&&data.rooms.every(r=>r.powerStock!=null)
export async function saveOptions(user,s,opt){
  if(user.demo)return
  const key=user.profile.id+'.'+s
  const prev=preferences(key)
  if(opt.quotes!==prev.quotes){
    stopMarket()
    const data=cache.slot(key+'.quotes').data||await readQuotes(key,prev.quotes)||
      await snapshotStore(key+'.quotes','get')
    if(!opt.quotes||data)await writeQuotes(key,data,opt.quotes)
    await cache.drop(key+'.quotes')
  }
  if(opt.ledger!==prev.ledger){
    const prior=db.get(key)||await archive(key,'get')
    if(!opt.ledger)await archive(key,'delete')
    else if(prior){
      const next=compact(prior,s,Date.now(),opt.ledger)
      if(opt.ledger===-1||prev.ledger!==-1&&prev.ledger<opt.ledger){
        next.complete=false;next.page=1;next.at=0
      }
      await archive(key,'put',next)
    }
    db.delete(key)
    await cache.drop(key+'.market')
  }
  save(key,JSON.stringify(opt))
}

function viewOptions(user,shard,section,force,loaded){
  const key=user.profile.id+'.'+shard
  const config={...policy(user,force),loaded}
  const opt=preferences(key)
  if(user.demo)return config
  if(section==='overview')config.valid=currentOverview
  if(section==='conflicts')config.valid=currentMap
  // Upgrades may still have a fresh page snapshot but no dedicated archive.
  const legacy=config.persist?()=>snapshotStore(key+'.'+section,'get'):()=>undefined
  if(section==='quotes'&&opt.quotes){
    config.persist=false
    config.restore=async()=>{
      const saved=await readQuotes(key,opt.quotes)
      if(saved)return saved
      const old=await legacy()
      if(!old||auth!==user)return
      const data={...old,rows:old.rows.map(row=>trimQuote(row,opt.quotes))}
      if(data.rows.length){
        await writeQuotes(key,data,opt.quotes)
        await snapshotStore(key+'.quotes','delete')
      }
      return data
    }
  }
  if(section==='market'&&opt.ledger){
    config.persist=false
    config.restore=async()=>{
      const prior=await archive(key,'get')
      if(auth!==user)throw 'cancelled'
      if(!prior)return legacy()
      const saved=compact(prior,shard,Date.now(),opt.ledger)
      db.set(key,saved)
      // Legacy ledgers have no last-sync time. Show them while revalidating.
      return ledgerView({...saved,at:saved.at||0},shard,opt.ledger)
    }
  }
  return config
}

// Shares the gateway rate limit with every view. Finish at most the current
// column after navigating away, so returning to rankings reuses the result.
export async function readActivity(user,shard,snapshot,metric,retry){
  const key=user.profile.id+'.'+shard+'.activity.'+metric
  const valid=column=>column.source===snapshot.at
  const result=await cache.read(key,{...policy(user,retry),valid},
    ()=>scanActivity(gateway(user,shard),snapshot,metric))
  if(!valid(result))throw cache.slot(key).error||'incomplete'
  return result.values
}

export function mountBoard(user,shard,page,notify){
  if(feed&&feed.shard!==shard)stopMarket()
  auth=user
  const key=user.profile.id+'.'+shard
  const section=page==='territories'?'conflicts':page
  const view=key+'.'+section
  const profileKey=user.profile.id+'.profile',rankKey=user.profile.id+'.ranks'
  const showAccount=user.session!=null&&!user.demo&&(page==='overview'||page==='market')
  let alive=true,last
  const display=()=>{
    if(!alive||auth!==user)return
    const slot=cache.slot(view)
    const next={
      profile:cache.slot(profileKey).data,ranks:cache.slot(rankKey).data,
      homes:page==='quotes'?cache.slot(key+'.overview').data?.rooms:null,
      snapshot:slot.data,busy:!!slot.pending,progress:slot.progress,error:slot.error
    }
    if(!last||Object.keys(next).some(k=>next[k]!==last[k]))notify(last=next)
  }
  const sync=force=>{
    if(!alive||auth!==user)return
    const slot=cache.slot(view)
    if(showAccount){
      const call=gateway(user,shard,force)
      call('me').then(display,display)
      if(page==='overview')cache.read(rankKey,{...policy(user,force),loaded:display},
        ()=>standings(call,user.profile.name)).then(display,display)
    }
    if(!slot.pending){
      const config=viewOptions(user,shard,section,force,display)
      cache.read(view,config,record=>load(record,user,shard,section,force)).then(display,display)
    }
    display()
  }
  const onVisible=()=>{if(!document.hidden)sync(false)}
  const timer=setInterval(onVisible,1500)
  document.addEventListener('visibilitychange',onVisible)
  sync(false)
  // A workspace switch can take us straight to Market without an Overview visit.
  if(page==='quotes'&&!cache.slot(key+'.overview').data){
    const options=viewOptions(user,shard,'overview',false,display)
    cache.read(key+'.overview',options,record=>load(record,user,shard,'overview',false)).then(display,display)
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
async function load(record,account,s,page,force){
  const call=gateway(account,s,force)
  const progress=(n,total)=>{record.progress=num(n)+(total?' / '+num(total):'')}
  const key=account.profile.id+'.'+s
  if(account.demo)return demo(page,s)
  const scan=target=>sharedMap()(call,account.profile.id,(done,total)=>{
    progress(done,total)
    target.progress=record.progress
  })
  if(page==='conflicts')return scan(record)
  if(page==='quotes'){
    const result={...retainQuotes(await quoteIndex(call),record.data),force}
    const days=preferences(key).quotes
    if(days&&auth===account&&cache.slots.get(key+'.quotes')===record){
      await writeQuotes(key,result,days).catch(()=>{record.error='cacheError'})
    }
    return result
  }
  if(page==='overview'){
    if(!terrain.has(key))terrain.set(key,{})
    const map=()=>cache.read(key+'.conflicts',{...policy(account,force),valid:currentMap},scan)
    const result=await overview(call,terrain.get(key),map,progress)
    if(auth===account)publishOverview(account,s,result).catch(()=>{})
    return result
  }
  const days=preferences(key).ledger
  if(!db.has(key))db.set(key,{rows:{},prices:{}})
  const ledger=db.get(key)
  const result=await market(call,ledger,progress,force?0:(retention(account)||60)*60000,days)
  if(days&&auth===account&&db.get(key)===ledger&&days===preferences(key).ledger){
    await archive(key,'put',compact(ledger,s,Date.now(),days)).catch(()=>{record.error='cacheError'})
  }
  return result
}

function publishOverview(user,shard,{at,tick,account,rooms,discoveryFailed,skipped}){
  const data={shard,at,tick,account,partial:!!(discoveryFailed||skipped?.length),
    rooms:rooms.map(({terrain,buildings,history,...room})=>room)}
  return request('mcp_control',{action:'overview',session:user.session,shard,data})
}
export async function syncMcpOverview(user,shard,force){
  const key=user.profile.id+'.'+shard+'.overview'
  const data=await cache.read(key,viewOptions(user,shard,'overview',force),record=>load(record,user,shard,'overview',force))
  if(!data||auth!==user||!await publishOverview(user,shard,data))throw 'cacheError'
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
        const parent=user.profile.id+'.'+shard,days=preferences(parent).quotes
        const row=slot.data.rows.find(r=>r.type===type)
        if(!row)return
        const changed=mergeDetail(row,kind,data,time,days)
        slot.data={...slot.data,rows:slot.data.rows.map(r=>r===row?changed:r)}
        if(days)await writeQuotes(parent,slot.data,days,changed).catch(()=>{slot.error='cacheError'})
        else if(policy(user).persist)await snapshotStore(key,'put',slot.data).catch(()=>{slot.error='cacheError'})
      }
    })
    feed={...runner,slot,shard}
  }
  feed.prioritize(priority)
  return feed
}
