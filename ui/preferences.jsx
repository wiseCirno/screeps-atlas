import {MarkGithubIcon} from '@primer/octicons-react'
import notices from '../THIRD_PARTY_NOTICES.txt?raw'
import {useState,useEffect} from 'react'
import {ArrowDown,ArrowUp,LoaderCircle,Check,RotateCcw,LogOut,ArrowUpRight,Palette} from 'lucide-react'
import {FontPicker} from './components/font-picker.jsx'
import {Picker,Row} from './components/controls.jsx'
import {Button} from './components/ui/button'
import {Input} from './components/ui/input'
import {Label} from './components/ui/label'
import {Switch} from './components/ui/switch'
import {Tabs,TabsList,TabsTrigger} from './components/ui/tabs'
import {Separator} from './components/ui/separator'
import {t,languages} from './i18n.js'
import {defaults,palettes,modes,validColor} from './theme.js'
import {historyOptions,retentionDays} from './archive.js'
import {lifetimes} from './snapshots.js'
import {retention,configureCache,forgetViews,saveOptions,stored,save,desc,request} from './app.js'

export const tokenURL='https://screeps.com/a/#!/account/auth-tokens'
function Color({name,value,onChange}){
  const [text,setText]=useState(value)
  useEffect(()=>setText(value),[value])
  return <div className="colorEntry">
    <Label className="swatch" style={{backgroundColor:value}}><Input type="color" aria-label={name} value={value} onChange={e=>onChange(e.target.value)}/></Label>
    <Input spellCheck={false} aria-label={name+' HEX'} maxLength={7} value={text} onFocus={e=>e.target.select()}
      onChange={e=>{const hex=e.target.value;setText(hex);if(validColor(hex))onChange(hex)}}
      onBlur={()=>setText(value)} onKeyDown={e=>{if(e.key==='Enter')e.target.blur()}}/>
  </div>
}
export function Appearance({theme,values,change,lang}){
  const {mode}=values
  const patch=changes=>change({...theme,...changes})
  const tweak=(key,value)=>patch({custom:{...theme.custom,[mode]:{...theme.custom[mode],[key]:value}}})
  return <div className="prefs">
    <h1>{t('appearance')}</h1><p>{t('appearanceHint')}</p>
    <h2>{t('visual')}</h2>
    <Row name={t('mode')} hint={t('modeHint')}>
      <Tabs value={theme.mode} onValueChange={mode=>patch({mode})}>
        <TabsList className="modes" aria-label={t('mode')}>
          {modes.map(m=><TabsTrigger key={m} value={m} className="mode" aria-label={t(m)}>
            <span className={'mini '+m}><i/><i/><i/><i/></span>
            {theme.mode===m&&<span className="tick"><Check size={12}/></span>}
          </TabsTrigger>)}
        </TabsList>
      </Tabs>
    </Row>
    <Row name={t('palette')} hint={t('paletteHint')}>
      <Picker icon={Palette} name={t('palette')} cls="wide" items={Object.fromEntries(Object.keys(palettes).map(k=>[k,k==='Default'?t('defaultTheme'):k]))}
        value={theme.palette} onChange={palette=>patch({palette,custom:{}})}/>
    </Row>
    {['accent','bg','fg'].map(k=><Row key={k} name={t(k)} hint={t(k+'Hint')}>
      <Color name={t(k)} value={values[k]} onChange={v=>tweak(k,v)}/>
    </Row>)}
    <Row name={t('font')} hint={t('custom')}>
      <FontPicker lang={lang} value={values.font} onChange={font=>tweak('font',font)}/>
    </Row>
    <Row name={t('size')}><Picker name={t('size')} items={Object.fromEntries([85,90,100,110,115,125].map(n=>[n,n+'%']))} value={theme.scale} onChange={n=>patch({scale:Number(n)})}/></Row>
    <Row name={t('motion')} hint={t('motionHint')}><Switch aria-label={t('motion')} checked={theme.motion} onCheckedChange={motion=>patch({motion})}/></Row>
    <Button variant="ghost" className="resetBtn" onClick={()=>change(defaults)}><RotateCcw/>{t('reset')}</Button>
  </div>
}
function Trend({redUp}){
  const up=<span key="up"><ArrowUp className={redUp?'':'positive'} aria-hidden="true"/>{t(redUp?'redGain':'greenGain')}</span>
  const down=<span key="down"><ArrowDown className={redUp?'positive':''} aria-hidden="true"/>{t(redUp?'greenLoss':'redLoss')}</span>
  return <span className="trendOption">{!redUp&&document.documentElement.lang.startsWith('zh')?[down,up]:[up,down]}</span>
}
function About(){
  const [status,set]=useState(null)
  async function check(){
    set({pending:true})
    try{set(await request('check_update'))}
    catch(error){set({error:String(error)})}
  }
  return <>
    <h2>{t('about')}</h2>
    <Row name={'Screeps Atlas · v'+__VERSION__} hint={<span role="status">{
      status?.newer?<a className="textLink" href={status.url} target="_blank" rel="noreferrer">{t('newVersion')} v{status.version}<ArrowUpRight size={14}/></a>:
      status?.error?(status.error==='limited'?t('limited'):t('updateFailed')):
      status?.pending?t('checking'):status?t('currentVersion'):t('checkHint')
    }</span>}>
      <div className="aboutActions">
        <Button asChild variant="ghost" size="icon-sm"><a aria-label="GitHub" href="https://github.com/wiseCirno/screeps-atlas" target="_blank" rel="noreferrer"><MarkGithubIcon size={18}/></a></Button>
        <Button variant="outline" size="sm" onClick={check} disabled={status?.pending}>
          {status?.pending&&<LoaderCircle size={14} className="animate-spin"/>}{t('checkUpdate')}
        </Button>
      </div>
    </Row>
  </>
}

export function Settings({options,changeOption,trayError,account,shards,setShard,shard,lang,setLang,onLogout,remembered,setRemembered,connecting}){
  const [workspace,choose]=useState(stored('workspace.'+account.profile.id)||'auto')
  const [sendKey,setKey]=useState(stored('sendKey')==='enter'?'enter':'ctrl')
  const [rising,setRising]=useState(stored('rising')||'green')
  const [minutes,setMinutes]=useState(()=>retention(account))
  const [history,changeHistory]=useState(()=>historyOptions(JSON.parse(stored(account.profile.id+'.'+shard)||'{}')))
  const durations=Object.fromEntries(retentionDays.map(days=>[days,days===0?t('snapshotOnly'):days===-1?t('forever'):
    new Intl.NumberFormat(lang,{style:'unit',unit:'day',unitDisplay:'long'}).format(days)]))
  const [busy,setBusy]=useState(false),[msg,message]=useState('')
  async function run(fn){
    if(busy)return
    message('');setBusy(true)
    try{await fn();message('saved')}catch(err){message(String(err))}finally{setBusy(false)}
  }
  const store=()=>run(async()=>{
    await saveOptions(account,shard,history)
    await configureCache(account,minutes)
  })
  return <div className="prefs">
    <h1>{t('settings')}</h1>
    <h2>{t('account')}</h2>
    <Row name={account.profile.name} hint={account.demo?t('demo'):remembered?t('liveAccount'):t('localOnly')}>
      <Button disabled={busy||connecting} variant="outline" onClick={()=>run(onLogout)}><LogOut/>{t('signout')}</Button>
    </Row>
    {!account.demo&&<Row name={t('remember')} hint={t('rememberHint')}>
      <Switch checked={remembered} disabled={busy} aria-label={t('remember')} onCheckedChange={enabled=>run(async()=>{
        await request('remember_login',{session:account.session,enabled});setRemembered(enabled)
        if(!enabled)await forgetViews(account)
      })}/>
    </Row>}
    <Row name={t('language')}><Picker name={t('language')} value={lang} items={languages} onChange={setLang}/></Row>
    <Row name={t('marketColor')}><Picker name={t('marketColor')} value={rising} items={{green:<Trend redUp={false}/>,red:<Trend redUp/>}} onChange={value=>{setRising(value);save('rising',value)}}/></Row>
    <Row name={t('sendKey')} hint={t('keyHint')}><Picker name={t('sendKey')} value={sendKey} items={{ctrl:'Ctrl + Enter',enter:'Enter'}} onChange={value=>{save('sendKey',value);setKey(value)}}/></Row>
    {['tray','notify'].map(key=><Row key={key} name={t(key)} hint={t(key+'Hint')}>
      <Switch checked={options[key]} aria-label={t(key)} onCheckedChange={v=>changeOption(key,v)}/>
    </Row>)}
    {trayError&&<p className="error" role="alert">{t('trayError')}</p>}
    <Row name={t('cacheTime')} hint={t('cacheHint')}><Picker name={t('cacheTime')} value={String(minutes)} items={Object.fromEntries(lifetimes.map(n=>[n,n?new Intl.NumberFormat(lang,{style:'unit',unit:n<60?'minute':'hour',unitDisplay:'long'}).format(n<60?n:n/60):t('memoryOnly')]))} onChange={value=>{setMinutes(Number(value));message('')}}/></Row>
    <Row name={t('workspace')} hint={t('defaultShard')}>
      <Picker name={t('shard')} value={shards.includes(workspace)?workspace:'auto'}
        items={{auto:t('autoShard')+' · '+account.first,...Object.fromEntries(shards.map(k=>[k,k]))}}
        onChange={s=>{choose(s);setShard(s)}}/>
    </Row>
    <h2>{t('localHistory')}</h2>
    {['ledger','quotes'].map(key=>{
      const name=t(key==='ledger'?'ledgerRetention':'quoteRetention')
      return <Row key={key} name={name} hint={t(key==='ledger'?'ledgerHint':'quoteHint')}>
        <Picker disabled={busy||account.demo} name={name} value={history[key]} items={durations}
          onChange={value=>{changeHistory({...history,[key]:Number(value)});message('')}}/>
      </Row>
    })}
    <p className="historyHint">{shard} · {t('historyHint')}</p>
    <Separator/>
    <div className="prefsActions"><Button onClick={store} disabled={busy}>{t('save')}</Button>
      <span role="status">{msg==='saved'?t(msg):msg?desc(msg):''}</span>
      <a className="textLink" href={tokenURL} target="_blank" rel="noreferrer">{t('getToken')}<ArrowUpRight size={14}/></a>
    </div>
    <About/>
    <details className="notices"><summary>Screeps Atlas {__VERSION__} · {t('licenses')}</summary><pre>{notices}</pre></details>
  </div>
}
