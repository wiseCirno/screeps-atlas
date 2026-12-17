import {PageBar} from './navigation-controls.jsx'
import {badgeIcon} from '../badge.js'
import {activityLabels,metrics,orderedOwners} from '../activity.js'
import {desc,readActivity} from '../app.js'
import {useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react'
import {Crosshair} from 'lucide-react'
import {Card} from './ui/card'
import {Button} from './ui/button'
import {Input} from './ui/input'
import {Table,TableHeader,TableBody,TableRow,TableCell,TableHead} from './ui/table'
import {point,mark,world,nearest} from '../world.js'
import {roomURL,num} from '../common.js'
import {t} from '../i18n.js'

export function Emblem({badge}){
  const icon=badgeIcon(badge)
  return icon?<img className="playerBadge" alt="" src={icon}/>:null
}
export function Personal({name,stats,onLocate,badge,children}){
  return <Card className="personal">
    <div className="identity"><Emblem badge={badge}/><b>{name}</b><span>{t('you')}</span></div>
    {stats.map(([label,value])=><div key={label}><span>{t(label)}</span><strong>{value}</strong></div>)}
    {children}
    {onLocate&&<Button aria-label={t('distribution')} variant="ghost" size="icon-sm" onClick={onLocate}><Crosshair/></Button>}
  </Card>
}
function Distribution({data,current,pick,shard}){
  const ref=useRef(),lookup=useRef()
  useLayoutEffect(()=>{
    const ctx=world(ref.current,data)
    lookup.current=new Map()
    for(const p of data.owners){
      for(const [room] of p.rooms){
        mark(ctx,room,data,'#646975',-0.4)
        lookup.current.set(point(room,data).join(','),p)
      }
      for(const room of p.reserved){
        mark(ctx,room,data,'#414650',-0.5)
        lookup.current.set(point(room,data).join(','),p)
      }
    }
    if(!current)return
    for(const name of current.reserved)mark(ctx,name,data,'#f5ae64',1)
    for(const [name] of current.rooms)mark(ctx,name,data,'#65f2d4',1)
  },[data,current])
  const tag=(name,level)=><a key={name} href={roomURL(shard,name)} target="_blank" rel="noreferrer">
    {name}<small>{level?'RCL '+level:t('mines')}</small></a>
  return <Card><div className="title"><h2>{t('distribution')}</h2><small>{data.width} × {data.height}</small></div>
    <div className="matrix"><canvas ref={ref} className="worldMap" aria-label={t('distribution')}
      onClick={e=>{const p=nearest(e,lookup.current,data);if(p)pick(p)}}/></div>
    <div className="mapKey"><span>{t('homes')} · {current?.rooms.length||0}</span>
      <span>{t('mines')} · {current?.reserved.length||0}</span></div>
    {current&&<><h3 className="selectedOwner"><Emblem badge={data.badges?.[current.name]}/>{current.name}</h3>
      <div className="roomTags">{current.rooms.map(([name,level])=>tag(name,level))}
        {current.reserved.map(name=>tag(name,0))}</div></>}
  </Card>
}

function useActivity({snapshot,shard,account,paused,busy}){
  const [state,update]=useState({}),[retry,request]=useState({})
  useEffect(()=>{
    if(account.demo||paused||busy||!snapshot.owners.length)return
    let live=true,timer
    async function load(){
      const columns={}
      for(const metric of metrics){
        if(!live)return
        try{
          columns[metric]=await readActivity(account,shard,snapshot,metric,retry.metric===metric&&retry.snapshot===snapshot)
          if(live)update({snapshot,columns:{...columns}})
        }catch(error){
          if(!live)return
          update({snapshot,columns,error:desc(error),failed:metric})
          if(['limited','network','incomplete'].includes(String(error))){
            timer=setTimeout(()=>request({metric,snapshot}),61000)
          }
          break
        }
      }
    }
    load()
    return ()=>{live=false;clearTimeout(timer)}
  },[snapshot,account,shard,paused,busy,retry])
  if(account.demo)return {columns:snapshot.activity}
  if(state.snapshot!==snapshot)return {columns:{}}
  return {...state,retry:()=>request({metric:state.failed,snapshot})}
}

const size=12
export function Territories(props){
  const {snapshot,shard,account}=props
  const {columns,error,retry}=useActivity(props)
  const players=snapshot.owners
  const mine=players.find(p=>p.self)
  const [search,query]=useState(''),[page,go]=useState(0),[selected,select]=useState(null)
  const [metric,showMetric]=useState('energyHarvested')
  const [order,setOrder]=useState({key:'homes',down:true})
  const sort=metrics.includes(order.key)&&!columns[order.key]?'homes':order.key
  const sorted=useMemo(()=>orderedOwners(players,columns,sort,order.down),[players,columns,sort,order.down])
  const list=useMemo(()=>{
    const q=search.trim().toLowerCase()
    const test=s=>s.toLowerCase().includes(q)
    return sorted.filter(p=>!q||test(p.name)||p.rooms.some(([s])=>test(s))||p.reserved.some(test))
  },[search,sorted])
  const pages=Math.max(1,Math.ceil(list.length/size)),index=Math.min(page,pages-1),first=index*size
  const shown=list.slice(first,first+size)
  const active=shown.find(p=>p.name===selected)??(!selected&&shown.includes(mine)?mine:shown[0])
  function locate(p){
    select(p.name);query('')
    go(Math.max(0,Math.floor(sorted.indexOf(p)/size)))
  }
  function move(i){go(i);select(list[i*size]?.name)}
  function reorder(key){
    if(metrics.includes(key))showMetric(key)
    setOrder({key,down:sort===key?!order.down:key!=='player'})
    select(null);go(0)
  }
  const arrow=key=>sort===key?order.down?' ↓':' ↑':''
  const progress=Object.keys(columns).length
  return <>
    <Personal badge={snapshot.badges?.[account.profile.name]||account.profile.badge} name={account.profile.name} onLocate={mine?()=>locate(mine):null}
      stats={[['myRank',mine?.rank?'#'+mine.rank:'—'],['homes',mine?.rooms.length||0],['mines',mine?.reserved.length||0]]}/>
    {!!players.length&&<Card className="activity">
      <div className="title">
        {active&&<h2><Emblem badge={snapshot.badges?.[active.name]}/>{active.name}</h2>}
        <small>{t('lastDay')}</small>
        <div role="status">{error?<>{error} <Button variant="ghost" onClick={retry}>{t('retry')}</Button></>:
          progress<metrics.length?t('loading')+'… '+progress+' / '+metrics.length:t('activityHint')}</div>
      </div>
      <div className="activityGrid">{metrics.map(key=>
        <button key={key} type="button" disabled={!columns[key]} aria-pressed={sort===key} onClick={()=>reorder(key)}>
          <span>{t(activityLabels[key])}{arrow(key)}</span><strong>{num(columns[key]?.[active?.name])}</strong>
        </button>)}</div>
    </Card>}
    <div className="battleLayout">
      <Card className="record ownerList">
        <div className="title"><h2>{t('ownership')}</h2><small>{num(list.length)}</small>
          <Input type="search" value={search} aria-label={t('find')} placeholder={t('find')} onChange={e=>{
            query(e.target.value);select(null);go(0)
          }}/></div>
        <Table><TableHeader><TableRow><TableHead>#</TableHead>{['player','homes','RCL 8','mines',metric].map(k=>
          <TableHead key={k} aria-sort={k===sort?(order.down?'descending':'ascending'):undefined}>
            <button disabled={k===metric&&!columns[k]} onClick={()=>reorder(k)}>
              {t(activityLabels[k]||k)}{arrow(k)||' ↕'}
            </button>
          </TableHead>)}</TableRow></TableHeader>
          <TableBody>{shown.map(p=><TableRow key={p.name} className={p===active?'selected':''} onClick={()=>select(p.name)}>
            <TableCell className="position">{String(p.rank).padStart(2,'0')}</TableCell>
            <TableCell><button type="button" aria-pressed={p===active}><Emblem badge={snapshot.badges?.[p.name]}/>{p.name}</button>{p.self&&<em>{t('you')}</em>}</TableCell>
            <TableCell><b>{num(p.rooms.length)}</b><div className="intensity"><i style={{width:100*p.rooms.length/players[0].rooms.length+'%'}}/></div></TableCell>
            <TableCell>{p.rooms.filter(([,n])=>n===8).length}</TableCell>
            <TableCell>{p.reserved.length}</TableCell>
            <TableCell>{num(columns[metric]?.[p.name])}</TableCell>
          </TableRow>)}
          {!shown.length&&<TableRow><TableCell className="nothing" colSpan={6}>{t('empty')}</TableCell></TableRow>}</TableBody>
        </Table>
        <PageBar index={index} count={list.length} size={size} change={move}/>
      </Card>
      <div className="atlas"><Distribution data={snapshot} current={active} pick={locate} shard={shard}/>
        <p className="fine">{t('territoryNote')}</p></div>
    </div>
  </>
}
