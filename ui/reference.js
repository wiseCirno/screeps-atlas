import {highlight} from './code-tokens.js'
import {snapshotStore} from './archive.js'
import {request} from './app.js'
export const source='https://docs.screeps.com/api/'
const key='official.api.v1'
const anchor=/^[A-Za-z0-9_.-]+$/

// The upstream A class is a surcharge on successful actions, not a cost tier.
const cpuLevels={'0':'minimal','1':'low','2':'medium','3':'high',A:'action'}
export function cpuCost(node){
  if(!node)return
  const code=Object.keys(cpuLevels).find(k=>node.classList.contains('api-property__cpu--'+k))
  const description=node.title?.trim()
  if(code)return {level:cpuLevels[code],description}
  if(description&&description!=='undefined')return {description}
}

// Parse in a disconnected, inert template. No upstream HTML is mounted in the WebView.
export function indexReference(html){
  const tpl=document.createElement('template')
  tpl.innerHTML=html
  const groups=[],items=new Map()
  let group
  for(const head of tpl.content.querySelectorAll('h1[id],h2[id]')){
    const id=head.id
    if(!anchor.test(id)||items.has(id))continue
    const root=head.tagName==='H1'
    if(root){
      group={id,label:head.textContent.trim(),members:[]}
      groups.push(group)
    }
    if(!group)continue
    const blocks=[]
    for(let b=head.nextElementSibling;b&&!/^H[12]$/.test(b.tagName);b=b.nextElementSibling)blocks.push(b)
    // The upstream split layout puts examples in the right column, before the prose in source order.
    const examples=blocks.findIndex(b=>b.tagName!=='PRE')
    if(examples>0&&blocks[examples]?.tagName==='P'){
      const snippets=blocks.splice(0,examples)
      blocks.splice(1,0,...snippets)
    }
    const attr=k=>head.querySelector('.api-property__'+k)
    const args=Array.from(attr('args')?.childNodes||[],n=>n.nodeName==='BR'?'\n':n.textContent).join('').trim()
    const entry={id,root,group,blocks,args,method:head.classList.contains('api-property--method'),
      label:root?group.label:attr('name')?.textContent.trim()||id,
      type:attr('type')?.textContent.trim(),cpu:cpuCost(attr('cpu')),
      deprecated:head.classList.contains('api-property--deprecated'),
      body:blocks.map(b=>b.textContent).join(' ').toLowerCase()}
    if(!root)group.members.push(entry)
    items.set(id,entry)
  }
  if(!items.has('Game')||!items.has('Creep.moveTo'))throw 'unavailable'
  return {groups,items}
}

export function matches(items,query){
  const term=query.trim().toLowerCase().replace(/\(\)$/,'')
  if(!term)return []
  const buckets=[[],[],[],[]]
  for(const entry of items.values()){
    const name=entry.id.toLowerCase(),label=entry.label.toLowerCase()
    const boost=name===term||label===term?0:name.startsWith(term)||label.startsWith(term)?1:
      name.includes(term)?2:entry.body.includes(term)?3:-1
    if(boost!==-1)buckets[boost].push(entry)
  }
  return buckets.flat()
}

let current,loading
async function read(refresh,display,publish=true){
  if(!current){
    const cached=await snapshotStore(key,'get').catch(()=>null)
    if(cached?.html)try{current={...indexReference(cached.html),at:cached.at}}catch{}
  }
  if(current){
    display(current)
    if(!refresh&&Date.now()-current.at<86400000)return current
  }
  if(!loading)loading=request('api_reference').then(async html=>{
    const at=Date.now()
    current={...indexReference(html),at}
    if(publish)window.dispatchEvent(new CustomEvent('referenceUpdated',{detail:current}))
    await snapshotStore(key,'put',{html,at}).catch(()=>{})
    return current
  }).finally(()=>{loading=null})
  return loading
}
export {read as readReference}

const allowed=new Set('P BR HR STRONG EM B I UL OL LI TABLE THEAD TBODY TR TH TD CODE PRE H3 H4 BLOCKQUOTE KBD SUB SUP S DEL DL DT DD'.split(' '))
const blocked=new Set('IFRAME STYLE LINK OBJECT SCRIPT TEMPLATE FORM BUTTON EMBED AUDIO VIDEO IMG SOURCE SVG MATH'.split(' '))
// Copy only text and known structural tags. Preserve no attributes or external navigation.
export function content(blocks,items,jump,labels){
  const make=(tag,text)=>{
    const el=document.createElement(tag)
    if(text!=null)el.textContent=text
    return el
  }
  function clean(n){
    if(n.nodeType===3)return document.createTextNode(n.nodeValue)
    if(n.nodeType!==1||n.namespaceURI!=='http://www.w3.org/1999/xhtml'||blocked.has(n.tagName))return ''
    if(n.tagName==='PRE'){
      const wrap=make('div'),pre=make('pre'),copy=make('button',labels.copy)
      highlight(n,pre)
      wrap.className='codeExample'
      copy.onclick=async()=>{
        try{await navigator.clipboard.writeText(pre.textContent);copy.textContent=labels.copied}
        catch{window.getSelection()?.selectAllChildren(pre)}
      }
      pre.tabIndex=0
      pre.onpointerenter=()=>pre.toggleAttribute('data-pan',pre.scrollWidth>pre.clientWidth)
      pre.onpointerdown=e=>{
        if(e.pointerType!=='mouse'||e.button||e.shiftKey||pre.scrollWidth<=pre.clientWidth||
          e.clientY>=pre.getBoundingClientRect().top+pre.clientHeight||e.clientX>=pre.getBoundingClientRect().left+pre.clientWidth)return
        e.preventDefault()
        const start=pre.scrollLeft+e.clientX
        pre.setPointerCapture(e.pointerId)
        pre.onpointermove=move=>{pre.scrollLeft=start-move.clientX}
        pre.onlostpointercapture=()=>{pre.onpointermove=null}
      }
      wrap.append(pre,copy)
      return wrap
    }
    if(n.tagName==='A'){
      const href=n.getAttribute('href')||''
      const id=href.startsWith('#')?href.slice(1):''
      if(items.has(id)){
        const link=make('button',n.textContent)
        link.onclick=()=>jump(id)
        return link
      }
      return n.textContent
    }
    const el=allowed.has(n.tagName)?make(n.tagName.toLowerCase()):document.createDocumentFragment()
    for(const child of n.childNodes)el.append(clean(child))
    if(n.tagName==='TABLE'){
      const scroll=make('div')
      scroll.className='docTable';scroll.append(el)
      return scroll
    }
    return el
  }
  return blocks.map(clean)
}
