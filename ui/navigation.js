export const pages=['overview','quotes','terminal','market','conflicts','territories','chat','docs','mcp']
export const initialView={page:'overview',tool:null,settings:null}

// Applications and settings own separate sidebars. Keep the original dashboard underneath.
export function navigate(state,to){
  if(to==='back'){
    if(state.settings)return {...state,settings:null}
    const {asset,...rest}=state
    return {...rest,tool:null}
  }
  if(to==='settings'||to==='appearance')return {...state,settings:to==='appearance'?'appearance':'general'}
  if(to==='docs'||to==='chat')return {...state,tool:to,settings:null}
  if(to?.asset)return {...state,tool:'trade',settings:null,asset:to.asset}
  if(pages.includes(to))return {...initialView,page:to}
  return state
}

export function shortcut(key){
  if(key===',')return 'settings'
  return pages[Number(key)-1]
}

export function filterSettings(groups,query,label){
  const terms=query.trim().toLocaleLowerCase().split(/\s+/)
  if(!terms[0])return groups
  return groups.filter(({key,fields})=>{
    const text=[key,...fields].map(label).join(' ').toLocaleLowerCase()
    return terms.every(term=>text.includes(term))
  })
}
