import assert from 'node:assert/strict'
import test from 'node:test'
import {catalogue,orderBook,marketHistory,opportunities} from '../ui/quotes.js'
import {rankOwners,scanMap,myActivity} from '../ui/data.js'
import {point} from '../ui/world.js'

test('rank counts homes, not reservations or NPCs, with competition ties',async()=>{
  const data=rankOwners([0,1,2,2].map((n,i)=>({name:'player'+i,rooms:Array(n),reserved:['E0S0']})))
  assert.deepEqual(data.map(p=>p.rank),[1,1,3,null])
  const stats={E0S0:{own:{user:'me',level:8}},E0N0:{own:{user:'me',level:0}},
    W0N0:{own:{user:'2',level:8}},W0S0:{own:{user:'other',level:3}}}
  const map=await scanMap(async k=>k==='world'?{width:2,height:2}:{stats,users:{me:{username:'A'},other:{username:'B'}},gameTime:12},'me')
  assert.equal(map.owners.length,2)
  assert.deepEqual(map.owners.find(p=>p.self).reserved,['E0N0'])
  assert.deepEqual(point('W0N0',map),[0,0])
  assert.deepEqual(point('E0S0',map),[1,1])
})
test('personal damage excludes other contributors and includes related rooms once',()=>{
  const self={name:'A',damage:25,self:true},other={name:'B',damage:50}
  const summary=myActivity([{territory:true,parts:[self,other]},{territory:true,parts:[other]},{parts:[other]}])
  assert.equal(summary.involved.length,2)
  assert.equal(summary.damage,25)
  assert.equal(summary.rank,2)
})
test('damage ranking aggregates personal contributions before filtering, with ties and room ticks',()=>{
  const {players,damage,rank}=myActivity([
    {room:'W1N1',last:21,parts:[{id:'p1',name:'Pilot',self:true,damage:2},{id:'p2',name:'Friend',damage:8}]},
    {room:'E3S3',last:40,parts:[{id:'p1',name:'Pilot',self:true,damage:6},{id:'other',name:'—',damage:3}]},
    {room:'E4S4',parts:[{id:'other2',name:'—',damage:2}]}
  ])
  assert.equal(rank,1)
  assert.equal(damage,8)
  assert.deepEqual(players.map(p=>[p.rank,p.damage]),[[1,8],[1,8],[3,3],[4,2]])
  assert.deepEqual(players.find(p=>p.self).rooms,[{room:'E3S3',damage:6,last:40},{room:'W1N1',damage:2,last:21}])
  assert.deepEqual(myActivity([]).players,[])
})
test('legacy room snapshots merge known players and skip unidentified contributors',()=>{
  const {players}=myActivity(['W1N1','W2N1'].map(room=>({room,parts:[{name:'Pilot',damage:5},{name:'—',damage:50}]})))
  assert.equal(players.length,1)
  assert.equal(players[0].damage,10)
  assert.equal(players[0].rooms.length,2)
})
test('quote counts are active orders, not volumes or index counts',()=>{
  const index=catalogue([{_id:'energy',count:888,avgPrice:2},{_id:'pixel'},{_id:'energy',avgPrice:3}])
  assert.deepEqual(index,[{type:'energy',reference:3}])
  const b=orderBook([{type:'buy',amount:50,price:21},{type:'buy',amount:0,price:100},
    {type:'buy',amount:20,price:18},{type:'sell',amount:8,price:25}])
  assert.deepEqual([b.buyCount,b.sellCount,b.demand,b.supply,b.bid,b.ask],[2,1,70,8,21,25])
})
test('history sorts trading days, rejects empty days and uses daily averages',()=>{
  const h=marketHistory([{date:'2026-01-03',avgPrice:15,volume:1},{date:'2026-01-01',avgPrice:10,volume:2},
    {date:'2026-01-02',avgPrice:999,volume:0}])
  assert.deepEqual([h.lo,h.hi,h.delta,h.volume],[10,15,50,1])
  assert.equal(marketHistory([]).delta,null)
})
test('profitable bids exclude own rooms and subtract material and energy freight',()=>{
  const rows=[{type:'energy',reference:10},{type:'O',reference:4},{type:'oxidant',reference:49,
    buy:[{price:200,amount:100,room:'E0S0'},{price:50,amount:100,room:'E1S0'}]}]
  const homes=[{name:'E0S0',stock:{energy:5000,oxidant:300}}]
  const picks=opportunities(rows,homes,100)
  assert.equal(picks[0].basis,40)
  assert.equal(picks[0].fee,4)
  assert.equal(picks[0].margin,960)
  assert.equal(picks[0].stocked,true)
  assert.deepEqual(opportunities(rows.slice(1),homes,100),[])
  assert.deepEqual(opportunities(rows,[],100),[])
})
