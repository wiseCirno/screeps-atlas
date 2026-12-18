import {useEffect,useState} from 'react'
import {Check,ChevronRight,Copy,Database,RefreshCw,Server,Terminal,ShieldCheck,Play,BookOpen} from 'lucide-react'
import {request,syncMcpOverview} from '../app.js'
import {readReference} from '../reference.js'
import {configuration,manualData,localArguments} from '../mcp-config.js'
import tools from '../mcp-tools.json'
import {t} from '../i18n.js'
import {Button} from './ui/button'
import {Input} from './ui/input'
import {Switch} from './ui/switch'
import {Segment} from './navigation-controls.jsx'
import './mcp.css'

function CopyButton({label,read,disabled,compact=false}){
  const [feedback,set]=useState('')
  useEffect(()=>{
    if(!feedback)return
    const timer=setTimeout(()=>set(''),2300)
    return ()=>clearTimeout(timer)
  },[feedback])
  return <Button variant="secondary" aria-label={t(feedback||label)} disabled={disabled} onClick={async()=>{
    try{await navigator.clipboard.writeText(await read());set('copied')}
    catch{set('mcpError')}
  }}>{feedback==='copied'?<Check/>:<Copy/>}{!compact&&t(feedback||label)}</Button>
}

const examples={room:'W1N1',resource:'energy',query:'market',id:'Game.market.getAllOrders'}
function Operation({spec,call,enabled}){
  const [field]=spec.inputSchema.required
  const [input,set]=useState(''),[response,result]=useState('')
  async function run(e){
    e.preventDefault()
    try{
      const reply=await call('preview',{name:spec.name,arguments:field?{[field]:input.trim()}:{}})
      const output=reply.result.content[0].text
      result(reply.result.isError?output:JSON.stringify(JSON.parse(output),null,2))
    }catch{result(t('mcpError'))}
  }
  return <details className="operation">
    <summary><span>READ</span><b>{spec.name}</b><small>{t(spec.name)}</small><ChevronRight size={16}/></summary>
    <div className="opContent"><p>{t(spec.name+'Help')}</p>
      <form onSubmit={run}>
        {field&&<label><code>{field} · string</code><Input value={input} onChange={e=>set(e.target.value)} maxLength={128} required placeholder={examples[field]}/></label>}
        <Button type="submit" disabled={!enabled||!!field&&!input.trim()}><Play/>{t('mcpTry')}</Button>
      </form>
      {response&&<pre>{response}</pre>}
    </div>
  </details>
}
function Harness({http,info,command,url,config}){
  const fields=http?[['URL',url]]:[[t('mcpCommand'),command],...localArguments(info?.directory).map((value,i)=>[t('mcpArg')+' '+(i+1),value])]
  return <>
    <p>{t('mcpHarness')}</p>
    <div className="dshFields">
      {[[t('mcpName'),'screeps'],...fields].map(([name,value])=>
        <div key={name}><label>{name}</label><code>{value}</code><CopyButton label="copyCode" compact read={()=>value}/></div>)}
    </div>
    {http&&<p>{t('mcpBearer')}</p>}
    <details className="dshSource">
      <summary>Cordis · YAML · @deepseek-ai/dsh-mcp-client</summary>
      <pre>{config}</pre>
      <CopyButton label="copyCode" read={()=>config}/>
    </details>
  </>
}

export default function Mcp({user,shard,remembered}){
  const [info,set]=useState(null),[error,fail]=useState(''),[busy,wait]=useState(false)
  const [mode,select]=useState('stdio'),[client,change]=useState('codex')
  const call=(action,data)=>request('mcp_control',{action,data,session:user.session,shard})
  const demo=user.demo||!user.session
  const active=!!info?.enabled&&remembered
  const snapshot=active?info.snapshot:null
  const http=mode==='http'
  const command=info?.path||'C:\\Apps\\Screeps PowerToys.exe'
  const url=info?.url||'http://127.0.0.1:31742/mcp'
  const config=configuration(client,mode,command,url,info?.directory)
  useEffect(()=>{
    if(demo||busy)return
    let live=true
    const poll=()=>call('status').then(data=>{if(live)set(data)},()=>{if(live)fail('mcpError')})
    poll()
    const timer=setInterval(()=>{if(!document.hidden)poll()},10000)
    return ()=>{live=false;clearInterval(timer)}
  },[demo,user,remembered,busy,shard])
  async function apply(action){
    if(busy)return
    wait(true);fail('')
    try{
      if(action==='disable'){set(await call('disable'));return}
      if(action==='enable')set(await call('enable'))
      let cached
      const syncDocs=async()=>{
        const doc=await readReference(action==='sync',d=>{cached=d},false).catch(()=>cached)
        if(!doc||!await call('docs',manualData(doc)))throw Error()
      }
      const results=await Promise.allSettled([syncMcpOverview(user,shard,action==='sync'),syncDocs()])
      if(results.some(r=>r.status==='rejected'))fail('mcpError')
      set(await call('status'))
    }catch{fail('mcpError')}
    finally{wait(false)}
  }
  const date=at=>at?new Date(at).toLocaleString(document.documentElement.lang||'en'):'—'
  return <section className="mcpPage">
    <header><h1>{t('mcp')}</h1><span className="mcpState" data-on={active}>{t(active?'mcpOn':'mcpOff')}</span>
      <Switch checked={active} disabled={demo||!remembered||!info||busy} aria-label={t('mcp')} onCheckedChange={on=>apply(on?'enable':'disable')}/>
    </header>
    <p>{t(demo||!remembered?'mcpRemember':'mcpHint')}</p>
    {error&&<p role="alert">{t(error)}</p>}
    <div className="mcpStats">
      <div><span><Database/>{t('overview')} · {info?.shard||shard}</span><strong>{snapshot?.roomCount??'—'}</strong><small>{date(snapshot?.overview)}</small></div>
      <div><span><BookOpen/>{t('docs')}</span><strong>{snapshot?.entries??'—'}</strong><small>{date(snapshot?.docs)}</small></div>
      <div><span><Server/>Windows Service</span><strong>{t(info?.service==='unavailable'?'unknownService':info?.service||'mcpOff')}</strong><small>127.0.0.1 · 31742</small></div>
    </div>
    <div className="mcpSplit">
      <section><header><h2>{t('mcpTools')} · {tools.length}</h2>
        <Button variant="secondary" disabled={!active||busy||info?.shard!==shard} onClick={()=>apply('sync')}><RefreshCw className={busy?'animate-spin':''}/>{t('refresh')}</Button>
      </header>
      {active&&info?.shard!==shard&&<p>{t('mcpShard')}</p>}
      <div key={String(active)}>{tools.map(spec=><Operation key={spec.name} spec={spec} call={call} enabled={active}/>)}</div>
      <small><ShieldCheck size={14}/> {t('mcpPrivacy')}</small>
      </section>
      <section className="mcpSetup">
        <header><Terminal size={19}/><h2>{t('mcpSetup')}</h2>
          <Segment title={t('mcpSetup')} value={mode} change={select} options={{stdio:'stdio',http:'HTTP'}}/>
        </header>
        <p>{t(http?'mcpHttp':'mcpStdio')}</p>
        {http&&<>
          <div className="mcpActions">
            <CopyButton disabled={!active} label="mcpInstall" read={()=>call('install')}/>
            <CopyButton disabled={demo||!info} label="mcpRemove" read={()=>call('remove')}/>
          </div>
          {client!=='deepseek'&&<p>{t('mcpKeyHint')}</p>}
          <CopyButton disabled={!active} label="mcpKey" read={()=>call('key')}/>
        </>}
        <Segment title={t('mcpClient')} value={client} change={change} options={{codex:'Codex',deepseek:'DeepSeek Harness',generic:t('mcpGeneric')}}/>
        {client==='deepseek'?<Harness http={http} info={info} command={command} url={url} config={config}/>:<>
          <small>{client==='codex'?'~/.codex/config.toml':'mcpServers · JSON'}</small>
          <pre>{config}</pre>
          <CopyButton label="copyCode" read={()=>config}/>
        </>}
      </section>
    </div>
  </section>
}
