import {roadsFor} from './room-grid.js'

// Paths are expressed in room units. Round only boundary corners, never the
// underlying cells. Clockwise edges keep holes and detached islands separate.
function contour(cells,radius){
  const edges=new Map()
  const directions=[1,51,-1,-51]
  function edge(a,d){
    const bits=edges.get(a)||0
    edges.set(a,bits|(1<<d))
  }
  for(const tile of cells){
    const x=tile%50,y=Math.floor(tile/50),a=y*51+x
    if(!cells.has(tile-50))edge(a,0)
    if(x===49||!cells.has(tile+1))edge(a+1,1)
    if(!cells.has(tile+50))edge(a+52,2)
    if(!x||!cells.has(tile-1))edge(a+51,3)
  }
  const path=new Path2D()
  for(const start of edges.keys()){
    const first=edges.get(start)
    if(!first)continue
    let a=start,d=Math.floor(Math.log2(first))
    const mid=i=>[i%51,Math.floor(i/51)]
    const [x,y]=mid(a),[x1,y1]=mid(a+directions[d])
    path.moveTo((x+x1)/2,(y+y1)/2)
    do{
      edges.set(a,edges.get(a)&~(1<<d))
      a+=directions[d]
      const mask=a===start?1<<Math.floor(Math.log2(first)):edges.get(a)
      const next=[(d+1)%4,d,(d+3)%4].find(k=>mask&(1<<k))
      if(next===undefined)break
      const [u,v]=mid(a),[p,q]=mid(a+directions[next])
      if(next!==d)path.arcTo(u,v,p,q,radius)
      path.lineTo((u+p)/2,(v+q)/2)
      d=next
    }while(a!==start)
    path.closePath()
  }
  return path
}
const tau=Math.PI*2
function paint(c,fill,stroke,width){
  if(fill){c.fillStyle=fill;c.fill()}
  if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke()}
}
function disk(c,r,fill,stroke,w,x=0,y=0){
  c.beginPath();c.arc(x,y,r,0,tau);paint(c,fill,stroke,w)
}
function box(c,w,h,r,fill,stroke,l,x=0,y=0){
  c.beginPath();c.roundRect(x-w/2,y-h/2,w,h,r);paint(c,fill,stroke,l)
}
function polygon(c,n,r,fill,stroke,w,offset=0){
  c.beginPath()
  for(let i=0;i<n;i++)c.lineTo(r*Math.cos(offset+tau*i/n),r*Math.sin(offset+tau*i/n))
  c.closePath();paint(c,fill,stroke,w)
}
function ring(c,r,from,to,color,width){
  c.beginPath();c.arc(0,0,r,from,to);paint(c,null,color,width)
}
const black='#202020',steel='#65656b',gold='#ffe56d',green='#80b893',white='#e9e9ed'
const mineralColors={H:'#bcbcbc',O:'#bcbcbc',Z:'#f5d562',L:'#62d68c',U:'#68b4ff',K:'#b28df6',X:'#ff6d67',G:'#fff'}
const mineralColor=name=>mineralColors[name?.replace(/^X(?=.)/,'')[0]]||white
function terrainLayer(c,terrain,scale,buildings){
  c.fillStyle=terrain?'#333333':'#292929'
  c.fillRect(0,0,50,50)
  // Constructed walls join the same silhouette as rock, even on swamp tiles.
  const rocks=new Set(),swamps=new Set()
  for(const [kind,x,y] of buildings)if(kind==='constructedWall')rocks.add(y*50+x)
  if(terrain)for(let i=0;i<2500;i++){
    if(terrain[i]&1)rocks.add(i)
    else if(terrain[i]&2&&!rocks.has(i))swamps.add(i)
  }
  c.save()
  for(const [area,fill,stroke] of [[swamps,'#30351c','#2b301c'],[rocks,'#151515','#090909']]){
    if(!area.size)continue
    const shape=contour(area,.47)
    c.lineWidth=area===rocks ? .065 : .18
    c.strokeStyle=stroke;c.fillStyle=fill
    c.shadowColor=area===rocks?'#000b':'#202410aa';c.shadowBlur=scale*.48
    c.fill(shape);c.shadowBlur=0;c.stroke(shape)
  }
  c.restore()
  if(!terrain)return
  c.fillStyle='#ffffff40'
  for(let i=1;i<49;i++)for(const [x,y,a] of [[i,0,-1],[49,i,0],[i,49,1],[0,i,2]]){
    // A temporary border wall blocks an otherwise walkable exit.
    if(rocks.has(y*50+x))continue
    c.save();c.translate(x+.5,y+.5);c.rotate(a*Math.PI/2)
    c.beginPath();c.moveTo(.37,0);c.lineTo(-.1,-.28);c.lineTo(-.1,.28);c.fill();c.restore()
  }
}
function roadsLayer(c,buildings){
  const {tiles,lines}=roadsFor(buildings)
  c.beginPath()
  for(const [x,y,a,b] of lines){c.moveTo(x+.5,y+.5);c.lineTo(a+.5,b+.5)}
  c.lineCap='round';c.lineWidth=.28;c.strokeStyle='#777';c.stroke()
  for(const i of tiles)disk(c,.15,'#777',null,0,i%50+.5,Math.floor(i/50)+.5)
  c.lineCap='butt'
}
function building(c,type,r,energy,compound){
  switch(type){
    case 'source':{
      const fill=Math.sqrt(energy??1)
      disk(c,.5,'#2c2408')
      box(c,.62,.62,.1,'#5d501d')
      if(fill)box(c,.59*fill,.59*fill,.09,'#ffed83')
      break
    }
    case 'mineral':{
      const color=mineralColor(r.mineral)
      disk(c,.52,'#222',color,.095)
      c.fillStyle=color;c.font='bold 0.76px system-ui';c.textAlign='center';c.textBaseline='middle'
      c.fillText(r.mineral,0,.04,.76)
      break
    }
    case 'extractor':
      for(let i=0;i<3;i++)ring(c,.75,i*tau/3,i*tau/3+1.4,'#80ac8c',.14)
      break
    case 'controller':
      // Leave a dark gap between the ownership, RCL and progress rings
      // so the strokes don't overlap when downsampled to the thumbnail.
      disk(c,.88,'#080808',green,.1)
      for(let i=0;i<r.level;i++)ring(c,.71,i*tau/8+.065,(i+1)*tau/8-.065,'#bbb',.12)
      if(r.goal&&r.progress>0)ring(c,.55,-tau/4,tau*(Math.min(1,r.progress/r.goal)-.25),white,.08)
      disk(c,.35,'#353535')
      break
    case 'extension':
      disk(c,.438,black,green,.062)
      disk(c,.316,gold)
      break
    case 'spawn':
      disk(c,.66,black,'#c1fdcc',.085);disk(c,.5,'#555')
      disk(c,.49,gold)
      break
    case 'storage':
      box(c,1.1,1.44,.48,black,green,.09)
      box(c,.73,1.05,.19,steel)
      box(c,.73,1.05,.12,gold,null,0,0,0)
      break
    case 'terminal':
      polygon(c,8,.98,black,green,.07,tau/16)
      for(let i=0;i<4;i++){
        c.beginPath();c.moveTo(-.29,-.77);c.lineTo(.29,-.77);c.lineTo(0,-.51);c.fillStyle=white;c.fill();c.rotate(tau/4)
      }
      box(c,.83,.83,.02,steel,black,.065);box(c,.66,.66,.02,gold)
      break
    case 'tower':
      disk(c,.52,black,green,.075)
      box(c,.4,.62,.06,'#aaa',black,.06,0,-.36)
      box(c,.74,.72,.12,'#696969',black,.045,0,.09)
      box(c,.59,.55,.07,gold,null,0,0,.085)
      break
    case 'container':
      box(c,.78,1,.04,'#575757','#141414',.1)
      box(c,.54,.78,.025,'#d2b160',null,0,0,0)
      break
    case 'lab':
      box(c,.88,.43,.055,black,green,.075,0,.29)
      disk(c,.45,black,green,.075,0,-.12)
      disk(c,.31,compound?mineralColor(compound):'#b1a9c8',null,0,0,-.12)
      box(c,.6,.1,.015,gold,null,0,0,.34)
      break
    case 'link':
      c.scale(.74,1);polygon(c,4,.64,black,green,.085);polygon(c,4,.47,steel)
      polygon(c,4,.46,gold)
      break
    case 'factory':
      disk(c,.69,black,green,.075)
      for(let i=0;i<8;i++){box(c,.2,.28,.035,'#989898',null,0,0,.49);c.rotate(tau/8)}
      disk(c,.45,steel);disk(c,.31,black);polygon(c,6,.21,'#aaa')
      break
    case 'powerSpawn':
      disk(c,.77,black,'#e64e57',.1);disk(c,.59,steel,'#ccc',.09)
      disk(c,.44,gold)
      break
    case 'nuker':
      c.beginPath();c.moveTo(0,-.79);c.lineTo(.51,.47);c.lineTo(-.51,.47);c.closePath();paint(c,black,green,.08)
      polygon(c,3,.345,gold,null,0,-tau/4)
      box(c,.71,.13,.02,'#ddd',null,0,0,.29)
      break
    case 'observer':
      disk(c,.5,black,green,.08);disk(c,.23,green,null,0,.15,-.08)
      break
    case 'constructedWall':
      c.beginPath()
      c.moveTo(-.27,-.14);c.lineTo(.05,-.14)
      c.moveTo(-.05,.14);c.lineTo(.27,.14)
      c.lineCap='butt';paint(c,null,'#888',.065)
      break
  }
}

// The preview and inspector draw the same snapshot, without a running WebGL loop.
export function renderRoom(canvas,room){
  const c=canvas.getContext('2d',{alpha:false}),scale=canvas.width/50
  c.setTransform(scale,0,0,scale,0,0)
  c.lineJoin='round'
  terrainLayer(c,room.terrain,scale,room.buildings)
  const ramparts=new Set()
  for(const [kind,x,y] of room.buildings)if(kind==='rampart')ramparts.add(50*y+x)
  const shield=contour(ramparts,.32)
  c.fillStyle='#1a622588';c.fill(shield)
  roadsLayer(c,room.buildings)
  for(const [,x,y] of room.construction||[])box(c,.73,.73,.03,'#fff1','#bbb8',.065,x+.5,y+.5)
  // Keep minerals visible under extractors, independent of API object order.
  for(const [kind,x,y,energy,compound] of room.buildings){
    if(kind==='road'||kind==='rampart'||kind==='extractor')continue
    // Sector boundaries form an uninterrupted wall, without player brick marks.
    if(kind==='constructedWall'&&(x===0||y===0||x===49||y===49))continue
    c.save();c.translate(x+.5,y+.5);building(c,kind,room,energy,compound);c.restore()
  }
  for(const [k,x,y] of room.buildings)if(k==='extractor'){
    c.save();c.translate(x+.5,y+.5);building(c,k,room);c.restore()
  }
  c.fillStyle='#28c43c1f';c.fill(shield)
  c.strokeStyle='#78ca88c9';c.lineWidth=.08;c.stroke(shield)
}
