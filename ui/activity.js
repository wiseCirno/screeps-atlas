import {coordinates} from './logic.js'

export const activityLabels={
  energyControl:'controlPoints',energyHarvested:'harvest',energyConstruction:'repair',
  energyCreeps:'spawn',creepsProduced:'made',creepsLost:'lost',powerProcessed:'power'
}
export const metrics=Object.keys(activityLabels)

// The server accepts one statistic per map scan. Publish a column only after
// all batches have returned within the same three-hour reporting period.
export async function scanActivity(call,snapshot,metric){
  const rooms=coordinates(snapshot.width,snapshot.height)
  const totals=new Map(),names=new Map()
  const period=()=>Math.floor(Date.now()/10800000),start=period()
  for(let i=0;i<rooms.length;i+=2500){
    const rows=await call('activity',{rooms:rooms.slice(i,i+2500),metric})
    if(!Array.isArray(rows)||period()!==start)throw 'incomplete'
    for(const [id,name,total] of rows){
      if(!id||!Number.isFinite(total)||total<0)throw 'incomplete'
      totals.set(id,(totals.get(id)||0)+total)
      if(name)names.set(name,id)
    }
  }
  // Older ownership snapshots stored names alone.
  const values=Object.fromEntries(snapshot.owners.map(p=>[p.name,totals.get(p.id??names.get(p.name))??0]))
  return {at:Date.now(),source:snapshot.at,values}
}

export function orderedOwners(players,columns,sort,desc){
  const value=p=>{
    if(sort==='player')return p.name
    if(sort==='homes')return p.rooms.length
    if(sort==='mines')return p.reserved.length
    if(sort==='RCL 8')return p.rooms.filter(([,level])=>level===8).length
    return columns[sort][p.name]
  }
  return players.filter(p=>p.rooms.length).sort((a,b)=>{
    const diff=sort==='player'?value(a).localeCompare(value(b)):value(a)-value(b)
    return (desc?-diff:diff)||a.name.localeCompare(b.name)
  })
}
