import {memo,useCallback,useEffect,useLayoutEffect,useRef,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {LayoutDashboard,Radar,ArrowLeftRight,Settings2,Sun,Moon,Monitor,PanelLeft,Globe2,
  Minus,Square,X,Eye,EyeOff,ArrowUpRight,ArrowRight,LoaderCircle,RefreshCw,Clock3,
  SwatchBook,Layers,ChevronRight,KeyRound,Orbit,ShieldCheck,AlertCircle} from 'lucide-react'
import {Button} from './components/ui/button'
import {Checkbox} from './components/ui/checkbox'
import {Label} from './components/ui/label'
import {Input} from './components/ui/input'
import {Separator} from './components/ui/separator'
import {Picker,IconButton} from './components/controls.jsx'
import {ExternalLinkGuard} from './components/external-link-guard.jsx'
import {Appearance,Settings,tokenURL} from './preferences.jsx'
import {mountBoard,clearAccount,request,desc,stored,save} from './app.js'
import {languages,t,setLocale} from './i18n.js'
import {modes,defaults,colors,paint,palettes} from './theme.js'
import '@fontsource-variable/dm-sans'
import './app.css'
import './board.css'

const desktop=window.__TAURI__?.window.getCurrentWindow()
const system=matchMedia('(prefers-color-scheme: dark)')
const shardsDefault=['shard0','shard1','shard2','shard3']
const routes={overview:LayoutDashboard,conflicts:Radar,market:ArrowLeftRight}
const modeIcon={system:Monitor,light:Sun,dark:Moon}
const language=Object.keys(languages).find(k=>navigator.language.startsWith(k.split('-')[0]))||'en'
const motion='animate-in fade-in slide-in-from-bottom-1 duration-200'
const preset=()=>{
  try{
    const p=JSON.parse(stored('style2'))
    if(p&&modes.includes(p.mode)&&Object.hasOwn(palettes,p.palette))return p
  }catch{}
  return {...defaults,mode:modes.includes(stored('theme'))?stored('theme'):'system',
    scale:Number(stored('scale')||100),custom:stored('font')?{dark:{font:stored('font')},light:{font:stored('font')}}:{}}
}
function Mark(){
  return <svg viewBox="0 0 32 32" className="logo" aria-hidden="true">
    <path d="M16 2 31 28h-7L16 14 8 28H1Z" fill="currentColor"/>
    <path d="m16 19 5 9H11Z" fill="var(--accent)"/>
  </svg>
}
function Frame({lang,setLang,theme,setTheme,account,collapse,toggle,disabled}){
  const Icon=modeIcon[theme.mode]
  function cycle(){setTheme({...theme,mode:modes[(modes.indexOf(theme.mode)+1)%3]})}
  return <div className="frame" data-tauri-drag-region>
    <div className="brand" data-tauri-drag-region><Mark/>Screeps Atlas</div>
    {account&&<IconButton icon={PanelLeft} aria-pressed={collapse} label={t('collapse')} onClick={toggle}/>}
    <div className="grip" data-tauri-drag-region/>
    {!account&&<Picker name={t('language')} disabled={disabled} value={lang} items={languages} onChange={setLang} icon={Globe2} cls="language"/>}
    <IconButton icon={Icon} label={t('theme')+' · '+t(theme.mode)} onClick={cycle}/>
    {desktop&&<div className="windowTools">
      <IconButton icon={Minus} label={t('minimize')} onClick={()=>desktop.minimize()}/>
      <IconButton icon={Square} label={t('maximize')} onClick={()=>desktop.toggleMaximize()}/>
      <IconButton icon={X} cls="closeWindow" label={t('close')} onClick={()=>desktop.close()}/>
    </div>}
  </div>
}

const Field=memo(function Field(){
  const tiles=[]
  for(let d=0;d<=28;d++)for(let x=0;x<=14;x++){
    const y=d-x
    if(y<0||y>14)continue
    const dist=Math.hypot(x-7,y-7),a=x-7,b=y-7
    const peak=Math.max(0,1-Math.hypot(a+1,b)/5)
    const tall=peak>.2&&(a*a+b*b)%3!==0
    const h=Math.round(4+Math.max(0,8-dist)*1.8+(tall?92*peak:8*peak))
    const main=dist<1.5||dist===3||dist===5
    tiles.push(<g key={x+'-'+y} transform={'translate('+(360+(x-y)*22)+' '+(377+(x+y-14)*11-h)+')'}
       className={main?'beacon':tall?'spire':'stone'} style={{'--lag':-(x+y)*.32+'s'}}>
      <path d={'M-21 0 0 10.5 21 0v'+h+'L0 '+(10.5+h)+' -21 '+h+'Z'}/>
      <path d={'M0 10.5 21 0v'+h+'L0 '+(10.5+h)+'Z'} opacity=".72" className="side"/>
      <path d="M-21 0 0 -10.5 21 0 0 10.5Z" className="cap"/>
    </g>)
  }
  return <div className="land" aria-hidden="true">
    <div className="survey"><Orbit size={15}/> ATLAS　/　WORLD</div>
    <svg viewBox="0 0 720 700" className="terrainArt">
      <g className="orbits">{[150,250,350].map(n=><ellipse key={n} cx="360" cy="380" rx={n} ry={n*.5}/>)}
        <path d="M12 202 708 550M12 550 708 202"/></g>
      {tiles}
      <path className="signal" d="M360 265 V152 h21"/>
      <circle fill="var(--accent)" cx="360" cy="152" r="4"/><text x="390" y="156">E0 S0</text>
      <g className="pluses"><path d="M108 185h16m-8-8v16M594 522h16m-8-8v16M596 185h16m-8-8v16M108 522h16m-8-8v16"/></g>
    </svg>
    <span className="legendArt">W0 N0　/　E0 S0</span>
  </div>
})
function Connect({begin,wait,error,previous,onRestore,onForget}){
  const field=useRef(null)
  const [show,toggle]=useState(false)
  const [remember,setRemember]=useState(stored('remember')!=='off')
  function submit(e){
    e.preventDefault()
    const token=field.current.value.trim()
    field.current.value=''
    begin({token,remember})
  }
  return <div className="connectPane">
    <Field/>
    <div className="authPanel"><form className={'gate '+motion} onSubmit={submit}>
      <div className="markTile"><Mark/></div>
      <h1>{t('tag')}</h1><p>{t('guide')}</p>
      <div className="tokenLine">
        <Label htmlFor="token">{t('token')}</Label>
        <a href={tokenURL} target="_blank" rel="noreferrer" className="textLink">{t('getToken')}<ArrowUpRight size={14}/></a>
      </div>
      <div className="password">
        <KeyRound size={16}/>
        <Input type={show?'text':'password'} id="token" ref={field} required disabled={wait} autoCapitalize="off" autoComplete="off" maxLength={2048} spellCheck={false} placeholder={t("pasteToken")}/>
        <IconButton label={t(show?'hide':'show')} icon={show?EyeOff:Eye} onClick={()=>toggle(!show)}/>
      </div>
      <Label className="remember" title={t('rememberHint')}><Checkbox checked={remember} onCheckedChange={setRemember} disabled={wait}/>{t('remember')}</Label>
      {error&&<div className="authError" role="alert">{previous&&t('restoreFailed')} {desc(error)}</div>}
      {previous&&!wait&&<div className="retry"><Button type="button" variant="outline" onClick={onRestore}>{t('retry')}</Button><Button type="button" variant="ghost" onClick={onForget}>{t('forget')}</Button></div>}
      <Button type="submit" className="cta" disabled={wait}>{wait?<><LoaderCircle className="animate-spin"/>{t(wait==='restore'?'restoring':'loading')}</>:<>{t('connect')}<ArrowRight/></>}</Button>
      <Button type="button" className="sample" variant="ghost" disabled={wait} onClick={()=>begin({demo:true})}>{t('preview')}<ChevronRight/></Button>
    </form><span className="notice"><ShieldCheck size={14}/> {t('notice')} · v{__VERSION__}</span></div>
  </div>
}
function Side({user,shards,shard,change,page,go,small}){
  function item(key,Icon,shortcut){
    return <button className="navItem" title={t(key)} key={key} aria-label={t(key)}
      aria-current={page===key?'page':undefined} onClick={()=>go(key)}>
      <Icon size={18}/><span>{t(key)}</span>{shortcut&&<kbd>{shortcut}</kbd>}
    </button>
  }
  return <aside className={small?'rail miniRail':'rail'}>
    <div className="railGroup"><span className="railLabel">{t('workspace')}</span>
      <Picker cls="shardPicker" icon={Layers} items={Object.fromEntries(shards.map(k=>[k,k]))} name={t('shard')} value={shard} onChange={change}/>
    </div>
    <div className="navGroup">{Object.entries(routes).map(([k,Icon],i)=>item(k,Icon,'Ctrl '+(i+1)))}</div>
    <div className="navGroup railBottom">
      {item('appearance',SwatchBook)}
      {item('settings',Settings2,'Ctrl ,')}
      <Separator/>
      <button className="userInfo" title={user.profile.name} onClick={()=>go('settings')}>
        <span className="avatar">{user.profile.name.slice(0,1).toUpperCase()}</span>
        <span><b>{user.profile.name}</b><small><i/>{t(user.demo?'demo':'liveAccount')}</small></span>
      </button>
    </div>
  </aside>
}
function Board({account,page,shard}){
  useLayoutEffect(()=>mountBoard(account,shard,page),[account,shard,page])
  return <div className={'workspace '+page}>
    <div className="intro"><h1>{t(page)}</h1>
      <div className="toolbar"><span id="status"/>
        {page==='overview'&&<select id="scope" aria-label={t('room')} hidden/>}
        {page!=='market'&&<span className="period"><Clock3 size={15}/>{t('lastDay')}</span>}
        <button id="refresh" aria-label={t('refresh')}><RefreshCw size={15}/></button>
      </div>
    </div>
    <div id="message" role="status"/><div id="content" hidden/>
  </div>
}

function Atlas(){
  const [lang,languageChange]=useState(Object.hasOwn(languages,stored('language'))?stored('language'):language)
  const [theme,changeTheme]=useState(preset)
  const [dark,setDark]=useState(system.matches)
  const [user,setUser]=useState(null),[remembered,updateRemember]=useState(false)
  const [shards,setShards]=useState(shardsDefault),[shard,setShard]=useState('shard0')
  const [page,go]=useState('overview'),[small,minimize]=useState(stored('small')==='1')
  const [busy,waiting]=useState(desktop?'restore':false),[error,fail]=useState(''),[previous,retry]=useState(false)
  const [failedURL,linkError]=useState('')
  const surface=useRef(null)
  useLayoutEffect(()=>{if(surface.current)surface.current.scrollTop=0},[user,page,shard])
  const langChanged=v=>{save('language',v);languageChange(v)}
  const setRemember=v=>{save('remember',v?'on':'off');updateRemember(v)}
  const toggle=()=>{save('small',small?'0':'1');minimize(!small)}
  const values=colors(theme,dark)
  setLocale(lang)
  useLayoutEffect(()=>{paint(theme,values);save('style2',JSON.stringify(theme))},[theme,dark])
  useEffect(()=>{
    const listener=e=>setDark(e.matches)
    system.addEventListener('change',listener)
    if(desktop)requestAnimationFrame(()=>desktop.show())
    return ()=>system.removeEventListener('change',listener)
  },[])
  useEffect(()=>{
    function shortcut(e){
      if(!user||!e.ctrlKey||e.altKey||e.metaKey)return
      const next=({'1':'overview','2':'conflicts','3':'market',',':'settings'})[e.key]
      if(next){e.preventDefault();go(next)}
    }
    window.addEventListener('keydown',shortcut)
    return ()=>window.removeEventListener('keydown',shortcut)
  },[user])
  async function begin({demo,token,remember,restore=false}){
    fail('');waiting(restore?'restore':'login')
    try{
      const account=demo?{demo:true,profile:{name:'Sandbox',id:'sample'}}:restore?
        await request('restore'):await request('login',{token,remember})
      if(!account){retry(false);return}
      if(!demo){setRemember(account.remember);retry(false)}
      const info=demo?null:await request('read',{session:account.session,kind:'shards',shard:'shard0',arg:null}).catch(()=>null)
      const valid=(info?.shards||[]).map(s=>s.name).filter(n=>/^shard\d+$/.test(n)).sort()
      const list=valid.length?valid:shardsDefault
      const last=stored('shard.'+account.profile.id)
      setShards(list);setShard(list.includes(last)?last:list[0]);go('overview');setUser(account)
    }catch(err){fail(String(err));if(restore)retry(true)}
    finally{waiting(false)}
  }
  useEffect(()=>{if(desktop)begin({restore:true})},[])
  async function forget(){
    if(!user?.demo){await request('logout');updateRemember(false)}
    clearAccount();setUser(null);fail('');if(!user?.demo)retry(false);go('overview');linkError('')
  }
  function change(s){save('shard.'+user.profile.id,s);setShard(s)}
  const onFailure=useCallback(url=>linkError(url),[])
  return <>
    <ExternalLinkGuard onFailure={onFailure}/>
    <Frame lang={lang} setLang={langChanged} theme={theme} setTheme={changeTheme} account={user} collapse={small} toggle={toggle} disabled={!!busy}/>
    {failedURL&&<div className="linkError" role="alert"><AlertCircle size={16}/><span>{t('browser')}<br/><code>{failedURL}</code></span><IconButton icon={X} label={t('close')} onClick={()=>linkError('')}/></div>}
    {!user?<Connect begin={begin} wait={busy} error={error} previous={previous} onRestore={()=>begin({restore:true})} onForget={()=>forget().catch(err=>fail(String(err)))}/>:
    <div className="shell">
      <Side user={user} shards={shards} shard={shard} change={change} page={page} go={go} small={small}/>
      <main ref={surface} className="surface" data-ui-scroll-container="">
        <div key={page+shard} className={'canvas '+motion}>
          {page==='appearance'?<Appearance theme={theme} values={values} change={changeTheme}/>:
            page==='settings'?<Settings account={user} shard={shard} lang={lang} setLang={langChanged} onLogout={forget} remembered={remembered} setRemembered={setRemember} connecting={!!busy}/>:
            <Board key={lang} account={user} page={page} shard={shard}/>}
        </div>
      </main>
    </div>}
  </>
}
createRoot(document.getElementById('root')).render(<Atlas/>)
