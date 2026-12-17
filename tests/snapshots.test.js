import 'fake-indexeddb/auto'
import test from 'node:test'
import assert from 'node:assert/strict'
import {Snapshots,lifetime} from '../ui/snapshots.js'
import {snapshotStore} from '../ui/archive.js'

const pref={minutes:60,persist:true}
test('snapshots survive a restart, expire at an hour and allow manual refresh',async()=>{
  assert.equal(lifetime(null),60)
  assert.equal(lifetime('bad'),60)
  assert.equal(lifetime('0'),0)
  const key='a.shard1.conflicts'
  let calls=0
  const fetch=async()=>({at:Date.now(),tick:++calls})
  const first=new Snapshots()
  await Promise.all([first.read(key,pref,fetch),first.read(key,pref,fetch)])
  const second=new Snapshots()
  assert.equal((await second.read(key,pref,fetch)).tick,1)
  assert.equal((await second.read(key,{...pref,force:true},fetch)).tick,2)
  await snapshotStore(key,'put',{at:Date.now()-3600000,tick:2})
  const offline=new Snapshots()
  await assert.rejects(offline.read(key,pref,async()=>{throw 'network'}))
  assert.equal(offline.slot(key).data.tick,2)
  assert.equal((await new Snapshots().read(key,pref,fetch)).tick,3)
})
test('other accounts and shards are isolated, clearing and opt-out do not leak records',async()=>{
  const s=new Snapshots()
  for(const key of ['b.shard1.quotes','c.shard1.quotes','c.shard2.quotes']){
    await s.read(key,pref,async()=>({at:Date.now(),key}))
  }
  await s.forget('b.')
  assert.equal(await snapshotStore('b.shard1.quotes','get'),undefined)
  for(const key of ['c.shard1.quotes','c.shard2.quotes']){
    assert.equal((await snapshotStore(key,'get')).key,key)
  }
  await s.read('d.shard1.quotes',{minutes:0,persist:false},async()=>({at:Date.now()}))
  assert.equal(await snapshotStore('d.shard1.quotes','get'),undefined)
})
test('late requests cannot restore a cleared account',async()=>{
  const s=new Snapshots(),key='gone.shard0.overview'
  let finish
  const work=s.read(key,pref,()=>new Promise(resolve=>{finish=resolve}))
  while(!finish)await new Promise(r=>setImmediate(r))
  await s.forget('gone.')
  finish({at:Date.now()})
  await assert.rejects(work)
  assert.equal(await snapshotStore(key,'get'),undefined)
})
test('restarting a remembered session uses zero API calls for shard list and all five fresh pages',async()=>{
  let calls=0
  globalThis.localStorage={getItem:k=>k==='atlas.remember'?'on':null}
  globalThis.window={__TAURI__:{core:{invoke:async()=>{calls++;throw 'network'}}}}
  globalThis.document=Object.assign(new EventTarget(),{hidden:false,documentElement:{lang:'en'}})
  const {mountBoard,shardNames,clearAccount}=await import('../ui/app.js')
  const user={profile:{id:'x',name:'Tester'}}
  await snapshotStore('x.shards','put',{at:Date.now(),names:['shard0','shard1']})
  for(const page of ['overview','market','quotes','conflicts']){
    await snapshotStore('x.shard1.'+page,'put',{at:Date.now(),rows:[],rooms:[{name:'E1N1',home:true}],area:page})
  }
  assert.deepEqual(await shardNames(user),['shard0','shard1'])
  assert.equal(user.first,'shard1')
  for(const page of ['quotes','overview','market','conflicts','territories']){
    let handle
    const state=await new Promise(resolve=>{
      handle=mountBoard(user,'shard1',page,v=>{if(!v.busy)resolve(v)})
    })
    handle.destroy()
    assert.equal(state.snapshot.area,page==='territories'?'conflicts':page)
  }
  assert.equal(calls,0)
  clearAccount()
})
