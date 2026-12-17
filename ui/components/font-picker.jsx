import {useEffect,useMemo,useState} from 'react'
import {Check,ChevronsUpDown,Monitor,Type} from 'lucide-react'
import {Popover,PopoverContent,PopoverTrigger} from './ui/popover'
import {Command,CommandEmpty,CommandInput,CommandItem,CommandList} from './ui/command'
import {Button} from './ui/button'
import {Skeleton} from './ui/skeleton'
import {fontChoices} from '../theme.js'
import {request} from '../app.js'
import {t} from '../i18n.js'

export function FontPicker({value,onChange,lang}){
  const [open,setOpen]=useState(false)
  const [catalog,loaded]=useState(null),[failed,error]=useState(false)
  const [attempt,retry]=useState(0)
  useEffect(()=>{
    let active=true
    error(false)
    // Native enumeration is local and runs only while opening Appearance.
    const work=window.__TAURI__?request('installed_fonts'):Promise.resolve([])
    work.then(rows=>{if(active)loaded(rows)}).catch(()=>{if(active)error(true)})
    return ()=>{active=false}
  },[attempt])
  const fonts=useMemo(()=>fontChoices(catalog||[],lang),[catalog,lang])
  const system={value:'system-ui',names:['system-ui','system default'],label:t('systemFont')}
  const chosen=value==='system-ui'?system:fonts.find(f=>f.names.some(name=>name.toLowerCase()===value.toLowerCase()))
  function item(font){
    const isSystem=font===system
    return <CommandItem key={font.value} value={font.value} keywords={[font.label,...font.names]}
      onSelect={()=>{onChange(font.value);setOpen(false)}}>
      {isSystem&&<Monitor/>}
      <span>{font.label}{font.label!==font.value&&!isSystem&&<small>{font.value}</small>}</span>
      {chosen===font&&<Check className="ml-auto"/>}
    </CommandItem>
  }
  return <Popover open={open} onOpenChange={setOpen}>
    <PopoverTrigger asChild>
      <Button variant="outline" size="sm" className="fontName" role="combobox" aria-expanded={open} aria-label={t('font')}>
        <Type/><span>{chosen?.label||value}</span><ChevronsUpDown/>
      </Button>
    </PopoverTrigger>
    <PopoverContent className="fontMenu" align="end" sideOffset={6} collisionPadding={12}>
      <Command label={t('font')} loop>
        <CommandInput aria-label={t('fontSearch')} placeholder={t('fontSearch')}/>
        <CommandList>
          <CommandEmpty>{t('noFonts')}</CommandEmpty>
          {item(system)}
          {catalog===null&&!failed&&<Skeleton className="m-2 h-8"/>}
          {fonts.map(item)}
        </CommandList>
        {failed&&<div className="fontFailure">{t('fontError')}<Button size="sm" variant="ghost" onClick={()=>retry(attempt+1)}>{t('retry')}</Button></div>}
      </Command>
    </PopoverContent>
  </Popover>
}
