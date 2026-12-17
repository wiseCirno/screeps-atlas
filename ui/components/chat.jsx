import {memo,useEffect,useLayoutEffect,useRef,useState,useSyncExternalStore} from 'react'
import Markdown from 'react-markdown'
import gfm from 'remark-gfm'
import breaks from 'remark-breaks'
import {MessageSquareText,RefreshCw,Send,Search,Eye,PenLine,LoaderCircle} from 'lucide-react'
import {Secondary} from './secondary.jsx'
import {Button} from './ui/button'
import {Input} from './ui/input'
import {IconButton} from './controls.jsx'
import {badgeIcon} from '../badge.js'
import {request,desc,stored} from '../app.js'
import {stamp} from '../common.js'
import {t} from '../i18n.js'
import {mailbox,demoMailbox,sendKey,maxMessage} from '../chat.js'
import './chat.css'

const sessions=new WeakMap()
function forAccount(account,shard){
  if(!sessions.has(account)){
    const session=account.session
    sessions.set(account,account.demo?demoMailbox():mailbox(account.profile.id,
      (kind,arg=null)=>request('read',{session,kind,arg,shard}),
      (peer,text)=>request('send_message',{session,peer,text})))
  }
  return sessions.get(account)
}

const plugins=[gfm,breaks]
const snippet=text=>text.slice(0,220).replace(/!?\[([^\]]+)\]\([^)]+\)/g,'$1')
  .replace(/^\s*[>#-]+\s*/gm,'').replace(/[*~`]/g,'').replace(/\s+/g,' ').trim()
const markdownParts={
  // Don't fetch remote images or launch arbitrary programs from another player's text.
  img:({alt})=><span>[{alt||t('image')}]</span>,
  a:({href,children})=>{
    if(/^https:\/\/screeps\.com\/a\/#!\/(?:room\/shard\d{1,3}\/[WE]\d{1,3}[NS]\d{1,3}|history\/shard\d{1,3}\/[WE]\d{1,3}[NS]\d{1,3}\?t=\d+)$/.test(href))
      return <a href={href} target="_blank" rel="noreferrer">{children}</a>
    return <span>{children}{href?.startsWith('https://')&&href!==children&&<small> ({href})</small>}</span>
  }
}
const Content=memo(function Content({text}){
  return <div className="messageText">{text.length>16000?<pre>{text}</pre>:
    <Markdown skipHtml remarkPlugins={plugins} components={markdownParts}>{text}</Markdown>}</div>
})
function Avatar({peer}){
  const icon=badgeIcon(peer.badge)
  return <span className="avatar">{icon?<img alt="" src={icon}/>:peer.name.slice(0,1).toUpperCase()}</span>
}
function issue(error){
  if(error==='notFound')return t('notFound')
  if(error==='denied'||error==='unavailable')return t('chatPermission')
  return desc(error)
}
function Thread({box,state}){
  const {active,rows,loading,sending,searching,sendError,threadError}=state
  const [text,write]=useState(()=>box.drafts.get(active.id)||'')
  const [preview,show]=useState(false)
  const log=useRef(null),field=useRef(null),bottom=useRef(true)
  const mode=stored('sendKey')==='enter'?'enter':'ctrl'
  const ready=!!text.trim()&&!sending&&!searching&&(!loading||rows.length>0)
  const last=rows.at(-1)
  useEffect(()=>{
    if(!sending&&!box.drafts.has(active.id))write('')
  },[sending,box,active.id])
  useLayoutEffect(()=>{
    const el=log.current
    const stick=()=>{if(bottom.current)el.scrollTop=el.scrollHeight}
    if(last?.out)bottom.current=true
    stick()
    const resize=new ResizeObserver(stick)
    resize.observe(el)
    return ()=>resize.disconnect()
  },[last?.id])
  function edit(value){
    write(value)
    if(value)box.drafts.set(active.id,value)
    else box.drafts.delete(active.id)
  }
  async function send(){
    if(!ready)return
    if(await box.send(active.id,text)){
      edit('');show(false)
      requestAnimationFrame(()=>field.current?.focus())
    }
  }
  function onKey(e){
    if(sendKey(e.nativeEvent,mode)){
      e.preventDefault()
      if(!e.repeat)send()
    }
  }
  return <section className="conversation">
    <header><Avatar peer={active}/><strong>{active.name}</strong>{loading&&<LoaderCircle size={15} className="animate-spin"/>}</header>
    {threadError&&<p role="alert">{issue(threadError)}</p>}
    <div className="messageLog" ref={log} role="log" aria-label={active.name} onScroll={e=>{
      const el=e.currentTarget
      bottom.current=el.scrollHeight-el.clientHeight-el.scrollTop<45
    }}>
      {!rows.length&&!loading&&!threadError&&<p className="chatEmpty">{t('firstMessage')}</p>}
      {rows.map(row=><article className={row.out?'outgoing':'incoming'} key={row.id}>
        <div className="bubble"><Content text={row.text}/></div>
        <time dateTime={new Date(row.at).toISOString()}>{stamp(row.at)}</time>
      </article>)}
    </div>
    {sendError&&<p role="alert">{sendError==='network'?t('sendUnknown'):issue(sendError)}</p>}
    <div className="composer">
      {preview?<div className="previewMessage"><Content text={text}/></div>:
        <textarea ref={field} rows={3} disabled={sending} value={text} maxLength={maxMessage}
          placeholder={t('messageHint')} aria-label={t('compose')} onKeyDown={onKey} onChange={e=>edit(e.target.value)}/>}
      <div className="composeActions">
        <Button variant="ghost" size="sm" disabled={!text&&!preview} onClick={()=>show(!preview)}>
          {preview?<PenLine/>:<Eye/>}{t(preview?'editMessage':'previewMessage')}
        </Button>
        <small>{mode==='ctrl'?'Ctrl + Enter':'Enter'} · {t('lineBreak')}</small>
        <Button size="sm" disabled={!ready} onClick={send}>{sending?<LoaderCircle className="animate-spin"/>:<Send/>}{t('send')}</Button>
      </div>
    </div>
  </section>
}

export default function Chat({account,shard,onBack,paused}){
  const box=forAccount(account,shard)
  const state=useSyncExternalStore(box.subscribe,box.snapshot)
  const [name,type]=useState('')
  const {busy,searching,sending,active,peers,inboxError,searchError}=state
  useEffect(()=>{
    if(paused)return
    const refresh=()=>{if(!document.hidden)box.refresh()}
    refresh()
    const timer=setInterval(refresh,30000)
    document.addEventListener('visibilitychange',refresh)
    return ()=>{clearInterval(timer);document.removeEventListener('visibilitychange',refresh)}
  },[box,paused])
  const sidebar=(
      <div className="peers">
        <form onSubmit={async e=>{e.preventDefault();if(await box.find(name))type('')}}>
          <Input type="search" maxLength={64} value={name} disabled={searching||sending} placeholder={t('findPlayer')}
            aria-label={t('findPlayer')} onChange={e=>type(e.target.value)}/>
          <Button type="submit" size="icon-sm" variant="ghost" aria-label={t('newChat')} disabled={!name.trim()||searching||sending}>
            {searching?<LoaderCircle className="animate-spin"/>:<Search/>}
          </Button>
        </form>
        {(searchError||inboxError)&&<p role="alert">{issue(searchError||inboxError)}</p>}
        <div className="peerList">
          {!peers.length&&<p>{busy?t('loading'):t('empty')}</p>}
          {peers.map(peer=><button key={peer.id} aria-current={peer.id===active?.id?'true':undefined}
            disabled={sending||searching} onClick={()=>box.select(peer)}>
            <Avatar peer={peer}/>
            <span className="peerLabel"><strong>{peer.name}</strong>
              {peer.last&&<time>{stamp(peer.last.at,true)}</time>}
              <small>{peer.last?snippet(peer.last.text):t('newChat')}</small>
            </span>
            {box.unread(peer)&&<i aria-label={t('unread')}/>}
          </button>)}
        </div>
      </div>
  )
  return <Secondary kind="mailbox" sidebar={sidebar} onBack={onBack} paused={paused}>
    <div className="mailTitle"><h1>{t('chat')}</h1>
      <small>{t(account.demo?'demoChat':'mailSync')}</small>
      <IconButton label={t('refresh')} icon={RefreshCw} cls={busy?'syncInbox':''} disabled={busy||sending} onClick={box.refresh}/>
    </div>
    {active?<Thread key={active.id} state={state} box={box}/>:
      <div className="chatEmpty"><MessageSquareText size={30}/>{t('newChat')}</div>}
  </Secondary>
}
