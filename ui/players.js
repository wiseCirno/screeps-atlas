// Exact, prefix, substring and finally ordered characters. Never auto-select a partial match.
export function playerMatches(names,term){
  const q=term.trim().toLowerCase()
  if(!q)return []
  const score=name=>{
    const text=name.toLowerCase()
    if(text===q)return 0
    if(text.startsWith(q))return 1
    if(text.includes(q))return 2
    let i=0
    for(const c of text)if(c===q[i])i++
    return i===q.length?3:4
  }
  return [...new Set(names)].filter(n=>n&&n!=='—')
    .map(name=>({name,order:score(name)})).filter(p=>p.order<4)
    .sort((a,b)=>a.order-b.order||a.name.length-b.name.length||a.name.localeCompare(b.name))
    .slice(0,8).map(p=>p.name)
}
