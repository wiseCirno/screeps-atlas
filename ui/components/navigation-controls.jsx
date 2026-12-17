import {useLayoutEffect,useRef,useState} from 'react'
import {ChevronLeft,ChevronRight} from 'lucide-react'
import {Tabs,TabsList,TabsTrigger} from './ui/tabs'
import {Button} from './ui/button'
import {pageWindow} from '../paging.js'
import {t} from '../i18n.js'
import {num} from '../common.js'

export function Segment({title,options,change,value,cls='choice'}){
  const [local,choose]=useState(()=>Object.keys(options)[0])
  const current=value??local
  const ref=useRef(null)
  useLayoutEffect(()=>{
    const list=ref.current
    const move=()=>{
      const tab=list.querySelector('[data-state=active]')
      if(!tab?.offsetWidth)return
      list.style.setProperty('--x',tab.offsetLeft+'px')
      list.style.setProperty('--y',tab.offsetTop+'px')
      list.style.setProperty('--w',tab.offsetWidth+'px')
      list.style.setProperty('--h',tab.offsetHeight+'px')
    }
    move()
    const observer=new ResizeObserver(move)
    observer.observe(list)
    for(const tab of list.children)observer.observe(tab)
    return ()=>observer.disconnect()
  },[current])
  return <Tabs value={current} onValueChange={v=>{choose(v);change(v)}} className={cls}>
    <TabsList className="segmented" ref={ref} aria-label={t(title)}>{Object.entries(options).map(([id,label])=>
      <TabsTrigger key={id} value={id}>{t(label)}</TabsTrigger>)}</TabsList>
  </Tabs>
}

export function PageBar({index=0,count=0,size=12,change}){
  const pages=Math.max(1,Math.ceil(count/size))
  const start=index*size
  return <div className="pageBar">
    <span>{count?num(start+1):0}–{num(Math.min(start+size,count))} / {num(count)}</span>
    {pages>1&&<nav aria-label={t('page')}>
      <Button variant="ghost" aria-label={t('before')} disabled={!index} onClick={()=>change(index-1)}><ChevronLeft/></Button>
      {pageWindow(index,pages).map((n,i)=>{
        const target=n??(i===1?Math.max(0,index-5):Math.min(pages-1,index+5))
        return <Button variant="ghost" key={n??'gap'+i} aria-current={index===n?'page':undefined}
          aria-label={t('page')+' '+(target+1)} onClick={()=>{if(target!==index)change(target)}}>
          {n==null?'…':n+1}
        </Button>
      })}
      <Button variant="ghost" aria-label={t('after')} disabled={index>=pages-1} onClick={()=>change(index+1)}><ChevronRight/></Button>
    </nav>}
  </div>
}
