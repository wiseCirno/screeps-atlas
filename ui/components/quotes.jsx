import {useEffect,useState} from 'react'
import {ChartNoAxesCombined,TrendingUp} from 'lucide-react'
import {Card} from './ui/card'
import {Button} from './ui/button'
import {Input} from './ui/input'
import {Skeleton} from './ui/skeleton'
import {Table,TableHeader,TableBody,TableHead,TableRow,TableCell} from './ui/table'
import {t} from '../i18n.js'
import {num} from '../common.js'
import {stored,desc,detailFor} from '../app.js'
import {opportunities} from '../quotes.js'
const size=10
const sign=n=>n>0?'rise':n<0?'fall':'flat'
const format=n=>num(n,3)
const percent=n=>n==null?'—':(n>0?'+':'')+num(n,2)+'%'
const fields={type:'resource',reference:'refPrice',latest:'avgDay',delta:'movePct',buyCount:'buyers',sellCount:'sellers',
  bid:'bid',ask:'ask',hi:'histHigh',lo:'histLow',volume:'tradeVol'}

function History({data}){
  const [day,setDay]=useState(null)
  const {history=[],lo,hi,delta,type,reference}=data
  const point=history[day]||history.at(-1)
  const peak=Math.max(1,...history.map(p=>p.volume))
  const x=i=>history.length===1?300:14+572*i/(history.length-1)
  const y=p=>hi===lo?80:14+(hi-p.price)*121/(hi-lo)
  const line=history.map((p,i)=>(i?'L':'M')+x(i)+' '+y(p)).join(' ')
  return <Card className="assetChart">
    <div className="quoteLead"><h2>{type}</h2><strong>{format(point?.price??reference)} <small>Cr</small></strong>
      <b className={sign(delta)}>{percent(delta)}</b></div>
    <div className="quoteLegend"><span>{t('historyWindow')}</span><span>{point?.date} · {num(point?.volume)}</span></div>
    {!point?(data.buyCount==null&&!data.loadError?<Skeleton className="plotWait"/>:<div className="plotWait">{t('statsUnavailable')}</div>):
      <div className={'quoteChart '+sign(delta)}>
        <svg viewBox="0 0 600 200" preserveAspectRatio="none" aria-label={t('historyWindow')} role="img">
          <defs><linearGradient id="priceFill" x2="0" y2="1"><stop stopColor="currentColor" stopOpacity=".23"/>
            <stop offset="100%" stopColor="currentColor" stopOpacity=".01"/></linearGradient></defs>
          {[15,55,95,135,193].map(n=><path key={n} d={'M0 '+n+'h600'} stroke="var(--line)" strokeDasharray="3 4"/>)}
          <path d={line+' L'+x(history.length-1)+' 148 L14 148Z'} fill="url(#priceFill)"/>
          <path d={line} stroke="currentColor" strokeWidth="2" strokeLinejoin="round" fill="none"/>
          {history.map((p,i)=><g key={p.date} onClick={()=>setDay(i)}>
            <rect x={x(i)-8} y={193-p.volume/peak*36} height={p.volume/peak*36} width={16} rx={2}
              className={sign(p.price-(history[i-1]?.price??p.price))} fill="currentColor" opacity=".7"/>
            <circle cx={x(i)} cy={y(p)} r={p===point?4:2} fill="currentColor"/>
            <rect x={x(i)-16} width="32" height="200" fill="transparent" cursor="pointer"/>
          </g>)}
        </svg>
        <div className="quoteAxis">{history.map((p,i)=>((i%4===0&&i<history.length-2)||i===history.length-1)&&<span key={i}>{p.date.slice(5)}</span>)}</div>
      </div>}
    <div className="quoteLegend"><span>{t('histLow')}　{format(lo)}</span><span>{t('histHigh')}　{format(hi)}</span></div>
  </Card>
}

function Book({data}){
  const sides=[['buy','bid','buyers','demand','rise'],['sell','ask','sellers','supply','fall']]
  return <Card className="orderDepth">
    <div className="title"><h2>{t('orderbook')}</h2><small>{data.type} / Cr</small></div>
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
      <TableHeader><TableRow>{['resource','quoteRoute','quoteQty','price','materials','freightCost','estimatedEdge'].map(k=>
        <TableHead key={k}>{t(k)}</TableHead>)}</TableRow></TableHeader>
      <TableBody>{picks.map(p=><TableRow key={p.type} onClick={()=>choose(p.type)}>
        <TableCell><button>{p.type}</button><small>{t(p.stocked?'inStock':'toProduce')}</small></TableCell>
        <TableCell>{p.home} → {p.to}</TableCell><TableCell>{num(p.amount)}</TableCell>
        <TableCell>{format(p.price)}</TableCell><TableCell>{num(p.amount*p.basis,2)}</TableCell>
        <TableCell>{num(p.fee)} ⚡</TableCell><TableCell className="rise">+{num(p.margin,2)} Cr</TableCell>
      </TableRow>)}</TableBody></Table>:<p className="fine">{t(available.length?'noSales':'needHome')}</p>}
    <p className="fine">{t('sellGuide')}</p>
  </Card>
}

export function Quotes({account,shard,snapshot,homes,busy}){
  const {at,rows,width}=snapshot
  const [search,query]=useState(''),[page,go]=useState(0),[selected,select]=useState(null)
  const [sort,order]=useState(null),[fault,fail]=useState('')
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
    if(busy||account.demo||!symbols)return
    let stopped=false
    async function hydrate(){
      fail('')
      for(const type of symbols.split(',')){
        if(stopped)return
        try{await detailFor(account,shard,at,type)}
        catch(e){
          if(stopped||e==='cancelled')return
          fail(String(e))
          if(e==='limited'||e==='denied'||e==='network')return
        }
      }
    }
    const timer=setTimeout(hydrate,300)
    return ()=>{stopped=true;clearTimeout(timer)}
  },[at,account,shard,symbols,busy])
  const done=rows.filter(r=>r.buyCount!=null).length
  const choose=type=>{
    select(type)
    const index=list.findIndex(r=>r.type===type)
    if(index>=0)go(Math.floor(index/size))
    else{query('');order(null);go(Math.floor(rows.findIndex(r=>r.type===type)/size))}
  }
  if(!active)return <Card>{t('empty')}</Card>
  return <div className="quoteBoard" data-rising={stored('rising')||'green'}>
    <div className="quotePanels"><History key={active.type+':'+at} data={fault?{...active,loadError:true}:active}/><Book data={fault?{...active,loadError:true}:active}/></div>
    {fault&&<p className="quoteError" role="alert">{desc(fault)}</p>}
    <Picks rows={rows} homes={homes} width={width} choose={choose}/>
    <Card className="record quotesList">
      <div className="title"><ChartNoAxesCombined size={17}/><h2>{t('marketWatch')}</h2>
        <small>{t('loadedBooks')}　{done} / {rows.length}</small>
        <Input type="search" aria-label={t('resource')} placeholder={t('resource')} value={search} onChange={e=>{
          query(e.target.value);go(0);select(null)
        }}/></div>
      <Table><TableHeader><TableRow>{Object.entries(fields).map(([key,label])=>
        <TableHead key={key} aria-sort={sort?.key===key?(sort.desc?'descending':'ascending'):undefined}>
          <button onClick={()=>{order({key,desc:sort?.key===key?!sort.desc:key!=='type'});go(0)}}>
            {t(label)}{sort?.key===key?(sort.desc?' ↓':' ↑'):''}
          </button></TableHead>)}</TableRow></TableHeader>
        <TableBody>{shown.map(r=><TableRow key={r.type} className={r===active?'selected':''} onClick={()=>select(r.type)}>
          {Object.keys(fields).map(k=><TableCell key={k} className={k==='delta'?sign(r.delta):''}>
            {k==='type'?<button>{r.type}</button>:k==='delta'?percent(r.delta):format(r[k])}</TableCell>)}
        </TableRow>)}
        {!shown.length&&<TableRow><TableCell colSpan={11} className="nothing">{t('empty')}</TableCell></TableRow>}
        </TableBody></Table>
      <div className="pageBar"><span>{shown.length?first+1:0}–{first+shown.length} / {list.length}</span>
        <Button variant="outline" disabled={!index} onClick={()=>{go(index-1);select(null)}}>{t('before')}</Button>
        <span>{index+1} / {pages}</span>
        <Button variant="outline" disabled={index+1>=pages} onClick={()=>{go(index+1);select(null)}}>{t('after')}</Button>
      </div>
    </Card>
    <p className="fine">{t('quoteGuide')}</p>
  </div>
}
