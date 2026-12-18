import {useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react'
import {Collapsible} from 'radix-ui'
import {ArrowUpRight,ArrowLeft,ChevronRight,RefreshCw,Search,Box,Braces,Hash,X} from 'lucide-react'
import {Secondary} from './secondary.jsx'
import {IconButton} from './controls.jsx'
import {stored,save} from '../app.js'
import {t} from '../i18n.js'
import {source,readReference,matches,content} from '../reference.js'
import './reference.css'

function ApiName({name,method=false}){
  return <span className="apiName">{name.split('.').map((part,i)=>
    <span className={'level'+Math.min(i,2)} key={i}>{i>0&&<><span className="dot">.</span><wbr/></>}{part}</span>
  )}{method&&<span className="dot">()</span>}</span>
}

function MemberName({item,children}){
  return item.deprecated?<><s className="obsolete">{children}</s><span className="sr-only">{t('deprecated')}</span></>:children
}

const costLabels={minimal:'cpuMinimal',low:'cpuLow',medium:'cpuMedium',high:'cpuHigh',action:'cpuAction'}
function CpuCost({cpu,caption=false}){
  if(!cpu?.level)return null
  const label=t(costLabels[cpu.level])
  return <span className="costMark" data-cost={cpu.level} role={caption?undefined:'img'} aria-label={caption?undefined:label}>
    {caption&&label}
  </span>
}

function Members({group,render}){
  return ['properties','methods'].map(kind=>{
    const entries=group.members.filter(item=>item.method===(kind==='methods'))
    return entries.length>0&&<section className="memberSection" key={kind}>
      <h3>{t(kind)} <small>{entries.length}</small></h3>
      <div className="docGrid">{entries.map(render)}</div>
    </section>
  })
}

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
    <div className="docHeading">
      <h2><MemberName item={entry}><ApiName name={entry.root?entry.label:entry.id}/></MemberName></h2>
      <CpuCost cpu={entry.cpu} caption/>
    </div>
    {entry.args&&<div className="signature">{entry.args.split('\n').map((args,i)=><div key={i}>
      <b><ApiName name={entry.label}/></b>{args}</div>)}</div>}
    {entry.type&&<code className="docType">{entry.type}</code>}
    {entry.cpu?.description&&<p className="docCpu">{entry.cpu.description}</p>}
    <div className="docBody" ref={body}/>
    {entry.root&&<Members group={entry.group} render={item=>
      <button key={item.id} onClick={()=>jump(item.id)}>
        <MemberName item={item}><ApiName name={item.label} method={item.method}/></MemberName>
        <CpuCost cpu={item.cpu}/>
      </button>}/>}
  </article>
}

export default function Reference({paused,onBack}){
  const [data,set]=useState(null),[error,fail]=useState(false),[busy,wait]=useState(true)
  const [query,search]=useState(''),[trail,visit]=useState(()=>[stored('lastDoc')||'Game'])
  const input=useRef(null),list=useRef(null)
  const [folded,fold]=useState(false)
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
  function reveal(){
    const nav=list.current
    if(!nav||filtering)return
    const selected=nav.querySelector('[aria-current]')
    if(!selected)return
    const bounds=nav.getBoundingClientRect(),rect=selected.getBoundingClientRect()
    if(rect.top<bounds.top||rect.bottom>bounds.bottom)selected.scrollIntoView({block:'nearest'})
  }
  useLayoutEffect(()=>{
    if(filtering&&list.current)list.current.scrollTop=0
    else reveal()
  },[entry,query])
  function jump(id){
    fold(false)
    if(id!==entry.id)visit(prev=>[...prev.slice(-79),id])
    save('lastDoc',id)
  }
  function back(){
    fold(false);search('');save('lastDoc',trail.at(-2));visit(trail.slice(0,-1))
  }
  function row(item){
    const Icon=item.root?Box:item.method?Braces:Hash
    return <button key={item.id} className={item.root?'docGroup':'docItem'}
      aria-current={entry.id===item.id?'page':undefined} onClick={()=>jump(item.id)}>
      <Icon size={14}/>
      <MemberName item={item}><span>{item.root?item.label:filtering?item.id:item.label.split('.').at(-1)}</span></MemberName>
      <CpuCost cpu={item.cpu}/>
    </button>
  }
  function groupRow(group){
    if(!group.members.length)return row(data.items.get(group.id))
    const expanded=entry.group===group&&!folded
    return <Collapsible.Root key={group.id} open={expanded} onOpenChange={open=>open?jump(group.id):fold(true)}>
      <Collapsible.Trigger className="docGroup" aria-current={entry.id===group.id?'page':undefined}>
        <ChevronRight size={14}/><span>{group.label}</span><small>{group.members.length}</small>
      </Collapsible.Trigger>
      <Collapsible.Content className="docChildren" inert={!expanded} onAnimationEnd={reveal}>
        <Members group={group} render={row}/>
      </Collapsible.Content>
    </Collapsible.Root>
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
        {filtering?(results.length?results.map(row):<p>{t('empty')}</p>):data.groups.map(groupRow)}
      </nav>
  </>
  return <Secondary kind="docs" sidebar={sidebar} onBack={onBack} paused={paused}>
    <div className="docTitle"><h1>{t('docs')}</h1>
      <small>{busy?t('loading'):data&&new Date(data.at).toLocaleDateString(document.documentElement.lang)}</small>
      <IconButton label={t('before')} icon={ArrowLeft} disabled={trail.length<2} onClick={back}/>
      <IconButton label={t('refresh')} icon={RefreshCw} disabled={busy} cls={busy?'syncDocs':''} onClick={()=>load(true)}/>
    </div>
    {error&&<p role="alert">{t('docsUnavailable')} <a target="_blank" href={source} rel="noreferrer">{t('officialDocs')} ↗</a></p>}
    {!data&&busy&&<div className="docSkeleton"/>}
    {data&&<Article entry={entry} items={data.items} jump={jump}/>}
  </Secondary>
}
