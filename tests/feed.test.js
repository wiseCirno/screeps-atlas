import assert from 'node:assert/strict'
import test from 'node:test'
import {createBookCache,createFeed,mergeDetail,nextTask,nextAllowance,retainQuotes,minute} from '../ui/market-feed.js'
import {priceSeries,studies,overlays,lowerStudies,ema} from '../ui/indicators.js'
import {badgeIcon} from '../ui/badge.js'
import {recipes} from '../ui/logic.js'
import {resourceIcon} from '../ui/resources.js'
const hour=60*minute
test('83 books and histories load without page changes after a quota reset and restart',async()=>{
  let now=100*hour,start=now,task,scans=0,restarted=false,turns=0
  const types=Array.from({length:83},(_,i)=>'res'+i)
  const index=()=>({at:now,rows:types.map(type=>({type}))})
  let data=index()
  const count={},due={}
  const setup=()=>createFeed({
    get:()=>({data,ttl:hour}),clock:()=>now,due,
    schedule(fn,ms){task=async()=>{task=null;now+=ms;await fn()}},unschedule(){task=null},
    async read(kind,type){
      const window=Math.floor(now/hour)
      const k=kind+window
      count[k]=(count[k]||0)+1
      assert.ok(count[k]<=(kind==='orderbook'?48:57))
      if(scans===0)assert.equal(type,'res82')
      scans++
      return {list:[],stats:[],quota:{remaining:60-count[k],reset:(window+1)*3600}}
    },
    async commit(kind,type,res,time){
      data.rows=data.rows.map(r=>r.type===type?mergeDetail(r,kind,res,time):r)
    }
  })
  let runner=setup()
  runner.prioritize(['res82','res0'])
  while(task&&scans<200&&++turns<500){
    await task()
    if(scans===18&&!restarted){
      restarted=true
      runner.pause(true);assert.equal(task,null)
      runner.stop()
      data=structuredClone(data);runner=setup()
      runner.prioritize(['res82'])
    }
    if(now-data.at>=hour)data=retainQuotes(index(),data)
    if(data.rows.every(r=>r.bookAt&&r.historyAt))break
  }
  runner.stop()
  assert.equal(data.rows.filter(r=>r.bookAt&&r.historyAt).length,83)
  assert.ok(now-start>=hour&&now-start<3*hour)
  assert.ok(scans<200)
})
test('server budget, cancellation, missing books and refresh timestamps are respected',async()=>{
  const now=9*hour,reset=(now+10000)/1000
  assert.equal(nextAllowance({remaining:1,reset},now,true),reset*1000+2000)
  assert.equal(nextAllowance({remaining:12,reset},now,true,'orderbook'),reset*1000+2000)
  const data={at:now,rows:[{type:'A',historyAt:now,bookAt:now-60},{type:'B',historyAt:now}]}
  assert.equal(nextTask(data,{ttl:hour,now}).type,'B')
  data.rows[1].bookAt=now
  assert.equal(nextTask(data,{ttl:hour,now}),null)
  assert.equal(nextTask({...data,force:true},{ttl:hour,now,priority:['A']}).type,'A')
  let step,commit=false,finish
  const runner=createFeed({clock:()=>now,schedule:fn=>step=fn,unschedule:()=>{},get:()=>({data:{at:now,rows:[{type:'C'}]},ttl:hour}),
    read:()=>new Promise(r=>finish=r),commit(){commit=true}})
  runner.prioritize([])
  const work=step()
  runner.stop();finish({list:[]});await work
  assert.equal(commit,false)
})
test('short cache periods do not starve older background books and manual refresh stays available',()=>{
  const now=100*hour
  const data={at:now,rows:[{type:'A',bookAt:now-hour,historyAt:now},{type:'B',bookAt:now-2*hour,historyAt:now}]}
  const config={ttl:15*minute,priority:['A'],now}
  assert.equal(nextTask(data,config).type,'B')
  assert.equal(nextTask({...data,force:true},config).type,'A')
})
test('daily candles use only two-sided samples and weekly bars use UTC daily averages',()=>{
  const monday=Date.parse('2026-12-14T00:00:00Z')
  let r={type:'A'}
  for(const [i,price] of [11,14,8,10].entries()){
    r=mergeDetail(r,'orderbook',{list:[{type:'buy',amount:10,price:price-1},{type:'sell',amount:10,price:price+1}]},monday+i*hour)
  }
  r=mergeDetail(r,'orderbook',{list:[{type:'buy',amount:100,price:1}]},monday+6*hour)
  assert.deepEqual(priceSeries(r,'dayK'),[{date:'2026-12-14',open:11,high:14,low:8,close:10,volume:null,count:4}])
  assert.equal(priceSeries(r,'intraday').length,4)
  const h=mergeDetail(r,'price',{stats:[
    {date:'2026-12-13',avgPrice:20,volume:4},{date:'2026-12-14',avgPrice:10,volume:8},
    {date:'2026-12-16',avgPrice:9,volume:9}]},monday+2*hour)
  assert.equal(priceSeries(h,'weekK').length,2)
  assert.deepEqual(priceSeries(h,'weekK')[1],{date:'2026-12-14',open:10,high:10,low:9,close:9,volume:17,count:2})
})
test('indicator values remain finite for flat series and MACD uses 12/26/9 EMAs',()=>{
  const bars=Array.from({length:50},()=>({high:6,low:6,close:6,volume:43}))
  for(const overlay of overlays)for(const kind of lowerStudies){
    const d=studies(bars,overlay,kind)
    for(const line of [...d.upper,...d.lower])assert.ok(line.values.every(n=>n==null||Number.isFinite(n)))
  }
  assert.deepEqual(ema([1,2,3],3),[1,1.5,2.25])
  const m=studies([{close:10},{close:11}],'MA','MACD')
  assert.ok(Math.abs(m.histogram[1]-2*(2/13-2/27)*.8)<1e-10)
})
test('all built-in badges and recipe resources render locally, unsafe paths are rejected',()=>{
  for(let type=1;type<=24;type++)for(const param of [-100,0,100]){
    const uri=badgeIcon({type,param,flip:true,color1:4,color2:'#d7a385',color3:11})
    assert.ok(uri&&!uri.includes('NaN'),String(type))
  }
  assert.equal(badgeIcon({type:{path1:'<script />'}}),null)
  const materials=new Set([...Object.keys(recipes),...Object.values(recipes).flatMap(([,r])=>Object.keys(r))])
  for(const name of materials)assert.ok(resourceIcon(name),name)
  assert.equal(resourceIcon('<image/>'),'')
})
test('automatic workspace chooses an owned room and ignores empty shards',async()=>{
  globalThis.window={}
  const {firstOwnedShard}=await import('../ui/app.js')
  const names=['shard0','shard1','shard2']
  assert.equal(firstOwnedShard(names,{shards:{shard0:{rooms:[]},shard1:{rooms:['E2S2']},shard2:{rooms:['W2N1']}}}),'shard1')
  assert.equal(firstOwnedShard(names,{}),'shard0')
})

test('manual desk reuses recent books and pending reads, isolated by account and shard',async()=>{
  let calls=0,now=0,error
  const {fetchBook,forgetBook}=createBookCache(async()=>{
    calls++
    if(error)throw error
    return {list:[calls]}
  },()=>now)
  const account={}
  const read=(force=false)=>fetchBook(account,'shard1','energy',force)
  const [one,two]=await Promise.all([read(),read()])
  assert.equal(one,two)
  assert.equal(await read(),one)
  await fetchBook({},'shard1','energy')
  await fetchBook(account,'shard2','energy')
  assert.equal(calls,3)
  error='limited'
  assert.deepEqual(await read(true),{...one,warning:error})
  error='denied'
  await assert.rejects(read(true),e=>e===error)
  now=61*minute
  error='network'
  await assert.rejects(read(),e=>e===error)
  error=null
  await read()
  forgetBook(account,'shard1','energy')
  error='limited'
  await assert.rejects(read(),e=>e===error)
})
test('trading temporarily holds background reads without overriding manual pause',()=>{
  let timer=null
  const feed=createFeed({schedule:fn=>(timer=fn),unschedule:()=>{timer=null}})
  feed.prioritize(['energy'])
  assert.ok(timer)
  feed.hold(true)
  feed.prioritize(['power'])
  assert.equal(timer,null)
  feed.hold(false)
  assert.ok(timer)
  feed.pause(true)
  feed.hold(true)
  feed.hold(false)
  assert.equal(timer,null)
})

test('MCP quotes and recommendations can reuse a newer trading desk book without another read',async()=>{
  let now=1234
  const account={profile:{id:'me'}},index={rows:[{type:'energy',reference:7}]}
  const cache=createBookCache(async()=>({list:[
    {_id:'private-id',type:'buy',price:10,amount:120,roomName:'E2S1'},
    {type:'buy',price:12,amount:10,user:'me'},
    {type:'buy',price:15,amount:10,active:false},
    {type:'sell',price:11,amount:100,roomName:'W3N1'}
  ]}),()=>now)
  await cache.fetchBook(account,'shard2','energy')
  const latest=()=>cache.latestQuotes(account,'shard2',index)
  assert.equal(latest().rows[0].bid,10)
  assert.equal(latest().rows[0].samples.length,1)
  assert.equal(index.rows[0].bookAt,undefined)
  assert.ok(!JSON.stringify(latest()).includes('private-id'))
  assert.equal(cache.latestQuotes(account,'shard3',index).rows[0].bid,undefined)
  assert.equal(cache.latestQuotes({},'shard2',index).rows[0].bid,undefined)
  now+=hour
  assert.equal(latest().rows[0].bid,undefined)
})
