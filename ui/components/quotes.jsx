import {PageBar} from './navigation-controls.jsx'
import {Resource} from './resource.jsx'
import {resourceName} from '../resources.js'
import {PricePanel} from './price-panel.jsx'
import {Play,Pause,ChevronLeft,ChevronRight,ChartNoAxesCombined,TrendingUp,ArrowLeftRight} from 'lucide-react'
import {useEffect,useState,useLayoutEffect,useRef} from 'react'
import {Card} from './ui/card'
import {Button} from './ui/button'
import {Input} from './ui/input'
import {Skeleton} from './ui/skeleton'
import {Table,TableHeader,TableBody,TableHead,TableRow,TableCell} from './ui/table'
import {t} from '../i18n.js'
import {num,stamp} from '../common.js'
import {desc,followMarket} from '../app.js'
import {opportunities} from '../quotes.js'
const size=10
const sign=n=>n>0?'rise':n<0?'fall':'flat'
const format=n=>num(n,3)
const percent=n=>n==null?'—':(n>0?'+':'')+num(n,2)+'%'
const fields={type:'resource',reference:'refPrice',latest:'avgDay',delta:'movePct',buyCount:'buyers',sellCount:'sellers',
  bid:'bid',ask:'ask',hi:'histHigh',lo:'histLow',volume:'tradeVol'}

const interval=8000
function reducedMotion(){
  return document.documentElement.dataset.motion==='off'||matchMedia('(prefers-reduced-motion: reduce)').matches
}
function Tape({list,active,choose,playing,held,toggle,advance}){
  const strip=useRef(null),track=useRef(null),ring=useRef(null)
  const previous=useRef(active.type),elapsed=useRef(0)
  const [capacity,setCapacity]=useState(5)
  const pos=Math.max(0,list.findIndex(r=>r.type===active.type))
  const at=offset=>list[((pos+offset)%list.length+list.length)%list.length]
  const radius=Math.min(Math.floor((list.length-1)/2),(capacity-1)/2)
  const count=radius*2+1
  const next=at(1).type
  const single=list.length<2
  useLayoutEffect(()=>{
    const update=()=>{
      const w=strip.current.clientWidth
      setCapacity(w>=860?5:w>=462?3:1)
    }
    const observer=new ResizeObserver(update)
    observer.observe(strip.current);update()
    return ()=>observer.disconnect()
  },[])
  useLayoutEffect(()=>{
    if(previous.current===active.type)return
    const before=list.findIndex(r=>r.type===previous.current)
    previous.current=active.type
    elapsed.current=0
    if(before<0||reducedMotion())return
    let step=pos-before
    if(Math.abs(step)>list.length/2)step-=Math.sign(step)*list.length
    const distance=Math.sign(step)*Math.min(2,Math.abs(step))*(strip.current.clientWidth+8)/count
    const animation=track.current.animate([{transform:'translateX('+distance+'px)'},{transform:'translateX(0)'}],
      {duration:380,easing:'cubic-bezier(.2,.75,.2,1)'})
    return ()=>animation.cancel()
  },[active.type,count])
  useLayoutEffect(()=>{
    const stroke=ring.current
    let started=0,timer
    const frame=()=>{
      const time=elapsed.current+performance.now()-started
      stroke.style.strokeDashoffset=100*(1-Math.min(time/interval,1))
      if(time>=interval){elapsed.current=0;advance(next);return}
      timer=setTimeout(frame,Math.min(interval-time,reducedMotion()?1000:33))
    }
    const pause=()=>{
      clearTimeout(timer)
      if(started)elapsed.current=Math.min(interval,elapsed.current+performance.now()-started)
      started=0
    }
    const resume=()=>{
      pause()
      if(playing&&!held&&!single&&!document.hidden){started=performance.now();frame()}
    }
    stroke.style.strokeDashoffset=100*(1-elapsed.current/interval)
    resume()
    document.addEventListener('visibilitychange',resume)
    return ()=>{pause();document.removeEventListener('visibilitychange',resume)}
  },[playing,held,active.type,next,advance,single])
  return <div className="ticker">
    <Button variant="ghost" size="icon-sm" disabled={single} aria-label={t('previousAsset')} onClick={()=>choose(at(-1).type)}><ChevronLeft/></Button>
    <div className="tickerStrip" ref={strip}>
      <div className="tickerTrack" ref={track} style={{'--count':count}}>
        {Array.from({length:count+4},(_,i)=>{
          const offset=i-radius-2,r=at(offset),outside=Math.abs(offset)>radius
          return <button key={outside?'edge'+offset:r.type} className="tickerCell" aria-label={resourceName(r.type)} aria-pressed={offset===0}
            aria-hidden={outside||undefined} inert={outside} onClick={()=>choose(r.type)}>
            <Resource type={r.type}/><span>{format(r.latest??r.reference)} <b className={sign(r.delta)}>{percent(r.delta)}</b></span>
          </button>
        })}
      </div>
    </div>
    <Button variant="ghost" size="icon-sm" disabled={single} aria-label={t('nextAsset')} onClick={()=>choose(next)}><ChevronRight/></Button>
    <div className="tapeControl">
      <Button variant="outline" size="icon-sm" disabled={single} aria-label={t(playing?'pauseTape':'playTape')} aria-pressed={playing} onClick={()=>toggle(!playing)}>
        {playing?<Pause/>:<Play/>}
      </Button>
      <svg viewBox="0 0 40 40" aria-hidden="true">
        <rect ref={ring} x="1" y="1" width="38" height="38" rx="10" pathLength="100" strokeDasharray="100" strokeDashoffset="100"/>
      </svg>
    </div>
  </div>
}

function Queue({feed,rows}){
  const [state,set]=useState({})
  useEffect(()=>{
    if(!feed)return
    const sync=()=>set({...feed.state})
    sync()
    const timer=setInterval(sync,1000)
    return ()=>clearInterval(timer)
  },[feed])
  const books=rows.filter(r=>r.buyCount!=null).length
  const histories=rows.filter(r=>r.historyAt||r.history).length
  const wait=Math.ceil((state.waiting-Date.now())/1000)
  return <div className="loadStrip">
    <i style={{'--done':(books+histories)*50/rows.length+'%'}}/>
    <span>{t('orderbook')} {books}/{rows.length}　{t('historyCount')} {histories}/{rows.length}</span>
    {state.error&&<span className="quoteError">{desc(state.error)}</span>}
    {feed&&<>{!state.paused&&wait>0&&<span>{t('nextRead')} {wait}s</span>}
      <Button variant="ghost" size="xs" onClick={()=>{feed.pause(!state.paused);set({...feed.state})}}>
        {state.paused?<Play/>:<Pause/>}{t(state.paused?'resumeFeed':'pauseFeed')}
      </Button></>}
  </div>
}
function Book({data,trade,hold}){
  const sides=[['buy','bid','buyers','demand','rise'],['sell','ask','sellers','supply','fall']]
  return <Card className="orderDepth">
    <div className="title" onPointerEnter={()=>hold(true)} onPointerLeave={()=>hold(false)}
      onFocus={()=>hold(true)} onBlur={()=>hold(false)}>
      <h2>{t('orderbook')}</h2>
      <Button size="sm" variant="secondary" onClick={()=>{hold(false);trade(data.type)}}><ArrowLeftRight/>{t('txTrade')}</Button>
    </div>
    <small className="bookMeta"><span>{resourceName(data.type)} · Cr</span>{!!data.bookAt&&<time>{stamp(data.bookAt)}</time>}</small>
    <div className="bookPair">{sides.map(([key,price,count,qty,color])=>{
      const items=data[key]?.slice(0,5)||[]
      const largest=Math.max(1,...items.map(d=>d.amount))
      return <div key={key}>
        <span>{t(price)}</span><strong className={color}>{format(data[price])}</strong>
        <span>{t(count)}　{num(data[key+'Count'])}</span>
        <div className="levels">{items.map((o,i)=><div key={i}>
          <i className={color} style={{width:100*o.amount/largest+'%'}}/>
          <b>{format(o.price)}</b><span>{num(o.amount)}</span>
        </div>)}
        {data.buyCount==null&&!data.loadError?<Skeleton className="plotWait"/>:!items.length&&<small>{t('empty')}</small>}</div>
        <span>{t(qty)}</span><b>{num(data[qty])}</b>
      </div>
    })}</div>
  </Card>
}

function Picks({rows,homes,width,choose}){
  const available=homes?.filter(r=>r.home&&r.stock)||[]
  const picks=opportunities(rows,available,width)
  return <Card className="recommend">
    <div className="title"><TrendingUp size={17}/><h2>{t('recommend')}</h2></div>
    {picks.length?<Table>
      <TableHeader><TableRow>{['resource','quoteRoute','quoteReadAt','quoteQty','price','materials','freightCost','estimatedEdge'].map(k=>
        <TableHead key={k}>{t(k)}</TableHead>)}</TableRow></TableHeader>
      <TableBody>{picks.map(p=><TableRow key={p.type} onClick={()=>choose(p.type)}>
        <TableCell><button><Resource type={p.type}/></button><small>{t(p.stocked?'inStock':'toProduce')}</small></TableCell>
        <TableCell>{p.home} → {p.to}</TableCell><TableCell>{p.bookAt?stamp(p.bookAt):'—'}</TableCell><TableCell>{num(p.amount)}</TableCell>
        <TableCell>{format(p.price)}</TableCell><TableCell>{num(p.amount*p.basis,2)}</TableCell>
        <TableCell>{num(p.fee)} {t('energy')}</TableCell><TableCell className="rise">+{num(p.margin,2)} Cr</TableCell>
      </TableRow>)}</TableBody></Table>:<p className="fine">{t(available.length?'noSales':'needHome')}</p>}
    <p className="fine">{t('sellGuide')}</p>
  </Card>
}

export function Quotes({account,shard,snapshot,homes,busy,paused,trade}){
  const {at,rows,width}=snapshot
  const [search,query]=useState(''),[page,go]=useState(0),[selected,select]=useState(null)
  const [sort,order]=useState(null),[feed,bind]=useState(null)
  const [playing,toggle]=useState(true),[held,hold]=useState(false)
  const term=search.trim().toLowerCase()
  const list=rows.filter(r=>!term||r.type.toLowerCase().includes(term)||resourceName(r.type).toLowerCase().includes(term))
  if(sort)list.sort((a,b)=>{
    const x=a[sort.key],y=b[sort.key]
    if(x==null||y==null)return (x==null)-(y==null)
    return (sort.desc?-1:1)*(typeof x==='string'?x.localeCompare(y):x-y)
  })
  const pages=Math.max(1,Math.ceil(list.length/size)),index=Math.min(page,pages-1),first=index*size
  const shown=list.slice(first,first+size)
  const active=rows.find(r=>r.type===selected)||shown[0]||rows[0]
  const symbols=[...new Set([active?.type,...shown.map(r=>r.type)].filter(Boolean))].join(',')
  useEffect(()=>{
    if(!busy&&!account.demo&&symbols)bind(followMarket(account,shard,symbols.split(',')))
  },[at,account,shard,symbols,busy])
  const tapeList=list.length?list:rows
  const done=rows.filter(r=>r.buyCount!=null).length
  const choose=type=>{
    toggle(false);select(type)
    const index=list.findIndex(r=>r.type===type)
    if(index>=0)go(Math.floor(index/size))
    else{query('');order(null);go(Math.floor(rows.findIndex(r=>r.type===type)/size))}
  }
  if(!active)return <Card>{t('empty')}</Card>
  return <div className="quoteBoard">
    <Tape list={tapeList} active={active} choose={choose} playing={playing} held={paused||held} toggle={toggle} advance={select}/>
    <div className="quotePanels"><PricePanel data={active} hold={hold}/><Book data={active} trade={trade} hold={hold}/></div>
    <Queue feed={feed} rows={rows}/>
    <Picks rows={rows} homes={homes} width={width} choose={choose}/>
    <Card className="record quotesList">
      <div className="title"><ChartNoAxesCombined size={17}/><h2>{t('marketWatch')}</h2>
        <small>{t('loadedBooks')}　{done} / {rows.length}</small>
        <Input type="search" aria-label={t('resource')} placeholder={t('resource')} value={search} onChange={e=>{
          toggle(false);query(e.target.value);go(0);select(null)
        }}/></div>
      <Table><TableHeader><TableRow>{Object.entries(fields).map(([key,label])=>
        <TableHead key={key} aria-sort={sort?.key===key?(sort.desc?'descending':'ascending'):undefined}>
          <button onClick={()=>{order({key,desc:sort?.key===key?!sort.desc:key!=='type'});go(0)}}>
            {t(label)}{sort?.key===key?(sort.desc?' ↓':' ↑'):''}
          </button></TableHead>)}</TableRow></TableHeader>
        <TableBody>{shown.map(r=><TableRow key={r.type} className={r===active?'selected':''} onClick={()=>choose(r.type)}>
          {Object.keys(fields).map(k=><TableCell key={k} className={k==='delta'?sign(r.delta):''}>
            {k==='type'?<button><Resource type={r.type}/></button>:k==='delta'?percent(r.delta):format(r[k])}</TableCell>)}
        </TableRow>)}
        {!shown.length&&<TableRow><TableCell colSpan={11} className="nothing">{t('empty')}</TableCell></TableRow>}
        </TableBody></Table>
      <PageBar index={index} count={list.length} size={size} change={n=>{toggle(false);go(n);select(null)}}/>
    </Card>
    <p className="fine">{t('quoteGuide')}</p>
  </div>
}
