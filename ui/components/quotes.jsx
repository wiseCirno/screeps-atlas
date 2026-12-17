import {Resource} from './resource.jsx'
import {PricePanel} from './price-panel.jsx'
import {Play,Pause,ChevronLeft,ChevronRight,ChartNoAxesCombined,TrendingUp} from 'lucide-react'
import {useEffect,useState} from 'react'
import {Card} from './ui/card'
import {Button} from './ui/button'
import {Input} from './ui/input'
import {Skeleton} from './ui/skeleton'
import {Table,TableHeader,TableBody,TableHead,TableRow,TableCell} from './ui/table'
import {t} from '../i18n.js'
import {num,stamp} from '../common.js'
import {stored,desc,followMarket} from '../app.js'
import {opportunities} from '../quotes.js'
const size=10
const sign=n=>n>0?'rise':n<0?'fall':'flat'
const format=n=>num(n,3)
const percent=n=>n==null?'—':(n>0?'+':'')+num(n,2)+'%'
const fields={type:'resource',reference:'refPrice',latest:'avgDay',delta:'movePct',buyCount:'buyers',sellCount:'sellers',
  bid:'bid',ask:'ask',hi:'histHigh',lo:'histLow',volume:'tradeVol'}

function Tape({list,active,choose,playing,toggle}){
  const pos=Math.max(0,list.findIndex(r=>r.type===active.type))
  const at=offset=>list[(pos+offset+list.length)%list.length]
  return <div className="ticker">
    <Button variant="ghost" size="icon-sm" aria-label={t('previousAsset')} onClick={()=>choose(at(-1).type)}><ChevronLeft/></Button>
    <div className="tickerStrip">{list.slice(0,5).map((_,i)=>{
      const r=at(i)
      return <button key={r.type} className="tickerCell" aria-label={r.type} aria-pressed={i===0} onClick={()=>choose(r.type)}>
        <Resource type={r.type}/><span>{format(r.latest??r.reference)} <b className={sign(r.delta)}>{percent(r.delta)}</b></span>
      </button>
    })}</div>
    <Button variant="ghost" size="icon-sm" aria-label={t('nextAsset')} onClick={()=>choose(at(1).type)}><ChevronRight/></Button>
    <Button variant="outline" size="icon-sm" aria-label={t(playing?'pauseTape':'playTape')} aria-pressed={playing} onClick={()=>toggle(!playing)}>
      {playing?<Pause/>:<Play/>}
    </Button>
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
function Book({data}){
  const sides=[['buy','bid','buyers','demand','rise'],['sell','ask','sellers','supply','fall']]
  return <Card className="orderDepth">
    <div className="title"><h2>{t('orderbook')}</h2><small>{data.type} / Cr{data.bookAt&&' · '+stamp(data.bookAt)}</small></div>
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
        <TableCell><button aria-label={p.type}><Resource type={p.type} compact/></button><small>{t(p.stocked?'inStock':'toProduce')}</small></TableCell>
        <TableCell>{p.home} → {p.to}</TableCell><TableCell>{p.bookAt?stamp(p.bookAt):'—'}</TableCell><TableCell>{num(p.amount)}</TableCell>
        <TableCell>{format(p.price)}</TableCell><TableCell>{num(p.amount*p.basis,2)}</TableCell>
        <TableCell>{num(p.fee)} ⚡</TableCell><TableCell className="rise">+{num(p.margin,2)} Cr</TableCell>
      </TableRow>)}</TableBody></Table>:<p className="fine">{t(available.length?'noSales':'needHome')}</p>}
    <p className="fine">{t('sellGuide')}</p>
  </Card>
}

export function Quotes({account,shard,snapshot,homes,busy}){
  const {at,rows,width}=snapshot
  const [search,query]=useState(''),[page,go]=useState(0),[selected,select]=useState(null)
  const [sort,order]=useState(null),[feed,bind]=useState(null),[playing,toggle]=useState(false)
  const list=rows.filter(r=>r.type.toLowerCase().includes(search.trim().toLowerCase()))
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
  const queue=tapeList.map(r=>r.type).join(',')
  useEffect(()=>{
    if(!playing||!queue)return
    const names=queue.split(',')
    const timer=setInterval(()=>{
      if(!document.hidden)select(current=>names[(names.indexOf(current??active?.type)+1)%names.length])
    },8000)
    return ()=>clearInterval(timer)
  },[playing,queue,active?.type])
  const done=rows.filter(r=>r.buyCount!=null).length
  const choose=type=>{
    toggle(false);select(type)
    const index=list.findIndex(r=>r.type===type)
    if(index>=0)go(Math.floor(index/size))
    else{query('');order(null);go(Math.floor(rows.findIndex(r=>r.type===type)/size))}
  }
  if(!active)return <Card>{t('empty')}</Card>
  return <div className="quoteBoard" data-rising={stored('rising')||'green'}>
    <Tape list={tapeList} active={active} choose={choose} playing={playing} toggle={toggle}/>
    <div className="quotePanels"><PricePanel data={active}/><Book data={active}/></div>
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
            {k==='type'?<button aria-label={r.type}><Resource type={r.type} compact/></button>:k==='delta'?percent(r.delta):format(r[k])}</TableCell>)}
        </TableRow>)}
        {!shown.length&&<TableRow><TableCell colSpan={11} className="nothing">{t('empty')}</TableCell></TableRow>}
        </TableBody></Table>
      <div className="pageBar"><span>{shown.length?first+1:0}–{first+shown.length} / {list.length}</span>
        <Button variant="outline" disabled={!index} onClick={()=>{toggle(false);go(index-1);select(null)}}>{t('before')}</Button>
        <span>{index+1} / {pages}</span>
        <Button variant="outline" disabled={index+1>=pages} onClick={()=>{toggle(false);go(index+1);select(null)}}>{t('after')}</Button>
      </div>
    </Card>
    <p className="fine">{t('quoteGuide')}</p>
  </div>
}
