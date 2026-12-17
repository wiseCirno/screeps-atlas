import {useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react'
import {ArrowUpRight,ArrowLeft,ChevronRight,RefreshCw,Search,Box,Braces,Hash,X} from 'lucide-react'
import {Secondary} from './secondary.jsx'
import {IconButton} from './controls.jsx'
import {stored,save} from '../app.js'
import {t} from '../i18n.js'
import {source,readReference,matches,content} from '../reference.js'
import './reference.css'

function Article({entry,items,jump}){
  const body=useRef(null)
  useLayoutEffect(()=>{
    body.current.replaceChildren(...content(entry.blocks,items,jump,{copy:t('copyCode'),copied:t('copied')}))
    body.current.parentElement.scrollTop=0
  },[entry,document.documentElement.lang])
  return <article className="docArticle">
    <div className="docPath">
      {!entry.root&&<><button onClick={()=>jump(entry.group.id)}>{entry.group.label}</button><ChevronRight size={13}/></>}
      {t(entry.root?'object':entry.method?'methodName':'property')}
      {entry.deprecated&&<em>{t('deprecated')}</em>}
      <a href={source+'#'+entry.id} rel="noreferrer" target="_blank">{t('officialDocs')}<ArrowUpRight size={14}/></a>
    </div>
    <h2>{entry.root?entry.label:entry.id}</h2>
    {entry.args&&<div className="signature">{entry.args.split('\n').map((args,i)=><div key={i}>
      <b>{entry.label}</b>{args}</div>)}</div>}
    {entry.type&&<code className="docType">{entry.type}</code>}
    {entry.cpu&&<p className="docCpu">{entry.cpu}</p>}
    <div className="docBody" ref={body}/>
    {entry.root&&entry.group.members.length>0&&<div className="docGrid">{entry.group.members.map(row=>
      <button key={row.id} onClick={()=>jump(row.id)}>{row.label}{row.method?'()':''}</button>)}</div>}
  </article>
}

export default function Reference({paused,onBack}){
  const [data,set]=useState(null),[error,fail]=useState(false),[busy,wait]=useState(true)
  const [query,search]=useState(''),[trail,visit]=useState(()=>[stored('lastDoc')||'Game'])
  const input=useRef(null),list=useRef(null)
  function load(force){
    wait(true);fail(false)
    readReference(force,set).then(set,()=>fail(true)).finally(()=>wait(false))
  }
  useEffect(()=>{
    load(false)
  },[])
  useEffect(()=>{
    if(paused)return
    const hotkey=e=>{if(e.ctrlKey&&e.key.toLowerCase()==='k'){e.preventDefault();input.current?.focus();input.current?.select()}}
    window.addEventListener('keydown',hotkey)
    return ()=>window.removeEventListener('keydown',hotkey)
  },[paused])
  const results=useMemo(()=>data?matches(data.items,query):[],[data,query])
  const entry=data&&(data.items.get(trail.at(-1))||data.items.get('Game'))
  const filtering=!!query.trim()
  useLayoutEffect(()=>{
    if(!list.current)return
    const selected=list.current.querySelector('[aria-current]')
    if(filtering||!selected)list.current.scrollTop=0
    else list.current.scrollTop=selected.getBoundingClientRect().top-list.current.getBoundingClientRect().top+list.current.scrollTop-list.current.clientHeight/3
  },[entry,query])
  function jump(id){
    if(id!==entry.id)visit(prev=>[...prev.slice(-79),id])
    save('lastDoc',id)
  }
  function back(){
    search('');save('lastDoc',trail.at(-2));visit(trail.slice(0,-1))
  }
  function row(item){
    const Icon=item.root?Box:item.method?Braces:Hash
    return <button key={item.id} className={item.root?'docGroup':'docItem'}
      aria-current={entry.id===item.id?'page':undefined} onClick={()=>jump(item.id)}>
      <Icon size={14}/><span>{filtering?item.id:item.label}</span>
      {item.root&&!filtering&&<small>{item.group.members.length||''}</small>}
    </button>
  }
  const sidebar=data&&<>
      <label className="docFilter"><Search size={15}/>
        <input ref={input} value={query} placeholder={t('searchDocs')} aria-label={t('searchDocs')}
          onChange={e=>search(e.target.value)} onKeyDown={e=>{
            if(e.key==='Escape')search('')
            if(e.key==='Enter'&&!e.nativeEvent.isComposing&&results[0])jump(results[0].id)
          }}/>
        {query?<button onClick={()=>{search('');input.current.focus()}} aria-label={t('clearSearch')}><X size={14}/></button>:<kbd>Ctrl K</kbd>}
      </label>
      <nav aria-label={t('docs')} ref={list}>
        {filtering?(results.length?results.map(row):<p>{t('empty')}</p>):data.groups.map(g=>
          <div key={g.id}>{row(data.items.get(g.id))}{entry.group===g&&g.members.map(row)}</div>)}
      </nav>
  </>
  return <Secondary kind="docs" sidebar={sidebar} onBack={onBack} paused={paused}>
    <div className="docTitle"><h1>{t('docs')}</h1>
      <small>{busy?t('loading'):data&&new Date(data.at).toLocaleDateString(document.documentElement.lang)}</small>
      <IconButton label={t('before')} icon={ArrowLeft} disabled={trail.length<2} onClick={back}/>
      <IconButton label={t('refresh')} icon={RefreshCw} disabled={busy} cls={busy?'syncDocs':''} onClick={()=>load(true)}/>
    </div>
    {error&&<p role="alert">{t('docsUnavailable')} <a target="_blank" href={source} rel="noreferrer">{t('officialDocs')} ↗</a></p>}
    {!data&&busy&&<div className="docSkeleton animate-pulse"/>}
    {data&&<Article entry={entry} items={data.items} jump={jump}/>}
  </Secondary>
}
