import {badgeIcon} from '../badge.js'
import {useLayoutEffect,useMemo,useRef,useState} from 'react'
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

const size=12
export function Territories({snapshot,shard,account}){
  const players=snapshot.owners
  const mine=players.find(p=>p.self)
  const [search,query]=useState(''),[page,go]=useState(0),[selected,select]=useState(null)
  const list=useMemo(()=>{
    const q=search.trim().toLowerCase()
    const test=s=>s.toLowerCase().includes(q)
    return players.filter(p=>p.rooms.length&&(!q||test(p.name)||p.rooms.some(([s])=>test(s))||p.reserved.some(test)))
  },[search,players])
  const pages=Math.max(1,Math.ceil(list.length/size)),index=Math.min(page,pages-1),first=index*size
  const shown=list.slice(first,first+size)
  const active=(search?list:players).find(p=>p.name===selected)??(search?list[0]:mine??players[0])
  function locate(p){
    select(p.name);query('')
    go(Math.max(0,Math.floor(players.indexOf(p)/size)))
  }
  function move(i){go(i);select(list[i*size]?.name)}
  return <>
    <Personal badge={snapshot.badges?.[account.profile.name]||account.profile.badge} name={account.profile.name} onLocate={mine?()=>locate(mine):null}
      stats={[['myRank',mine?.rank?'#'+mine.rank:'—'],['homes',mine?.rooms.length||0],['mines',mine?.reserved.length||0]]}/>
    <div className="battleLayout">
      <Card className="record ownerList">
        <div className="title"><h2>{t('ownership')}</h2><small>{num(list.length)}</small>
          <Input type="search" value={search} aria-label={t('find')} placeholder={t('find')} onChange={e=>{
            query(e.target.value);select(null);go(0)
          }}/></div>
        <Table><TableHeader><TableRow>{['#','player','homes','RCL 8','mines'].map(k=>
          <TableHead key={k}>{t(k)}{k==='homes'?' ↓':''}</TableHead>)}</TableRow></TableHeader>
          <TableBody>{shown.map(p=><TableRow key={p.name} className={p===active?'selected':''} onClick={()=>select(p.name)}>
            <TableCell className="position">{String(p.rank).padStart(2,'0')}</TableCell>
            <TableCell><button type="button" aria-pressed={p===active}><Emblem badge={snapshot.badges?.[p.name]}/>{p.name}</button>{p.self&&<em>{t('you')}</em>}</TableCell>
            <TableCell><b>{num(p.rooms.length)}</b><div className="intensity"><i style={{width:100*p.rooms.length/players[0].rooms.length+'%'}}/></div></TableCell>
            <TableCell>{p.rooms.filter(([,n])=>n===8).length}</TableCell>
            <TableCell>{p.reserved.length}</TableCell>
          </TableRow>)}
          {!shown.length&&<TableRow><TableCell className="nothing" colSpan={5}>{t('empty')}</TableCell></TableRow>}</TableBody>
        </Table>
        <div className="pageBar"><span>{shown.length?first+1:0}–{first+shown.length} / {num(list.length)}</span>
          <Button variant="outline" disabled={!index} onClick={()=>move(index-1)}>{t('before')}</Button>
          <span>{index+1} / {pages}</span>
          <Button variant="outline" disabled={index+1>=pages} onClick={()=>move(index+1)}>{t('after')}</Button></div>
      </Card>
      <div className="atlas"><Distribution data={snapshot} current={active} pick={locate} shard={shard}/>
        <p className="fine">{t('territoryNote')}</p></div>
    </div>
  </>
}
