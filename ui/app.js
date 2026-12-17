import {languages,setLocale,t,fill} from './i18n.js'
import {$,put,num,stamp} from './common.js'
import {overview,battles,market,production} from './data.js'
import {mount as overviewPage} from './overview.js'
import {mount as battlePage} from './conflicts.js'
import {mount as marketPage} from './market.js'
import {archive,compact} from './archive.js'
import {demo} from './sample.js'

const invoke=window.__TAURI__?.core?.invoke
const media=matchMedia('(prefers-color-scheme: light)')
const stored=key=>localStorage.getItem('atlas.'+key)
const save=(key,value)=>localStorage.setItem('atlas.'+key,value)
const language=Object.keys(languages).find(k=>navigator.language.startsWith(k.split('-')[0]))||'en'
const themes=['system','dark','light']
const pages={overview:overviewPage,conflicts:battlePage,market:marketPage}
const ttl={overview:300000,conflicts:900000,market:300000}
let auth,shards=[],shard='shard0',tab='overview',view,seq=0
let cache=new Map(),db=new Map(),terrain=new Map(),active=new Map()
const profileKey=()=>auth.profile.id+'.'+shard
const scope=()=>profileKey()+'.'+tab
const options=()=>JSON.parse(stored(profileKey())||'{}')
const lang=()=>Object.hasOwn(languages,stored('language'))?stored('language'):language
const theme=()=>themes.includes(stored('theme'))?stored('theme'):'system'
function style(){
  setLocale(lang())
  const root=document.documentElement
  root.dataset.theme=theme()==='system'?(media.matches?'light':'dark'):theme()
  root.style.zoom=Number(stored('scale')||100)/100
  const font=stored('font')
  if(font)root.style.setProperty('--face','"'+CSS.escape(font)+'", var(--body)')
  else root.style.removeProperty('--face')
}
media.onchange=style
function select(parent,items,value,label,change){
  const el=put(parent,'select')
  el.setAttribute('aria-label',label)
  for(const [k,v] of Object.entries(items))el.add(new Option(v,k))
  el.value=value
  if(change)el.onchange=()=>change(el.value)
  return el
}
function header(){
  style()
  $('header').innerHTML='<div class="wrap topline"><div class="brand"><img src="mark.svg" alt="">Screeps Atlas</div><div class="headright" id="tools"></div></div>'
  const tools=$('tools')
  if(auth){
    if(auth.demo)put(tools,'span',t('demo')).id='previewBadge'
    put(tools,'span',auth.profile.name).id='user'
    select(tools,Object.fromEntries(shards.map(s=>[s,s])),shard,t('shard'),s=>{
      shard=s;save('shard.'+auth.profile.id,s);navigate(tab)
    })
  }
  select(tools,languages,lang(),t('language'),v=>{save('language',v);navigate(tab)})
  const themeBtn=put(tools,'button',({dark:'☾',system:'◐',light:'☀'})[theme()]+'  '+t(theme()))
  themeBtn.title=t('theme')
  themeBtn.onclick=()=>{
    const value=themes[(themes.indexOf(theme())+1)%3]
    save('theme',value);style();header()
    if($('theme'))$('theme').value=value
  }
  if(auth){
    const nav=put($('header'),'nav',null,'wrap')
    for(const [i,k] of [...Object.keys(pages),'settings'].entries()){
      const a=put(nav,'a')
      a.href='#'+k
      put(a,'span',k==='settings'?'⚙':'0'+(i+1),'navNum')
      a.append(t(k))
      if(k===tab)a.setAttribute('aria-current','page')
      a.onclick=e=>{e.preventDefault();if(k!==tab)navigate(k)}
    }
  }
  $('footer').replaceChildren()
  put($('footer'),'span','ATLAS  /  0.1.0   ·   '+t('notice'))
  put($('footer'),'span',t('local')+'  /  '+Intl.DateTimeFormat().resolvedOptions().timeZone)
}

document.addEventListener('click',e=>{
  const a=e.target.closest('a[href^="https://screeps.com/"]')
  if(!a||!invoke)return
  e.preventDefault()
  invoke('visit',{url:a.href}).catch(()=>alert(t('unavailable')))
})
const desc=err=>t(['invalid','denied','network','limited','incomplete','unavailable','cacheError'].includes(String(err))?String(err):'unavailable')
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
function connect(){
  $('view').className='wrap connect'
  $('view').innerHTML=fill(`<section class="gate">
    <div class="art"><svg id="sky" viewBox="0 0 420 460" aria-hidden="true"></svg><b>ATLAS / WORLD</b><span>W00 N00　＋　E00 S00</span></div>
    <form id="login"><h1>~tag~</h1><p>~guide~</p>
      <div class="fields"><label for="token">~token~<a target="_blank" rel="noopener noreferrer" href="https://screeps.com/a/#!/account/auth-tokens">~getToken~ ↗</a></label>
      <input type="password" autocomplete="off" id="token" required spellcheck="false" maxlength="2048"></div>
      <div id="loginError" role="status"></div>
      <button id="enter" class="primary">~connect~ →</button>
      <button type="button" id="demo">~preview~</button>
    </form></section>`)
  // An isometric field of cells, generated locally.
  const sky=$('sky')
  let tiles=''
  for(let y=-11;y<=11;y++)for(let x=-11;x<=11;x++){
    const r=Math.hypot(x,y),h=2+Math.round(Math.max(0,60-r*9)*(0.5+0.5*Math.sin(x*2+y)))
    const accent=r<4&&h>19
    const c=accent?'#79eed0':r<6?'#395653':'#222b31'
    tiles+='<g transform="translate('+(210+(x-y)*19)+' '+(256+(x+y)*10-h)+')"><path d="M-18 0L0 9L18 0v'+h+'l-18 9-18-9Z" fill="#10191c" stroke="'+c+'"/><path d="M-18 0L0 -9L18 0 0 9Z" fill="'+(accent?c:'#162022')+'" stroke="'+c+'"/></g>'
  }
  sky.innerHTML=tiles
  $('demo').onclick=()=>start({demo:true,profile:{name:'Sandbox',id:'sample'}},['shard0','shard1','shard2','shard3'])
  $('login').onsubmit=async e=>{
    e.preventDefault()
    const id=++seq
    const field=$('token')
    const token=field.value.trim()
    field.value=''
    $('loginError').textContent=t('loading')+'…'
    for(const el of document.querySelectorAll('#header button,#header select,#login button'))el.disabled=true
    try{
      if(!invoke)throw 'unavailable'
      const account=await invoke('login',{token})
      const info=await invoke('read',{session:account.session,kind:'shards',shard:'shard0',arg:null}).catch(()=>null)
      const names=(info?.shards||[]).map(s=>s.name).filter(n=>/^shard\d+$/.test(n)).sort()
      if(id===seq)start(account,names.length?names:['shard0','shard1','shard2','shard3'])
    }catch(err){
      $('loginError').textContent=desc(err)
      for(const el of document.querySelectorAll('#header button,#header select,#login button'))el.disabled=false
    }
  }
}
function start(account,names){
  auth=account;shards=names
  const last=stored('shard.'+account.profile.id)
  shard=names.includes(last)?last:names[0]
  navigate('overview')
}
async function disconnect(){
  const real=!auth.demo
  auth=null;seq++
  cache.clear();active.clear();db.clear();terrain.clear()
  navigate('overview')
  if(real)await invoke('logout')
}
function preferences(){
  const opt=options()
  $('view').innerHTML=fill(`<div class="intro"><h1>~settings~</h1></div>
    <section id="options">
      <div class="pref"><label>~account~</label><b id="identity"></b><button id="logout">~signout~</button></div>
      <div class="pref" id="themeLine"><label for="theme">~theme~</label></div>
      <div class="pref"><label for="font">~font~<p>~custom~</p></label>
        <input id="font" list="fonts" placeholder="~system~" maxlength="70" autocomplete="off">
        <datalist id="fonts"><option>Segoe UI</option><option>Microsoft YaHei</option><option>Consolas</option><option>Inter</option><option>JetBrains Mono</option><option>Arial</option></datalist></div>
      <div class="pref" id="scaleLine"><label for="scale">~size~</label></div>
      <div class="pref"><label for="remote">~outposts~ · ${shard}<p>~extra~</p></label>
        <input id="remote" placeholder="E1S1, E2S1"></div>
      <div class="pref"><label for="keep">~keep~<p>~keepHint~</p></label><input id="keep" type="checkbox"></div>
      <div class="pref"><label for="jobs">~jobs~</label><input id="jobs" type="checkbox"></div>
      <div id="configButtons"><button class="primary" id="apply">~save~</button><span id="error" role="status"></span></div>
    </section>`)
  $('identity').textContent=auth.profile.name+' · '+t('localOnly')
  $('logout').onclick=disconnect
  select($('themeLine'),Object.fromEntries(themes.map(k=>[k,t(k)])),theme(),t('theme')).id='theme'
  select($('scaleLine'),Object.fromEntries([85,90,100,110,115,125].map(n=>[n,n+'%'])),stored('scale')||100,t('size')).id='scale'
  $('font').value=stored('font')||''
  $('remote').value=(opt.extras||[]).join(', ')
  $('jobs').checked=!!opt.jobs
  $('keep').checked=!!opt.keep
  $('keep').disabled=!!auth.demo
  $('apply').onclick=async()=>{
    const extras=[...new Set($('remote').value.toUpperCase().split(/[,，\s]+/).filter(Boolean))]
    if(extras.length>64||extras.some(x=>!/^[EW]\d{1,3}[NS]\d{1,3}$/.test(x))){
      $('error').textContent=t('invalid');return
    }
    save('theme',$('theme').value);save('font',$('font').value.trim());save('scale',$('scale').value)
    const jobs=$('jobs').checked,keep=$('keep').checked
    const key=profileKey(),id=seq
    save(key,JSON.stringify({extras,jobs,keep}))
    if(!auth.demo&&(keep||opt.keep)){
      try{
        if(!keep)await archive(key,'delete')
        else if(db.has(key))await archive(key,'put',compact(db.get(key),shard))
      }catch{
        save(key,JSON.stringify(opt))
        if(seq===id)$('error').textContent=t('cacheError')
        return
      }
    }
    if(id!==seq)return
    if(String(extras)!==String(opt.extras||[]))invalidate('overview')
    if(jobs!==!!opt.jobs)invalidate('market')
    navigate('overview')
  }
}
function invalidate(name){
  const key=profileKey()+'.'+name
  cache.delete(key);active.delete(key)
}
function navigate(page){
  seq++
  view?.destroy?.();view=null
  tab=page
  header()
  window.scrollTo(0,0)
  if(!auth)return connect()
  $('view').className='wrap '+page
  if(page==='settings')return preferences()
  $('view').innerHTML=fill(`<div class="intro"><h1>~${page}~</h1>
    <div class="toolbar"><span id="status"></span>
    ${page==='overview'?'<select id="scope" aria-label="~room~" hidden></select>':''}
    ${page!=='market'?'<span class="period">◷　~lastDay~</span>':''}
    <button id="refresh" title="~refresh~" aria-label="~refresh~">↻</button></div></div>
    <div id="message" role="status"></div><div id="content" hidden></div>`)
  $('refresh').onclick=()=>update(true)
  update()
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
    }).catch(err=>{saved.error=String(err)}).finally(()=>{
      if(active.get(key)!==work)return
      active.delete(key)
      if(auth===account&&key===scope())update()
    })
  }
  const busy=active.has(key)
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
setInterval(()=>{if(!document.hidden)update()},1500)
document.addEventListener('visibilitychange',()=>{if(!document.hidden)update()})
navigate('overview')
