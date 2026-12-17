import {useLayoutEffect,useRef,useState} from 'react'
import {ChevronLeft,ChevronRight,Maximize2,ArrowUpRight,X} from 'lucide-react'
import {Dialog,DialogClose,DialogContent,DialogTitle,DialogTrigger} from './ui/dialog'
import {Button} from './ui/button'
import {renderRoom} from '../room-map.js'
import {ground,tileAt} from '../room-grid.js'
import {roomURL} from '../common.js'
import {t} from '../i18n.js'

function MapCanvas({room,size}){
  const ref=useRef()
  useLayoutEffect(()=>{renderRoom(ref.current,room)},[room,size])
  return <canvas ref={ref} width={size} height={size} aria-label={room.name+' · '+t('live')}/>
}

function Inspector({room}){
  const [tile,select]=useState(null)
  function locate(e){
    const hit=tileAt(e.currentTarget.getBoundingClientRect(),e.clientX,e.clientY)
    if(tile?.[0]!==hit?.[0]||tile?.[1]!==hit?.[1])select(hit)
  }
  const [x,y]=tile||[]
  const labels=[]
  if(tile){
    labels.push(t(ground(room.terrain,x,y)))
    for(const [k,i,j] of room.buildings)if(x===i&&y===j)labels.push(k==='mineral'?room.mineral:k)
    for(const [k,i,j] of room.construction||[])if(x===i&&y===j)labels.push(k+' ('+t('sites')+')')
  }
  return <>
    <div className="mapSurface" onClick={locate}>
      <MapCanvas room={room} size={1500}/>
      {tile&&<span style={{left:x*2+'%',top:y*2+'%'}}/>}
    </div>
    <div className="tileInfo">{tile?<><b>{x}, {y}</b>{labels.join(' · ')}</>:t(room.terrain?'mapInspect':'unknownGround')}</div>
  </>
}

export function RoomMap({room,shard,cycle}){
  function onKey(e){
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault()
      cycle(e.key==='ArrowLeft'?-1:1)
    }
  }
  return <Dialog>
    <DialogTrigger asChild>
      <Button variant="ghost" id="roomMapLink" aria-label={t('expandRoom')+' · '+room.name}>
        <MapCanvas size={500} room={room}/><span><Maximize2/></span>
      </Button>
    </DialogTrigger>
    <DialogContent className="roomDialog" showCloseButton={false} aria-describedby={undefined} onKeyDown={onKey} onCloseAutoFocus={e=>{e.preventDefault();document.getElementById('roomMapLink')?.focus({preventScroll:true})}}>
      <div className="mapHeader">
        <DialogTitle><a href={roomURL(shard,room.name)} target="_blank" rel="noopener noreferrer">
          {room.name} <ArrowUpRight/></a></DialogTitle>
        <span>{shard} · {room.home?'RCL '+room.level:t('mines')}</span>
        <Button variant="ghost" size="icon" aria-label={t('before')} onClick={()=>cycle(-1)}><ChevronLeft/></Button>
        <Button variant="ghost" size="icon" aria-label={t('after')} onClick={()=>cycle(1)}><ChevronRight/></Button>
        <DialogClose asChild><Button variant="ghost" size="icon" aria-label={t('close')}><X/></Button></DialogClose>
      </div>
      <Inspector key={room.name} room={room}/>
    </DialogContent>
  </Dialog>
}
