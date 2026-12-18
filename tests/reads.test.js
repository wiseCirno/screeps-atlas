import assert from 'node:assert/strict'
import test from 'node:test'
import {createReads} from '../ui/reads.js'
import {overview,market} from '../ui/data.js'
import {discover} from '../ui/trading.js'

const pause=ms=>new Promise(done=>setTimeout(done,ms))
const account={session:1}
const shard='shard1'
const stats=Object.fromEntries(['energyHarvested','energyConstruction','energyCreeps','energyControl',
  'creepsProduced','creepsLost','powerProcessed','pvpDamage'].map(k=>[k,Array.from({length:8},(_,i)=>({endTime:i,value:1}))]))
const objects=[{type:'controller',user:'me',level:8},
  {type:'terminal',user:'me',storeCapacity:300000,store:{energy:30000}}]

test('same login and route collapse during a refresh, then respect shard, expiry, bucket and invalidation',async()=>{
  let now=10800000-1000,n=0
  const pool=createReads(async()=>++n,{clock:()=>now})
  const get=(s=shard,force=false,user=account)=>pool.read(user,s,'objects','W1S1',{force})
  assert.deepEqual(await Promise.all([get(),get(),get(shard,true)]),[1,1,1])
  assert.equal(await get(),1)
  assert.equal(await get('shard2'),2)
  assert.equal(await get(shard,false,{session:2}),3)
  assert.equal(await get(shard,true),4)
  pool.invalidate(account,shard,'objects','W1S1')
  assert.equal(await get(),5)
  await pool.read(account,shard,'history','W1S1')
  now+=2000
  assert.equal(await pool.read(account,shard,'history','W1S1'),7)
  assert.equal(await get(),5)
  now+=120000
  assert.equal(await get(),8)
  assert.equal(await pool.read(account,shard,'playerRooms','p'),9)
  assert.equal(await pool.read(account,'shard2','playerRooms','p'),9)
})

test('UI jobs pass queued scans and cancelled work never enters the native gateway',async()=>{
  const seen=[]
  const pool=createReads(async(a,s,k,arg)=>{seen.push(arg);await pause(1);return arg},{limit:1})
  const read=(arg,priority,active)=>pool.read(account,shard,'objects',arg,{priority,active})
  const results=await Promise.allSettled([read('first',1),read('cancel',1,()=>false),read('batch',0),
    read('interactive',3),read('both',1,()=>false),read('both',2)])
  assert.deepEqual(seen,['first','interactive','both','batch'])
  assert.equal(results[1].reason,'cancelled')
  assert.equal(results[5].value,'both')
  const stale=read('late',3)
  pool.clear(account)
  await assert.rejects(stale,e=>e==='cancelled')
  assert.equal(await read('late',3),'late')
  assert.equal(seen.filter(x=>x==='late').length,2)
})

test('failed shared reads release slots and can be requested again',async()=>{
  let n=0
  const pool=createReads(async()=>{if(++n===1)throw 'limited';return 'ok'})
  const read=()=>pool.read(account,shard,'objects','E1S2')
  const errors=await Promise.allSettled([read(),read(),read()])
  assert.ok(errors.every(r=>r.reason==='limited'))
  assert.equal(await read(),'ok')
  assert.equal(n,2)
})

test('60-room scan streams partial results, caps concurrency and reuses all warm terminal reads',async()=>{
  const names=Array.from({length:60},(_,i)=>'E'+i+'S0')
  const calls={}
  let active=0,peak=0,first,resolveMap
  const map=new Promise(resolve=>{resolveMap=resolve})
  const pool=createReads(async(a,s,k,arg)=>{
    calls[k]=(calls[k]||0)+1
    peak=Math.max(peak,++active)
    await pause(Number(arg?.match?.(/\d+/)?.[0]||0)%3+1)
    active--
    switch(k){
      case 'me':return {id:'me'}
      case 'overview':return {shards:{[s]:{rooms:names}}}
      case 'playerRooms':return {shards:{[s]:names}}
      case 'objects':return {objects}
      case 'history':return {stats}
      case 'terrain':return {terrain:[{room:arg,terrain:'0'.repeat(2500)}]}
      case 'time':return {time:100}
      default:throw Error(k)
    }
  })
  const read=Object.assign((k,arg)=>pool.read(account,shard,k,arg),{shard})
  const scan=()=>discover(read,shard,'me',()=>true,()=>{})
  const tiles={}
  const view=await overview(read,tiles,()=>map,()=>{},partial=>{
    if(!first){first=partial.rooms.length;resolveMap({reservations:[],ownersAvailable:true})}
  })
  assert.equal(first,1)
  assert.equal(peak,3)
  assert.deepEqual(view.rooms.map(r=>r.name),names)
  assert.equal(view.history[0].energyHarvested,60)
  assert.equal((await scan()).list.length,60)
  const warm={...calls}
  const [a,b]=await Promise.all([scan(),scan()])
  assert.equal(a.list.length+b.list.length,120)
  assert.deepEqual(calls,warm)
  assert.equal(calls.playerRooms,1)
  assert.equal(calls.objects,60)
  pool.invalidate(account,shard,'objects',names[3])
  await scan()
  assert.equal(calls.objects,61)
  await overview(read,tiles,()=>map)
  assert.equal(calls.terrain||0,0)
  assert.equal(calls.history,60)
})

test('one failed home cannot become a complete overview, slow/failed peers need not mask usable terminals',async()=>{
  const names=['E0S0','E1S0','E2S0','E3S0']
  const read=Object.assign(async(k,arg)=>{
    if(k==='objects'&&arg===names[1])throw 'network'
    return {me:{id:'me'},overview:{shards:{[shard]:{rooms:names}}},objects:{objects},history:{stats},
      terrain:{},playerRooms:{shards:{[shard]:names}}}[k]
  },{shard})
  let preview
  await assert.rejects(overview(read,{},async()=>({reservations:[],ownersAvailable:true}),()=>{},data=>preview=data),
    e=>e==='network')
  assert.deepEqual(preview.skipped,[names[1]])
  const result=await discover(read,shard,'me',()=>true,()=>{})
  assert.equal(result.missed,1)
  assert.equal(result.list.length,3)
})

test('ledger reuses only relevant market prices and refreshes stale cost inputs',async()=>{
  const calls=[]
  const call=Object.assign(async kind=>{
    calls.push(kind)
    if(kind==='ledger')return {page:0,list:[],hasMore:false}
    if(kind==='price')return {stats:[{date:'2026-12-17',volume:5,avgPrice:20}]}
    throw Error(kind)
  },{shard})
  const db={w:202,rows:{},prices:{}}
  const quotes=['energy','oxidant'].map(type=>({type,historyAt:Date.now(),history:[
    {date:'2026-12-16',volume:12,price:8},{date:'2026-12-17',volume:0,price:0}
  ]}))
  await market(call,db,()=>{},60000,30,quotes)
  assert.deepEqual(calls,['ledger'])
  assert.deepEqual(Object.keys(db.prices),['energy'])
  assert.deepEqual(db.prices.energy.days,{'2026-12-16':8})
  db.prices.energy.at-=120000
  await market(call,db,()=>{},60000,30)
  assert.deepEqual(calls,['ledger','ledger','price'])
  assert.equal(db.prices.energy.days['2026-12-17'],20)
})

test('dashboard, ranking, terrain, transfer and trade share reads across actual view changes',async t=>{
  const calls=[],names=['E0S0','W0N0']
  let offline=false
  const profile={id:'me',name:'Tester',badge:null}
  const user={profile,session:1}
  const invoke=async(cmd,{kind,arg})=>{
    if(cmd==='mcp_control')return true
    assert.equal(cmd,'read')
    calls.push(kind)
    if(offline)throw 'network'
    switch(kind){
      case 'me':return profile
      case 'overview':return {shards:{[shard]:{rooms:names}}}
      case 'world':return {width:2,height:2}
      case 'map':return {users:{me:{username:profile.name}},gameTime:300,
        stats:Object.fromEntries(arg.map(n=>[n,names.includes(n)?{own:{level:8,user:'me'}}:{}]))}
      case 'seasons':return {seasons:[{_id:'2026-12'}]}
      case 'rank':return {rank:5}
      case 'recent':return {pvp:{}}
      case 'playerRooms':return {shards:{[shard]:names}}
      case 'objects':return {objects}
      case 'time':return {time:300}
      case 'history':return {stats}
      case 'terrain':return {terrain:[{room:arg,terrain:'0'.repeat(2500)}]}
      case 'orderbook':return {list:[]}
      default:throw Error(kind)
    }
  }
  globalThis.localStorage={getItem:()=>null}
  globalThis.window={__TAURI__:{core:{invoke}}}
  globalThis.document=Object.assign(new EventTarget(),{hidden:false,documentElement:{lang:'en'}})
  const app=await import('../ui/app.js')
  t.after(()=>{app.clearAccount();delete globalThis.window;delete globalThis.localStorage;delete globalThis.document})
  function open(page){
    let handle
    return new Promise(resolve=>{
      handle=app.mountBoard(user,shard,page,state=>{
        if(!state.busy)resolve(state)
      })
    }).finally(()=>handle.destroy())
  }
  const first=await open('overview')
  assert.equal(first.snapshot.rooms.length,2)
  assert.equal(first.snapshot.preview,undefined)
  assert.equal(calls.filter(x=>x==='me').length,1)
  assert.equal(calls.includes('terrain'),false)
  const snapshotReads=[...calls]
  for(const page of ['conflicts','territories','overview'])assert.ok((await open(page)).snapshot)
  assert.deepEqual(calls,snapshotReads)
  const inspect=()=>app.roomTerrain(user,shard,names[0])
  const scan=()=>discover((k,arg)=>app.terminalRead(user,shard,k,arg),shard,'me',()=>true,()=>{})
  const book=()=>app.fetchBook(user,shard,'energy')
  await Promise.all([inspect(),inspect(),scan(),scan(),book(),book()])
  assert.deepEqual(calls.slice(snapshotReads.length).sort(),['orderbook','playerRooms','terrain'])
  const before=calls.length
  await Promise.all([inspect(),book(),scan()])
  assert.equal(calls.length,before)
  app.changedTerminals(user,shard,{home:names[0]})
  await scan()
  assert.deepEqual(calls.slice(before),['objects'])
  offline=true
  const result=await new Promise(resolve=>{
    let refreshing=false
    const board=app.mountBoard(user,shard,'overview',state=>{
      if(refreshing&&!state.busy){board.destroy();resolve(state)}
    })
    refreshing=true
    board.refresh()
  })
  assert.equal(result.error,'network')
  assert.equal(result.snapshot,first.snapshot)
})
