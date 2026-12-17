import test from 'node:test'
import assert from 'node:assert/strict'
import {scanActivity,orderedOwners,metrics} from '../ui/activity.js'
import {pageWindow} from '../ui/paging.js'
import {resizeEdge} from '../ui/touch-resize.js'

test('numeric pagers expose the current and boundary pages even on long lists',()=>{
  assert.deepEqual(pageWindow(0,92),[0,1,2,3,4,null,91])
  assert.deepEqual(pageWindow(43,92),[0,null,42,43,44,null,91])
  assert.deepEqual(pageWindow(91,92),[0,null,87,88,89,90,91])
  for(let total=1;total<=100;total++)for(let i=0;i<total;i++){
    const set=pageWindow(i,total)
    assert.ok(set.length<=7&&set[0]===0&&set.includes(i)&&set.at(-1)===total-1)
    const indexes=set.filter(n=>n!=null)
    assert.deepEqual(indexes,[...new Set(indexes)].sort((a,b)=>a-b))
  }
})

test('touch edges distinguish all eight resize directions from page scrolling',()=>{
  const at=(x,y)=>resizeEdge(x,y,1100,800)
  assert.deepEqual([6,400,796].flatMap(y=>[8,500,1090].map(x=>at(x,y))),
    ['nw','n','ne','w','','e','sw','s','se'])
  assert.equal(at(60,750),'')
})

const snapshot={width:100,height:52,at:42,owners:[
  {name:'A',id:'aa',rooms:[['E0N0',8]],reserved:['E1N0']},
  {name:'B',rooms:[['W2N2',6],['W1N1',7]],reserved:[]},
  {name:'C',id:'cc',rooms:[['E2N2',6]],reserved:[]},
  {name:'D',id:'dd',rooms:[],reserved:['W0S1']}
]}
test('a statistic includes all batches and supports old snapshots without IDs',async()=>{
  const lengths=[]
  const column=await scanActivity(async(kind,{rooms,metric})=>{
    assert.equal(kind,'activity')
    assert.equal(metric,'energyHarvested')
    lengths.push(rooms.length)
    return [['aa',null,200],['bb',lengths.length===1?'B':null,50],['ee','Other',80]]
  },snapshot,'energyHarvested')
  assert.deepEqual(lengths,[2500,2500,200])
  assert.equal(column.source,42)
  assert.deepEqual(column.values,{A:600,B:150,C:0,D:0})
  let count=0
  await assert.rejects(scanActivity(async()=>++count===1?[['aa','A',1]]:null,snapshot,'energyControl'))
})

test('activity sorts by each metric without mutating the ownership ranking',()=>{
  const rows=snapshot.owners
  assert.equal(metrics.length,7)
  for(const metric of metrics){
    const columns={[metric]:{A:25,B:5,C:50,D:900}}
    assert.deepEqual(orderedOwners(rows,columns,metric,true).map(p=>p.name),['C','A','B'])
    assert.deepEqual(orderedOwners(rows,columns,metric,false).map(p=>p.name),['B','A','C'])
  }
  assert.deepEqual(orderedOwners(rows,{},'homes',true).map(p=>p.name),['B','A','C'])
  assert.equal(orderedOwners(rows,{},'mines',true)[0].name,'A')
  assert.equal(orderedOwners(rows,{},'RCL 8',true)[0].name,'A')
  assert.deepEqual(rows.map(p=>p.name),['A','B','C','D'])
})
