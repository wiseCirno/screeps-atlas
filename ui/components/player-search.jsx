import {useEffect,useId,useState} from 'react'
import {Search,LoaderCircle} from 'lucide-react'
import {Input} from './ui/input'
import {Button} from './ui/button'
import {playerDirectory} from '../app.js'
import {playerMatches} from '../players.js'
import {t} from '../i18n.js'
import './player-search.css'

export function PlayerSearch({account,shard,known=[],busy,disabled,onPick,onEdit,label='findPlayer'}){
  const [term,type]=useState(''),[open,show]=useState(false),[active,mark]=useState(-1)
  const [names,set]=useState(null)
  const id=useId(),query=term.trim(),needed=open&&!!query
  useEffect(()=>{
    if(!needed||names)return
    let live=true
    const timer=setTimeout(()=>playerDirectory(account,shard).then(n=>{if(live)set(n)},()=>{if(live)set([])}),170)
    return ()=>{live=false;clearTimeout(timer)}
  },[account,shard,needed,names])
  const matches=needed?playerMatches([...known,...(names||[])],query):[]
  function pick(name){
    if(!name||busy||disabled)return
    type(name);show(false);mark(-1)
    onPick(name)
  }
  function key(e){
    if(e.nativeEvent.isComposing)return
    if(e.key==='Escape'){show(false);mark(-1)}
    if(matches.length&&['ArrowUp','ArrowDown'].includes(e.key)){
      e.preventDefault()
      mark(i=>i<0?(e.key==='ArrowDown'?0:matches.length-1):(i+(e.key==='ArrowDown'?1:-1)+matches.length)%matches.length)
    }
  }
  return <div className="playerSearch" onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))show(false)}}>
    <form onSubmit={e=>{e.preventDefault();pick(matches[active]||query)}}>
      <Input type="search" role="combobox" autoComplete="off" spellCheck={false} maxLength={64}
        aria-autocomplete="list" aria-expanded={!!matches.length} aria-controls={matches.length?id:undefined}
        aria-activedescendant={matches[active]?id+'-'+active:undefined} aria-label={t('findPlayer')}
        value={term} placeholder={t('findPlayer')} disabled={disabled} onKeyDown={key}
        onFocus={()=>{show(true);mark(-1)}} onChange={e=>{type(e.target.value);mark(-1);show(true);onEdit?.()}}/>
      <Button type="submit" size="icon-sm" variant="ghost" aria-label={t(label)} disabled={!query||disabled||busy}>
        {busy||needed&&!names?<LoaderCircle className="animate-spin"/>:<Search/>}
      </Button>
    </form>
    {!!matches.length&&<div className="playerResults" role="listbox" id={id}>
      {matches.map((name,i)=><button key={name} role="option" id={id+'-'+i} tabIndex={-1} aria-selected={active===i}
        onMouseDown={e=>e.preventDefault()} onClick={()=>pick(name)}>{name}</button>)}
    </div>}
  </div>
}
