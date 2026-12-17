import 'fake-indexeddb/auto'
import assert from 'node:assert/strict'
import test from 'node:test'
import {historyOptions,retentionDays,compact,archive,writeQuotes,readQuotes,snapshotStore} from '../ui/archive.js'
import {resourceName} from '../ui/resources.js'
import {mergeDetail} from '../ui/market-feed.js'
import {roomSnapshot,powerLevel,statement} from '../ui/logic.js'
import {badgeIcon} from '../ui/badge.js'

const now=Date.now(),day=86400000
const badge={type:18,param:16,flip:false,color1:9,color2:11,color3:18}
const records=new Map([['atlas.remember','on']])
globalThis.localStorage={getItem:key=>records.get(key)??null,setItem:(k,v)=>records.set(k,v)}
globalThis.document=Object.assign(new EventTarget(),{hidden:false,documentElement:{lang:'en'}})
const calls=[]
globalThis.window={__TAURI__:{core:{invoke:async(_,params)=>{
  calls.push(params.kind)
  switch(params.kind){
    case 'me':return {id:'A',name:'Tester',badge}
    case 'world':return {width:2,height:2}
    case 'map':return {gameTime:123,stats:{E0N0:{},E0S0:{own:{user:'A',level:8},pvpDamage180:[{user:'A',value:100}]},W0N0:{},W0S0:{}},users:{A:{username:'Tester',badge}}}
    case 'recent':return {}
    default:throw 'network'
  }
}}}}
const {shardNames,mountBoard,saveOptions,forgetViews,clearAccount}=await import('../ui/app.js')
const account={session:1,profile:{id:'A',name:'Tester'}}
const open=async(page)=>{
  let view
  try{
    return await new Promise(resolve=>{
      view=mountBoard(account,'shard1',page,v=>{if(!v.busy)resolve(v)})
    })
  }finally{view.destroy()}
}
test('GPL boundaries, current level progress and independent power stocks',()=>{
  assert.deepEqual(powerLevel(0),{level:0,progress:0,goal:1000,remaining:1000})
  assert.deepEqual(powerLevel(4000),{level:2,progress:0,goal:5000,remaining:5000})
  assert.equal(powerLevel(8999).remaining,1)
  assert.equal(powerLevel(9000).level,3)
  assert.equal(powerLevel(null),null)
  const r=roomSnapshot([{type:'controller',user:'A'}, {type:'powerSpawn',user:'A',store:{power:20}},
    {type:'storage',user:'A',store:{power:400}}, {type:'terminal',user:'B',store:{power:200}}],'A',true)
  assert.deepEqual([r.powerStock,r.powerBuffer,r.powerSpawns],[400,20,1])
})
test('upgrading a cached login refreshes missing badges on both rankings in one map scan',async()=>{
  await snapshotStore('A.shards','put',{at:now,names:['shard1'],first:'shard1'})
  await snapshotStore('A.shard1.conflicts','put',{at:now,rows:[],owners:[]})
  await shardNames(account)
  assert.ok(badgeIcon(account.profile.badge))
  for(const page of ['conflicts','territories']){
    const {snapshot}=await open(page)
    assert.ok(badgeIcon(snapshot.badges[snapshot.owners[0].name]))
    assert.ok(badgeIcon(snapshot.badges[snapshot.rows[0].parts[0].name]))
  }
  assert.deepEqual(calls,['me','world','map','recent'])
  clearAccount()
})
test('display names are consistent and retain chemical symbols',()=>{
  assert.deepEqual(['oxidant','K','battery','XKH2O','ghodium_melt','XLH2O','zynthium/bar'].map(resourceName),
    ['Oxidant','K','Battery','XKH2O','Ghodium Melt','XLH2O','Zynthium Bar'])
})
test('local histories default to 30 days and migrate each old setting independently',()=>{
  assert.deepEqual(retentionDays,[0,30,90,365,-1])
  assert.deepEqual(historyOptions(),{ledger:30,quotes:30})
  assert.deepEqual(historyOptions({keep:true}),{ledger:30,quotes:30})
  assert.deepEqual(historyOptions({keep:false}),{ledger:0,quotes:30})
  assert.deepEqual(historyOptions({ledger:37,quotes:0}),{ledger:30,quotes:0})
  assert.deepEqual(historyOptions({ledger:-1,quotes:37}),{ledger:-1,quotes:30})
  assert.deepEqual(historyOptions({ledger:90,quotes:365}),{ledger:90,quotes:365})
})
test('archiving 30 days removes expired trades without changing early sale costs on restart',()=>{
  const shard='shard1'
  const sale={kind:'market.sell',type:'oxidant',amount:100,at:now-29*day,change:9000,pays:false,shard}
  const buy={kind:'market.buy',type:'O',amount:500,at:now-33*day,change:-2500,pays:false,shard}
  const prices={energy:{days:{[new Date(sale.at).toISOString().slice(0,10)]:2}}}
  const raw={rows:{sale,buy},prices}
  const saved=compact(compact(raw,shard,now),shard,now)
  assert.deepEqual(Object.keys(saved.rows),['sale'])
  assert.ok(statement(raw,shard,now)[0].profit>0)
  assert.deepEqual(statement(saved,shard,now),statement(raw,shard,now))
  assert.deepEqual(compact(saved,shard,now+5*day).basis,{})
})
test('fresh pre-upgrade market snapshots migrate offline with only the last 30 days',async()=>{
  const key='A.shard1',sample=[now-29*day,12]
  const data={at:now,width:100,rows:[{type:'H',samples:[[now-31*day,11],sample]}]}
  // The recommendations panel also reads room inventories from Overview.
  await snapshotStore(key+'.overview','put',{at:now,rooms:[]})
  await snapshotStore(key+'.quotes','put',data)
  const before=calls.length
  assert.deepEqual((await open('quotes')).snapshot.rows[0].samples,[sample])
  assert.equal(await snapshotStore(key+'.quotes','get'),undefined)
  clearAccount()
  assert.deepEqual((await open('quotes')).snapshot.rows[0].samples,[sample])
  assert.equal(calls.length,before)
  await writeQuotes(key,null,0)
  clearAccount()
})
test('independent archives survive snapshot clearing, scope changes and restarts',async()=>{
  const key='A.shard1'
  const old=now-480*day
  const r={id:'one',at:old,shard:'shard1',kind:'market.sell',amount:10,type:'H',change:200,pays:false}
  const ledger={rows:{one:r,two:{...r,shard:'shard2'}},at:now,prices:{},complete:true}
  const quote={type:'X',samples:[[old,41]],history:[{date:new Date(old).toISOString().slice(0,10),price:11,volume:1}]}
  assert.equal(statement(ledger,'shard1',now).length,0)
  assert.equal(statement(ledger,'shard1',now,-1).length,1)
  await saveOptions(account,'shard1',{ledger:-1,quotes:-1})
  await archive(key,'put',compact(ledger,'shard1',now,-1))
  await writeQuotes(key,{at:now,width:100,rows:[quote,{type:'Y'}]},-1)
  const book=mergeDetail(quote,'orderbook',{list:[{type:'buy',price:3,amount:1},{type:'sell',price:5,amount:2}]},now,-1)
  await writeQuotes(key,null,-1,book)
  assert.equal((await readQuotes(key,-1)).rows.length,2)
  assert.equal(await readQuotes('A.shard2',-1),undefined)
  await forgetViews(account)
  clearAccount()
  const q=await open('quotes')
  assert.deepEqual(q.snapshot.rows[0].samples,[[old,41],[now,4]])
  const f=await open('market')
  assert.equal(f.snapshot.rows.length,1)
  assert.equal(f.snapshot.rows[0].at,old)
  await saveOptions(account,'shard1',{ledger:-1,quotes:30})
  assert.deepEqual((await readQuotes(key,-1)).rows[0].samples,[[now,4]])
  await saveOptions(account,'shard1',{ledger:-1,quotes:0})
  assert.equal(await readQuotes(key,-1),undefined)
  assert.equal((await archive(key,'get')).rows.one.at,old)
  await saveOptions(account,'shard1',{ledger:0,quotes:0})
  assert.equal(await archive(key,'get'),undefined)
  clearAccount()
})
test('forever preserves history beyond both old truncation limits',()=>{
  const samples=Array.from({length:2400},(_,i)=>[now-(2400-i)*3600000,1])
  const history=Array.from({length:240},(_,i)=>({date:new Date(now-(240-i)*day).toISOString().slice(0,10),price:20,volume:3}))
  const priced=mergeDetail({history,samples},'price',{stats:[]},now,-1)
  const book=mergeDetail(priced,'orderbook',{list:[]},now,-1)
  assert.equal(book.samples.length,2400)
  assert.equal(book.history.length,240)
})
test('cached records from the previous version remain readable offline',async()=>{
  const key='A.shard1'
  records.set('atlas.'+key,JSON.stringify({keep:true}))
  const row={id:'old',at:now-day,kind:'market.buy',type:'H',change:-1,amount:1,shard:'shard1',pays:false}
  await archive(key,'put',{rows:{old:row},prices:{},complete:true})
  const state=await open('market')
  assert.equal(state.error,'network')
  assert.equal(state.snapshot.rows[0].change,-1)
  assert.equal(state.snapshot.rows[0].at,row.at)
  assert.ok(badgeIcon(JSON.stringify({...badge,type:'18'})))
  clearAccount()
})
