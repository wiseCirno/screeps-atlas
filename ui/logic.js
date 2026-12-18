import {mapObjects} from './room-grid.js'
const bucket=10800000
const fields=['energyHarvested','energyConstruction','energyCreeps','energyControl','creepsProduced','creepsLost','powerProcessed','pvpDamage']
const roomName=/^[WE]\d{1,3}[NS]\d{1,3}$/
const levels=[0,200,45000,135000,405000,1215000,3645000,10935000]
const required=(condition,msg)=>{if(!condition)throw Error(msg)}
const num=n=>Number.isFinite(n)?n:0

// The API's 24h view has eight consecutive 180-minute buckets. endTime
// is a bucket number, including the current, not-yet-closed period.
function series(stats){
  const times=stats?.energyHarvested?.map(d=>d.endTime)
  required(times?.length===8&&times.every((n,i)=>Number.isInteger(n)&&(!i||n===times[i-1]+1)),'incomplete')
  return times.map((t,i)=>{
    const row={end:t*bucket}
    for(const field of fields){
      const v=stats[field]?.[i]
      required(v?.endTime===t&&Number.isFinite(v.value)&&v.value>=0,'incomplete')
      row[field]=v.value
    }
    return row
  })
}
function combine(rooms){
  required(rooms.length,'incomplete')
  return rooms[0].history.map(({end},i)=>{
    const line={end}
    for(const field of fields){
      let sum=0
      for(const r of rooms){
        required(r.history[i].end===end,'incomplete')
        sum+=r.history[i][field]
      }
      line[field]=sum
    }
    return line
  })
}
function coordinates(width,height){
  required([width,height].every(n=>Number.isInteger(n)&&n>0&&n<=300&&n%2===0),'incomplete')
  const rooms=[]
  for(let y=-height/2;y<height/2;y++)for(let x=-width/2;x<width/2;x++)
    rooms.push((x<0?'W'+(-1-x):'E'+x)+(y<0?'N'+(-1-y):'S'+y))
  return rooms
}
function battleRows(data,names,user){
  required(data?.stats&&data.users&&Number.isInteger(data.gameTime),'incomplete')
  const rows=[]
  for(const room of names){
    const stats=data.stats[room]
    required(stats&&roomName.test(room),'incomplete')
    if(!stats.pvpDamage180)continue
    required(Array.isArray(stats.pvpDamage180),'incomplete')
    const players=new Map()
    for(const item of stats.pvpDamage180){
      if(!(num(item.value)>0))continue
      const name=data.users[item.user]?.username
      if(name==='Invader'||name==='Source Keeper'||['2','3'].includes(String(item.user)))continue
      const prev=players.get(item.user)
      players.set(item.user,{id:item.user,name:name||'—',self:!!user&&item.user===user,damage:(prev?.damage||0)+item.value})
    }
    const parts=[...players.values()].sort((a,b)=>b.damage-a.damage)
    if(parts.length)rows.push({room,damage:parts.reduce((s,d)=>s+d.damage,0),parts})
  }
  return rows
}
function rank(rows){
  rows.sort((a,b)=>b.damage-a.damage||a.room.localeCompare(b.room))
  return rows.map((r,i)=>({...r,rank:i+1}))
}

export function powerLevel(total){
  if(!Number.isFinite(total)||total<0)return null
  const level=Math.floor(Math.sqrt(total/1000))
  const progress=total-1000*level**2
  const goal=(2*level+1)*1000
  return {level,progress,goal,remaining:goal-progress}
}

function roomSnapshot(objects,user,home){
  const ctrl=objects.find(o=>o.type==='controller')
  required(ctrl&&(home?ctrl.user===user:ctrl.reservation?.user===user),'incomplete')
  const mine=objects.filter(o=>o.user===user)
  const depots=mine.filter(o=>['storage','terminal'].includes(o.type))
  const powerSpawns=mine.filter(o=>o.type==='powerSpawn')
  const barriers=mine.filter(o=>o.type==='rampart')
  return {
    level:ctrl.level||0,progress:num(ctrl.progress),goal:levels[ctrl.level]||0,
    stock:mine.some(o=>o.type==='terminal'&&!o.off)?depots.reduce((out,o)=>{
      for(const [type,n] of Object.entries(o.store||{}))if(num(n)>0)out[type]=(out[type]||0)+n
      return out
    },{}):null,
    powerStock:depots.reduce((sum,o)=>sum+num(o.store?.power),0),
    powerBuffer:powerSpawns.reduce((sum,o)=>sum+num(o.store?.power),0),
    powerSpawns:powerSpawns.length,
    energy:depots.length?depots.reduce((s,o)=>s+num(o.store?.energy),0):null,
    creeps:mine.filter(o=>o.type==='creep').length,sites:mine.filter(o=>o.type==='constructionSite').length,
    shield:barriers.length?Math.min(...barriers.map(o=>o.hits)):null,
    spawns:mine.filter(o=>o.type==='spawn').length,
    labs:mine.filter(o=>o.type==='lab').length,
    factories:mine.filter(o=>o.type==='factory').length,
    mineral:objects.find(o=>o.type==='mineral')?.mineralType||'—',
    ...mapObjects(objects)
  }
}
const recipes={
  "utrium_bar": [100,{"U":500,"energy":200}],
  "lemergium_bar": [100,{"L":500,"energy":200}],
  "zynthium_bar": [100,{"Z":500,"energy":200}],
  "keanium_bar": [100,{"K":500,"energy":200}],
  "ghodium_melt": [100,{"G":500,"energy":200}],
  "oxidant": [100,{"O":500,"energy":200}],
  "reductant": [100,{"H":500,"energy":200}],
  "purifier": [100,{"X":500,"energy":200}],
  "battery": [50,{"energy":600}],
  "composite": [20,{"utrium_bar":20,"zynthium_bar":20,"energy":20}],
  "crystal": [6,{"lemergium_bar":6,"keanium_bar":6,"purifier":6,"energy":45}],
  "liquid": [12,{"oxidant":12,"reductant":12,"ghodium_melt":12,"energy":90}],
  "wire": [20,{"utrium_bar":20,"silicon":100,"energy":40}],
  "switch": [5,{"wire":40,"oxidant":95,"utrium_bar":35,"energy":20}],
  "transistor": [1,{"switch":4,"wire":15,"reductant":85,"energy":8}],
  "microchip": [1,{"transistor":2,"composite":50,"wire":117,"purifier":25,"energy":16}],
  "circuit": [1,{"microchip":1,"transistor":5,"switch":4,"oxidant":115,"energy":32}],
  "device": [1,{"circuit":1,"microchip":3,"crystal":110,"ghodium_melt":150,"energy":64}],
  "cell": [20,{"lemergium_bar":20,"biomass":100,"energy":40}],
  "phlegm": [2,{"cell":20,"oxidant":36,"lemergium_bar":16,"energy":8}],
  "tissue": [2,{"phlegm":10,"cell":10,"reductant":110,"energy":16}],
  "muscle": [1,{"tissue":3,"phlegm":3,"zynthium_bar":50,"reductant":50,"energy":16}],
  "organoid": [1,{"muscle":1,"tissue":5,"purifier":208,"oxidant":256,"energy":32}],
  "organism": [1,{"organoid":1,"liquid":150,"tissue":6,"cell":310,"energy":64}],
  "alloy": [20,{"zynthium_bar":20,"metal":100,"energy":40}],
  "tube": [2,{"alloy":40,"zynthium_bar":16,"energy":8}],
  "fixtures": [1,{"composite":20,"alloy":41,"oxidant":161,"energy":8}],
  "frame": [1,{"fixtures":2,"tube":4,"reductant":330,"zynthium_bar":31,"energy":16}],
  "hydraulics": [1,{"liquid":150,"fixtures":3,"tube":15,"purifier":208,"energy":32}],
  "machine": [1,{"hydraulics":1,"frame":2,"fixtures":3,"tube":12,"energy":64}],
  "condensate": [20,{"keanium_bar":20,"mist":100,"energy":40}],
  "concentrate": [3,{"condensate":30,"keanium_bar":15,"reductant":54,"energy":12}],
  "extract": [2,{"concentrate":10,"condensate":30,"oxidant":60,"energy":16}],
  "spirit": [1,{"extract":2,"concentrate":6,"reductant":90,"purifier":20,"energy":16}],
  "emanation": [1,{"spirit":2,"extract":2,"concentrate":3,"keanium_bar":112,"energy":32}],
  "essence": [1,{"emanation":1,"spirit":3,"crystal":110,"ghodium_melt":150,"energy":64}],
  "OH": [1,{"O":1,"H":1}],
  "LH": [1,{"L":1,"H":1}],
  "KH": [1,{"K":1,"H":1}],
  "UH": [1,{"U":1,"H":1}],
  "ZH": [1,{"Z":1,"H":1}],
  "GH": [1,{"G":1,"H":1}],
  "LO": [1,{"L":1,"O":1}],
  "KO": [1,{"K":1,"O":1}],
  "UO": [1,{"U":1,"O":1}],
  "ZO": [1,{"Z":1,"O":1}],
  "GO": [1,{"G":1,"O":1}],
  "ZK": [1,{"K":1,"Z":1}],
  "UL": [1,{"U":1,"L":1}],
  "UH2O": [1,{"UH":1,"OH":1}],
  "UHO2": [1,{"UO":1,"OH":1}],
  "ZH2O": [1,{"ZH":1,"OH":1}],
  "ZHO2": [1,{"ZO":1,"OH":1}],
  "KH2O": [1,{"KH":1,"OH":1}],
  "KHO2": [1,{"KO":1,"OH":1}],
  "LH2O": [1,{"LH":1,"OH":1}],
  "LHO2": [1,{"LO":1,"OH":1}],
  "GH2O": [1,{"GH":1,"OH":1}],
  "GHO2": [1,{"GO":1,"OH":1}],
  "XUH2O": [1,{"UH2O":1,"X":1}],
  "XUHO2": [1,{"UHO2":1,"X":1}],
  "XLH2O": [1,{"LH2O":1,"X":1}],
  "XLHO2": [1,{"LHO2":1,"X":1}],
  "XKH2O": [1,{"KH2O":1,"X":1}],
  "XKHO2": [1,{"KHO2":1,"X":1}],
  "XZH2O": [1,{"ZH2O":1,"X":1}],
  "XZHO2": [1,{"ZHO2":1,"X":1}],
  "XGH2O": [1,{"GH2O":1,"X":1}],
  "XGHO2": [1,{"GHO2":1,"X":1}],
  "G": [1,{"UL":1,"ZK":1}]
}
const DAY=86400000
function coords(room){
  const m=/^([WE])(\d+)([NS])(\d+)$/.exec(room)
  if(!m)return null
  return [m[1]==='W'?-1-Number(m[2]):Number(m[2]),m[3]==='N'?-1-Number(m[4]):Number(m[4])]
}
function freight(row){
  if(row.pays===false||!row.amount)return 0
  const a=coords(row.home),b=coords(row.other)
  if(!a||!b||!row.pays)return null
  // Terminal traffic uses linear distance, even at opposite world edges.
  const range=Math.max(...a.map((x,i)=>Math.abs(x-b[i])))
  return range>=0?Math.ceil(row.amount*(1-Math.exp(-range/30))):null
}
function expand(type,amount,out={}){
  if(!Object.hasOwn(recipes,type))out[type]=(out[type]||0)+amount
  else {
    const [yieldSize,parts]=recipes[type]
    for(const [input,n] of Object.entries(parts))expand(input,n*amount/yieldSize,out)
  }
  return out
}
function historical(db,type,at){
  const prices=db.prices[type]?.days||{}
  for(let i=0;i<7;i++){
    const price=prices[new Date(at-i*DAY).toISOString().slice(0,10)]
    if(price>0)return price
  }
  return null
}
function normalize(o){
  const m=o.market||{}
  const trade=['market.buy','market.sell'].includes(o.type)
  const pays=trade&&!!o.user&&m.dealer===o.user
  return {id:o._id,at:Date.parse(o.date),tick:o.tick,shard:o.shard||'',kind:o.type,
    change:o.change,balance:o.balance,type:m.resourceType||'',amount:m.amount||0,price:m.price||0,
    home:pays?m.targetRoomName:m.roomName,other:pays?m.roomName:m.targetRoomName,
    pays:trade&&m.dealer==null?null:pays}
}
function localDay(t) {
  const date=new Date(t)
  return new Date(date.getTime()-date.getTimezoneOffset()*60000).toISOString().slice(0,10)
}
const shippingCost=(fee,energy)=>fee===0?0:fee!=null&&energy!=null?fee*energy:null
export function purchaseBasis(db,r,shipping=shippingCost(freight(r),historical(db,'energy',r.at))){
  return {type:r.type,at:r.at,amount:r.amount,cost:shipping==null?null:-r.change+shipping}
}
function statement(db,shard,now=Date.now(),retention=0){
  const start = retention===-1?'':localDay(now-((retention||30)-1)*DAY)
  const today = localDay(now)
  const all = Object.values(db.rows).filter(row=>row.shard===shard)
  const bought=new Map(),rows=[]
  const addPurchase=b=>{
    if(!bought.has(b.type))bought.set(b.type,[])
    bought.get(b.type).push(b)
  }
  if(db.basisShard===shard){
    for(const [id,b] of Object.entries(db.basis))if(!Object.hasOwn(db.rows,id))addPurchase(b)
  }
  for(const r of all.sort((a,b)=>a.at-b.at)){
    const day=localDay(r.at)
    const side=r.kind==='market.buy'?'buy':r.kind==='market.sell'?'sell':'other'
    const fee=side==='other'?0:freight(r)
    const energy=historical(db,'energy',r.at)
    const shipping=shippingCost(fee,energy)
    if(side==='buy'&&r.amount>0)addPurchase(purchaseBasis(db,r,shipping))
    if(day<start||day>today)continue
    const product=side==='sell'&&Object.hasOwn(recipes,r.type)
    const inputs=[]
    let cost=0
    if(product){
      for(const [type,amount] of Object.entries(expand(r.type,r.amount))){
        const imports=type==='energy'?[]:(bought.get(type)||[]).filter(b=>b.at>=r.at-7*DAY&&b.at<=r.at)
        if(type!=='energy')bought.set(type,imports)
        const qty=imports.reduce((s,b)=>s+b.amount,0)
        const rate=type==='energy'?energy:qty?imports.some(b=>b.cost==null)?null:
          imports.reduce((s,b)=>s+b.cost,0)/qty:historical(db,type,r.at)
        const source=qty?'purchase':'average'
        inputs.push({type,amount,rate,source})
        cost=cost==null||rate==null?null:cost+rate*amount
      }
    }
    const profit=side==='sell'&&cost!=null&&shipping!=null?r.change-cost-shipping:null
    rows.push({day,at:r.at,side,type:r.type||r.kind,amount:r.amount,price:r.price,home:r.home,other:r.other,
      change:r.change,fee,energy,shipping,product,inputs,cost,profit,tick:r.tick,
      shard:r.shard})
  }
  return rows.reverse()
}
function topResources(rows,metric){
  const groups=new Map()
  for(const r of rows){
    if(r.side!=='sell')continue
    const g=groups.get(r.type)||{type:r.type,qty:0,change:0,profit:0}
    g.qty+=r.amount
    g.change+=r.change
    g.profit=g.profit==null||r.profit==null?null:g.profit+r.profit
    groups.set(r.type,g)
  }
  return [...groups.values()].filter(g=>Number.isFinite(g[metric]))
    .sort((a,b)=>b[metric]-a[metric]||b.change-a.change||a.type.localeCompare(b.type)).slice(0,3)
}
function sortTrades(rows,key,desc){
  const value=r=>key==='home'?r.home&&[r.home,r.other].join(' '):
    (key==='amount'||key==='price')&&!r[key]?null:r[key]
  return rows.sort((a,b)=>{
    const x=value(a),y=value(b)
    if(x==null||y==null)return (x==null)-(y==null)
    const order=typeof x==='string'?x.localeCompare(y,undefined,{numeric:true}):x-y
    return (desc?-order:order)||b.at-a.at
  })
}
export {freight,series,combine,roomSnapshot,coordinates,battleRows,rank,normalize,localDay,statement,expand,recipes,sortTrades,topResources}
