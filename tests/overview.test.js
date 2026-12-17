import test from 'node:test'
import assert from 'node:assert/strict'
import {overview,sharedMap,battles} from '../ui/data.js'

const owned='E0S0', mine='W0N0', expired='W0S0', other='E0N0'
function shard(){
  const requests=[]
  const records={
    [owned]:{own:{level:8,user:'a'}},[mine]:{own:{level:0,user:'a'}},
    [expired]:{own:{level:0,user:'a'}},[other]:{own:{level:0,user:'b'}}
  }
  const fields=['energyHarvested','energyConstruction','energyCreeps','energyControl','creepsProduced','creepsLost','powerProcessed','pvpDamage']
  async function call(kind,arg){
    requests.push([kind,arg])
    switch(kind){
      case 'me':return {id:'a'}
      case 'overview':return {shards:{shard1:{rooms:[owned]}}}
      case 'world':return {width:2,height:2}
      case 'map':return {gameTime:9,stats:records,users:{}}
      case 'recent':return {}
      case 'objects':return {objects:[{type:'controller',...(arg===owned?
        {user:'a',level:8}:{reservation:arg===expired?undefined:{user:records[arg].own.user}})}]}
      case 'history':return {stats:Object.fromEntries(fields.map(key=>[key,Array.from({length:8},(_,i)=>
        ({endTime:i+1,value:key==='energyHarvested'?(arg===owned?12:7):0}))]))}
      case 'time':return {time:10}
      case 'terrain':return {}
      default:throw Error('unexpected route')
    }
  }
  return {call:Object.assign(call,{shard:'shard1'}),requests}
}

test('automatic discovery includes every verified reservation once in all eight buckets',async()=>{
  const {call,requests}=shard()
  const data=await overview(call)
  assert.deepEqual(data.rooms.map(r=>[r.name,r.home]),[[owned,true],[mine,false]])
  assert.deepEqual(data.skipped,[expired])
  assert.equal(data.discoveryFailed,false)
  assert.deepEqual(data.history.map(r=>r.energyHarvested),Array(8).fill(19))
  assert.equal(requests.some(([,arg])=>arg===other),false)
  assert.equal(requests.some(([kind,arg])=>kind==='history'&&arg===expired),false)
})
test('manual candidates cannot duplicate a room or claim another player’s reservation',async()=>{
  const {call,requests}=shard()
  const data=await overview(call,[owned,mine,mine,other])
  assert.deepEqual(data.skipped,[expired,other])
  assert.equal(data.rooms.length,2)
  assert.equal(requests.filter(([kind])=>kind==='history').length,2)
})
test('missing map permission preserves verified manual candidates and warns about incomplete coverage',async()=>{
  const {call}=shard()
  const data=await overview(call,[mine],{},async()=>{throw 'denied'})
  assert.equal(data.discoveryFailed,true)
  assert.equal(data.rooms.length,2)
  assert.equal(data.history[0].energyHarvested,19)
})
test('conflicts and overview share an in-flight scan, forced refresh reads the map again',async()=>{
  const {call,requests}=shard()
  const getMap=sharedMap(),read=()=>getMap(call,'a',()=>{})
  const [map,radar]=await Promise.all([read(),battles(call,()=>{},read)])
  assert.equal(radar.scanned,4)
  assert.deepEqual(map.reservations,[mine,expired])
  assert.equal((await overview(call,[],{},read)).rooms.length,2)
  assert.equal(requests.filter(([k])=>k==='map').length,1)
  await getMap(call,'a',()=>{},true)
  assert.equal(requests.filter(([k])=>k==='map').length,2)
})
