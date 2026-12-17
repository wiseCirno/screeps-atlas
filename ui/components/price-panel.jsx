import {useState,useMemo,useLayoutEffect,useRef} from 'react'
import {ChevronLeft,ChevronRight} from 'lucide-react'
import {Segment} from './navigation-controls.jsx'
import {Card} from './ui/card'
import {Button} from './ui/button'
import {Skeleton} from './ui/skeleton'
import {Picker} from './controls.jsx'
import {Resource} from './resource.jsx'
import {priceSeries,studies,overlays,lowerStudies} from '../indicators.js'
import {num} from '../common.js'
import {t} from '../i18n.js'
import {stored,save} from '../app.js'

const frames=['dailyLine','weekK','dayK','intraday']
const fmt=v=>num(v,3)
const direction=n=>n>0?'rise':n<0?'fall':'flat'
const entries=a=>Object.fromEntries(a.map(k=>[k,t(k)]))
const label=n=>Math.abs(n)>=1e5?new Intl.NumberFormat(document.documentElement.lang,{notation:'compact',maximumFractionDigits:1}).format(n):fmt(n)
function useChoice(key,options,initial){
  const [value,set]=useState(()=>options.includes(stored(key))?stored(key):initial)
  return [value,v=>{set(v);save(key,v)}]
}
function spans(lines,index){
  return lines.map(l=><span style={{color:l.color}} key={l.name}>{l.name} {fmt(l.values[index])}</span>)
}
function Lines({series,x,y,skip}){
  return series.map(l=>{
    const points=l.values.slice(skip).map((v,i)=>v==null?'':x(i)+','+y(v)).filter(Boolean)
    return <polyline key={l.name} points={points.join(' ')} fill="none" stroke={l.color} strokeWidth="1.35" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
  })
}

function Plot({series,frame,overlay,indicator}){
  const candle=frame==='dayK'||frame==='weekK'
  const root=useRef(null)
  const [width,resize]=useState(630)
  useLayoutEffect(()=>{
    const host=root.current
    const update=()=>{if(host.clientWidth)resize(host.clientWidth)}
    const observer=new ResizeObserver(update)
    observer.observe(host);update()
    return ()=>observer.disconnect()
  },[])
  const [picked,choose]=useState(null),[hovered,hover]=useState(null),[offset,move]=useState(0)
  const end=Math.max(1,series.length-offset),start=Math.max(0,end-60)
  const visible=useMemo(()=>series.slice(0,end),[series,end])
  const {upper,lower,histogram}=useMemo(()=>studies(visible,overlay,indicator),[visible,overlay,indicator])
  const bars=visible.slice(start),n=bars.length
  const shift=step=>{move(n=>Math.max(0,Math.min(series.length-60,n+step)));choose(null)}
  const right=Math.max(1,width-82)
  const focus=hovered??picked
  const index=Math.min(n-1,focus??n-1),p=bars[index]
  const delta=index+start>0?100*(p.close/series[start+index-1].close-1):null
  const step=right/n,x=i=>step*(i+.5),w=Math.min(17,step*.63)
  const prices=bars.flatMap(p=>[p.high,p.low]).concat(upper.flatMap(l=>l.values.slice(start)))
  const ceil=Math.max(...prices),floor=Math.min(...prices)
  const y=v=>ceil===floor?94:10+162*(ceil-v)/(ceil-floor)
  const hist=histogram?.slice(start)
  const levels=lower.flatMap(l=>l.values.slice(start)).filter(Number.isFinite)
  if(hist)levels.push(0,...hist)
  if(indicator==='RSI')levels.push(0,100)
  const low=levels.length?Math.min(...levels):0,high=levels.length?Math.max(...levels):1
  const z=v=>low===high?46:6+80*(high-v)/(high-low)
  const compactDate=d=>frame==='intraday'?d.slice(-5):d.slice(5)
  const times=[...new Set([0,Math.floor((n-1)/2),n-1])]
  const pointAt=e=>{
    const rect=e.currentTarget.getBoundingClientRect()
    const i=Math.floor((e.clientX-rect.left)*width/(rect.width*step))
    return i>=0&&i<n?i:null
  }
  const inspect={
    onPointerMove:e=>{if(e.pointerType!=='touch')hover(pointAt(e))},
    onPointerLeave:()=>hover(null),
    onPointerCancel:()=>hover(null),
    onClick:e=>choose(pointAt(e))
  }
  const keyboard=e=>{
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      e.preventDefault()
      hover(null)
      choose(Math.min(n-1,Math.max(0,index+(e.key==='ArrowRight'?1:-1))))
    }
    if(e.key==='Escape'){hover(null);choose(null)}
  }
  return <div ref={root} className="plotBody" role="group" tabIndex={0} aria-label={t('details')} onKeyDown={keyboard}>
    <div className="quoteLegend">
      {series.length>60&&<Button variant="ghost" size="icon-xs" aria-label={t('before')} disabled={!start} onClick={()=>shift(60)}><ChevronLeft/></Button>}
      <span>{p.date} UTC</span>
      {series.length>60&&<Button variant="ghost" size="icon-xs" aria-label={t('after')} disabled={!offset} onClick={()=>shift(-60)}><ChevronRight/></Button>}
      {candle?<span>O {fmt(p.open)}　H {fmt(p.high)}　L {fmt(p.low)}　C {fmt(p.close)}</span>:<span>{fmt(p.close)} Cr</span>}
      <b className={direction(delta)}>{delta==null?'—':(delta>0?'+':'')+num(delta,2)+'%'}</b>
      <span>{p.volume==null?t('sampleCount')+' '+p.count:'VOL '+num(p.volume)}</span>
    </div>
    <div className="indicatorValues">{spans(upper,index+start)}</div>
    <div className="pricePlot">
    <svg viewBox={'0 0 '+width+' 185'} className="mainStudy" {...inspect}>
      <defs><linearGradient id="seriesArea" x2="0" y2="1">
        <stop stopColor="var(--accent)" stopOpacity=".22"/><stop offset="100%" stopColor="var(--accent)" stopOpacity=".02"/>
      </linearGradient></defs>
      {(ceil===floor?[.5]:[0,.25,.5,.75,1]).map(r=><g key={r}>
        <path d={'M0 '+(10+162*r)+'h'+right} stroke="var(--line)" strokeDasharray="3 3"/>
        <text x={width-3} y={14+162*r} textAnchor="end">{label(ceil-(ceil-floor)*r)}</text>
      </g>)}
      {candle?bars.map((bar,i)=><g key={bar.date} className={direction(bar.close-bar.open)}>
        <line x1={x(i)} x2={x(i)} y1={y(bar.high)} y2={y(bar.low)} stroke="currentColor" strokeWidth="1.5"/>
        <rect x={x(i)-w/2} y={Math.min(y(bar.open),y(bar.close))} width={w} height={Math.max(1.8,Math.abs(y(bar.open)-y(bar.close)))} fill="currentColor"/>
      </g>):<>
        <polygon points={[x(0)+',180',...bars.map((b,i)=>x(i)+','+y(b.close)),x(n-1)+',180'].join(' ')} fill="url(#seriesArea)"/>
        <polyline points={bars.map((b,i)=>x(i)+','+y(b.close)).join(' ')} stroke="var(--accent)" strokeWidth="2.2" fill="none" strokeLinejoin="round"/>
      </>}
      <Lines series={upper} x={x} y={y} skip={start}/>
      <path d={'M'+x(index)+' 1v180'} stroke="var(--muted)" strokeDasharray="3 4"/>
      {(!candle||focus!=null)&&<circle cx={x(index)} cy={y(p.close)} r="3.5" fill="var(--accent)"/>}
    </svg>
    {focus!=null&&<span className="priceTip" style={{
      left:x(index),top:y(p.close),
      transform:'translate('+(right-x(index)<140&&x(index)>right/2?'calc(-100% - 10px)':'10px')+', '+(y(p.close)<32?'9px':'calc(-100% - 9px)')+')'
    }}>{fmt(p.close)} Cr</span>}
    </div>
    <div className="indicatorValues">{hist&&<span>{indicator} {fmt(hist[index])}</span>}{spans(lower,index+start)}</div>
    <svg viewBox={'0 0 '+width+' 108'} className="lowerStudy" {...inspect}>
      {(low===high?[low]:[low,high]).map((v,i)=><g key={i}>
        <path d={'M0 '+z(v)+'h'+right} stroke="var(--line)"/>
        <text x={width-3} y={z(v)+4} textAnchor="end">{label(v)}</text>
      </g>)}
      {hist&&<line x1="0" x2={right} y1={z(0)} y2={z(0)} stroke="var(--line)"/>}
      {hist?.map((v,i)=><rect key={i} className={direction(indicator==='VOL'?bars[i].close-(bars[i-1]?.close??bars[i].open):v)}
        x={x(i)-w/2} y={Math.min(z(0),z(v))} height={Math.abs(z(v)-z(0))} width={w} fill="currentColor" opacity=".76"/>)}
      <Lines series={lower} x={x} y={z} skip={start}/>
      <path d={'M'+x(index)+' 0v86'} stroke="var(--muted)" strokeDasharray="3 4"/>
      {times.map(i=><text key={i} x={Math.max(22,Math.min(right-22,x(i)))} y="103" textAnchor="middle">{compactDate(bars[i].date)}</text>)}
    </svg>
  </div>
}

export function PricePanel({data,hold}){
  const [frame,setFrame]=useChoice('priceFrame',frames,'dailyLine')
  const [overlay,setOverlay]=useChoice('overlay',overlays,'MA')
  const [study,setStudy]=useChoice('study',lowerStudies,'MACD')
  const sampling=frame==='dayK'||frame==='intraday'
  const available=lowerStudies.filter(s=>!sampling||!['VOL','OBV'].includes(s))
  const selected=available.includes(study)?study:'MACD'
  const bars=useMemo(()=>priceSeries(data,frame),[data,frame])
  const note=sampling?'midNote':frame==='weekK'?'weekNote':'dayNote'
  return <Card className="assetChart" onPointerEnter={e=>{if(e.pointerType!=='touch')hold(true)}}
    onPointerLeave={()=>hold(false)} onPointerCancel={()=>hold(false)}>
    <div className="quoteLead"><h2><Resource type={data.type}/></h2>
      <strong>{fmt(bars.at(-1)?.close??data.reference)} <small>Cr</small></strong>
      <Picker name={t('overlay')} value={overlay} items={entries(overlays)} onChange={setOverlay}/>
      <Picker name={t('study')} value={selected} items={entries(available)} onChange={setStudy}/>
    </div>
    <Segment title="date" cls="timeframes" value={frame} options={Object.fromEntries(frames.map(f=>[f,f]))} change={setFrame}/>
    {bars.length?<Plot key={data.type+frame} series={bars} frame={frame} overlay={overlay} indicator={selected}/>:
      data.historyAt||data.loadError||sampling?<p className="plotWait">{t(sampling?'awaitSamples':'statsUnavailable')}</p>:<Skeleton className="plotWait"/>}
    <p className="dataSource">{t(note)}{bars.length<26?' '+t('warmup'):''}</p>
  </Card>
}
