import {t} from './i18n.js'
import {$,put,num,stamp} from './common.js'
import {overview,battles,market,production} from './data.js'
import {mount as overviewPage} from './overview.js'
import {mount as battlePage} from './conflicts.js'
import {mount as marketPage} from './market.js'
import {archive,compact} from './archive.js'
import {demo} from './sample.js'

const invoke=window.__TAURI__?.core?.invoke
export const stored=key=>localStorage.getItem('atlas.'+key)
export const save=(key,value)=>localStorage.setItem('atlas.'+key,value)
let auth,shard,tab,view
const cache=new Map(),db=new Map(),terrain=new Map(),active=new Map()
const pages={overview:overviewPage,conflicts:battlePage,market:marketPage}
const ttl={overview:300000,conflicts:900000,market:300000}
const profileKey=()=>auth.profile.id+'.'+shard
const scope=()=>profileKey()+'.'+tab
const options=()=>JSON.parse(stored(profileKey())||'{}')
export const request=(cmd,args)=>invoke?invoke(cmd,args):Promise.reject('unavailable')
export const desc=err=>t(['invalid','denied','network','limited','incomplete','unavailable','cacheError','vault','browser'].includes(String(err))?String(err):'unavailable')
function gateway(account,s){
  const call=async(kind,arg=null)=>{
    if(auth!==account)throw 'cancelled'
    const response=await invoke('read',{session:account.session,shard:s,kind,arg})
    if(auth!==account)throw 'cancelled'
    return response
  }
  call.shard=s
  return call
}
export function clearAccount(){
  auth=null
  cache.clear();db.clear();terrain.clear();active.clear()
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
  const invalidate=key=>{cache.delete(key);active.delete(key)}
  if(String(opt.extras)!==String(prev.extras||[]))invalidate(key+'.overview')
  if(opt.jobs!==!!prev.jobs)invalidate(key+'.market')
}

export function mountBoard(user,s,page){
  auth=user;shard=s;tab=page
  const refresh=$('refresh')
  refresh.onclick=()=>update(true)
  const onVisible=()=>{if(!document.hidden)update()}
  const timer=setInterval(onVisible,1500)
  document.addEventListener('visibilitychange',onVisible)
  update()
  return ()=>{
    clearInterval(timer);document.removeEventListener('visibilitychange',onVisible)
    view?.destroy?.();view=null;tab=''
    refresh.onclick=null
    $('content')?.replaceChildren()
  }
}
async function load(record,account,s,page,opt){
  const call=gateway(account,s)
  const progress=(n,total)=>{record.progress=num(n)+(total?' / '+num(total):'')}
  const key=account.profile.id+'.'+s
  if(account.demo)return demo(page,s)
  if(page==='overview'){
    if(!terrain.has(key))terrain.set(key,{})
    return overview(call,opt.extras,terrain.get(key))
  }
  if(page==='conflicts')return battles(call,progress)
  if(!db.has(key)){
    const prior=opt.keep?await archive(key,'get'):null
    if(auth!==account)throw 'cancelled'
    db.set(key,prior||{rows:{},prices:{}})
  }
  const result=await market(call,db.get(key),progress)
  if(auth===account&&JSON.parse(stored(key)||'{}').keep){
    await archive(key,'put',compact(db.get(key),s)).catch(()=>{record.error='cacheError'})
  }
  if(opt.jobs)result.plans=await production(call).catch(()=>null)
  return result
}
function update(force=false){
  if(!auth||!pages[tab])return
  const key=scope(),page=tab,s=shard,account=auth
  const saved=cache.get(key)||{at:0}
  cache.set(key,saved)
  const now=Date.now()
  const limit=auth.demo?0:page==='conflicts'?600000:page==='market'?240000:60000
  const allowed=now>=(saved.attempt||0)+limit
  if(!active.has(key)&&allowed&&(force||now-(saved.attempt||0)>=ttl[page])){
    saved.attempt=now;saved.error='';saved.progress=''
    const work=load(saved,account,s,page,options())
    active.set(key,work)
    work.then(result=>{
      saved.data=result;saved.at=result.at
    }).catch(err=>{saved.error=err?.message||String(err)}).finally(()=>{
      if(active.get(key)!==work)return
      active.delete(key)
      if(auth===account&&key===scope())update()
    })
  }
  const busy=active.has(key)
  $('refresh').classList.toggle('spinning',busy)
  $('refresh').disabled=busy||!allowed
  $('refresh').title=t('refresh')+(!allowed&&!busy?' · '+Math.ceil((saved.attempt+limit-now)/1000)+'s':'')
  $('message').className=busy?'busy':'error'
  $('message').textContent=busy?t('loading')+'… '+(saved.progress||''):saved.error?desc(saved.error):''
  if(!saved.data)return
  $('status').textContent=(saved.data.tick?'T '+num(saved.data.tick)+'  ·  ':'')+stamp(saved.at,true)
  if(saved.at===view?.seen)return
  const content=$('content')
  content.hidden=false
  const empty=page==='overview'&&!saved.data.rooms.length
  if(empty){
    view?.destroy?.()
    content.innerHTML='<section class="loading">'+t('emptyShard')+'</section>'
    view={seen:saved.at}
    $('scope').hidden=true
  }else{
    if(!view?.render)view=pages[page](s)
    if(page==='overview')$('scope').hidden=false
    view.render(saved.data);view.seen=saved.at
  }
}
