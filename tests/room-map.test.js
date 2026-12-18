import test from 'node:test'
import assert from 'node:assert/strict'
import {ground,terrainFor,tileAt,roadsFor} from '../ui/room-grid.js'
import {renderRoom} from '../ui/room-map.js'
import {roomSnapshot} from '../ui/logic.js'

test('terrain is paired by room and decoded in row order, with walls before swamp',()=>{
  const cells=Array(2500).fill('0')
  cells[7*50+41]='2'
  cells[41*50+7]='1'
  cells[2499]='3'
  const raw=cells.join('')
  const rows=[{room:'E2N1',terrain:'1'.repeat(2500)},{room:'E2N2',terrain:raw}]
  assert.equal(terrainFor(rows,'E2N2'),raw)
  assert.equal(terrainFor(rows,'E1N2'),undefined)
  assert.equal(terrainFor([{terrain:raw.slice(1)}],'E2N2'),undefined)
  assert.equal(ground(raw,41,7),'swamp')
  assert.equal(ground(raw,7,41),'rock')
  assert.equal(ground(raw,49,49),'rock')
  assert.equal(ground(raw,0,0),'plain')
  assert.equal(ground(null,1,1),'unknownGround')
})
test('map inspection matches tile centers on a scaled canvas including all four edges',()=>{
  for(const width of [203.5,262,783.75,1280]){
    const box={width,height:width,left:19.5,top:30.75}
    for(let x=0;x<50;x++)for(let y=0;y<50;y++){
      assert.deepEqual(tileAt(box,box.left+width*(x+.5)/50,box.top+width*(y+.5)/50),[x,y])
    }
    assert.equal(tileAt(box,box.left+width,box.top),null)
    assert.equal(tileAt(box,box.left,box.top-1),null)
  }
})
test('roads connect once, including diagonals, without wrapping to another edge',()=>{
  const roads=roadsFor([[49,0],[0,1],[1,2],[1,2],[49,49],[0,49],[49,48]].map(pos=>['road',...pos]))
  assert.equal(roads.tiles.size,6)
  assert.deepEqual(roads.lines,[[0,1,1,2],[49,48,49,49]])
})
test('snapshot preserves co-located objects, site counts and static building fills without retaining names',()=>{
  const room=roomSnapshot([
    {type:'controller',x:4,y:34,user:'me',level:8},
    {type:'road',x:23,y:17},{type:'rampart',x:23,y:17,user:'me',hits:35},
    {type:'extension',x:21,y:17,store:{energy:50},storeCapacityResource:{energy:200}},
    {type:'creep',user:'me',x:23,y:17,body:[{type:'work'}],name:'discard-me'},
    {type:'constructionSite',user:'me',x:24,y:16,structureType:'road'},
    {type:'source',x:-1,y:3}
  ],'me',true)
  assert.equal(room.sites,1)
  assert.equal(room.creeps,1)
  assert.deepEqual(room.construction,[['road',24,16]])
  assert.equal(room.buildings.length,4)
  assert.deepEqual(room.buildings[3],['extension',21,17])
  assert.equal(room.units,undefined)
  assert.ok(!JSON.stringify(room).includes('discard-me'))
})

test('constructed walls share terrain contours, join adjacent rock and leave gaps open',()=>{
  const cells=Array(2500).fill('0')
  cells[101]='1';cells[102]='2'
  const paths=[],arcs=[]
  const context=new Proxy({},{get:(_,key)=>(...args)=>{if(key==='arc')arcs.push(args)}})
  globalThis.Path2D=class {
    constructor(){this.starts=[];paths.push(this.starts)}
    moveTo(x,y){this.starts.push([x,y])}
    arcTo(){} lineTo(){} closePath(){}
  }
  try{
    const buildings=[2,3,5].map(x=>['constructedWall',x,2])
    renderRoom({width:500,getContext:()=>context},{terrain:cells.join(''),buildings})
    // One joined rock and wall contour, one isolated wall and an empty rampart layer.
    assert.deepEqual(paths.map(p=>p.length),[2,0])
    assert.equal(arcs.length,0)
  }finally{delete globalThis.Path2D}
})

test('preview and expanded room draw every supported building on the same square grid',()=>{
  const types=['source','road','rampart','constructedWall','extension','spawn','tower','lab','link','storage',
    'terminal','factory','powerSpawn','nuker','observer','extractor','container','mineral','controller']
  const buildings=types.map((k,i)=>[k,i*2+1,15,0])
  const room={terrain:'01112323'.repeat(312)+'0001',buildings,level:8,mineral:'H'}
  const calls=[]
  const stub=new Proxy({},{get:(_,key)=>(...args)=>calls.push([key,...args])})
  globalThis.Path2D=class{constructor(){return stub}}
  try{
    for(const width of [500,1500]){
      calls.length=0
      renderRoom({width,getContext:()=>stub},room)
      assert.deepEqual(calls[0],['setTransform',width/50,0,0,width/50,0,0])
      assert.ok(calls.some(([k,x,y])=>k==='translate'&&x===21.5&&y===15.5))
      assert.ok(calls.some(([k,,,w])=>k==='roundRect'&&w===.66))
    }
  }finally{delete globalThis.Path2D}
})

test('sealed exits on all four sides suppress arrows and brick marks until the walls disappear',()=>{
  const walls=[[0,12],[49,14],[16,0],[18,49]]
  const cells=Array(2500).fill('0')
  cells[13*50]='1'
  const room={terrain:cells.join(''),buildings:walls.map(([x,y])=>['constructedWall',x,y])}
  const translations=[]
  const ctx=new Proxy({},{get:(_,key)=>(...args)=>{if(key==='translate')translations.push(args)}})
  const canvas={width:500,getContext:()=>ctx}
  globalThis.Path2D=class{moveTo(){} arcTo(){} lineTo(){} closePath(){}}
  try{
    renderRoom(canvas,room)
    const count=(x,y)=>translations.filter(([i,j])=>i===x+.5&&j===y+.5).length
    for(const [x,y] of walls)assert.equal(count(x,y),0)
    assert.equal(count(49,15),1)
    assert.equal(count(0,13),0)
    translations.length=0
    renderRoom(canvas,{...room,buildings:[]})
    for(const [x,y] of walls)assert.equal(count(x,y),1)
    assert.equal(count(0,13),0)
  }finally{delete globalThis.Path2D}
})

test('controller preview uses separate circular bands with no polygon outline',()=>{
  const bands=[]
  let radius,lines=0
  const ctx=new Proxy({},{get:(obj,key)=>(...args)=>{
    if(key==='arc')radius=args[2]
    if(key==='lineTo')lines++
    if(key==='stroke'&&!args.length)bands.push([radius,obj.lineWidth])
  }})
  globalThis.Path2D=class{}
  try{
    renderRoom({width:500,getContext:()=>ctx},{buildings:[['controller',9,12]],level:3,progress:10,goal:100})
    assert.equal(lines,0)
    const rings=bands.filter(([r])=>r)
    assert.equal(rings.length,5)
    const [outer,level,,,progress]=rings
    const separated=([r,w],[inner,width])=>r-w/2>inner+width/2
    assert.ok(separated(outer,level)&&separated(level,progress))
  }finally{delete globalThis.Path2D}
})
