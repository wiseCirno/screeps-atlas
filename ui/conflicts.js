import {$,put,num,stamp,choice,links} from './common.js'
import {fill,t} from './i18n.js'
export function mount(shard){
const {link,room}=links(shard)
$('content').innerHTML=fill(`<div class="battleLayout">
      <div>
        <section class="record board">
          <div class="title"><h2>~ranking~</h2><span id="matches"></span>
            <div class="choice" id="sourceFilter" aria-label="~players~">
              <button data-source="all" aria-pressed="true">~all~</button>
              <button data-source="multiple" aria-pressed="false">~multi~</button>
            </div>
            <input id="search" type="search" placeholder="~find~" aria-label="~find~">
          </div>
          <div class="tableWrap">
            <table><thead><tr><th>#</th><th>~room~</th><th>~players~</th><th>~damage~ ↓</th><th>~recent~</th></tr></thead>
              <tbody id="ranking"></tbody></table>
          </div>
          <div class="pageBar"><span id="range"></span><button id="prev">~before~</button><span id="page"></span><button id="next">~after~</button></div>
        </section>
      </div>
      <div class="atlas">
        <section>
          <div class="title"><h2>~heat~</h2><small id="dimensions"></small></div>
          <div class="matrix">
            <canvas id="heat" width="732" height="732" aria-label="~heat~"></canvas>
          </div>
          <div class="scale"><span>~low~</span><i></i><i></i><i></i><i></i><i></i><span>~high~</span><span id="scanned"></span></div>
          <div id="focus"></div>
        </section>
        <div id="battleTotals"></div>
      </div>
    </div>
    <p class="fine">~battleNote~</p>`)
const colors=['#653327','#89402e','#bd5130','#ec7138','#ffb45d']
const size=12
let data,results=[],page=0,focus,spots,lookup,multiple=false
function replay(parent,r,detail=false){
 if(!Number.isSafeInteger(r.last)||r.last<=0){
   if(!detail)parent.textContent='—'
   return
 }
 // The elapsed time is relative to the snapshot. Link to the original event tick.
 const elapsed=data.tick-r.last
 const label=detail?t('replay')+' · T '+num(r.last):elapsed>0?num(elapsed)+' '+t('ago'):t('interval')
 const a=link(put(parent,'a',label,'replay'),r.room,r.last)
 a.setAttribute('aria-label',a.title+', '+label)
}
function point(name){
 const [,ew,x,ns,y]=name.match(/^([WE])(\d+)([NS])(\d+)$/)
 return [(ew==='W'?-1-x:+x)+data.width/2,(ns==='N'?-1-y:+y)+data.height/2]
}
function drawMap(){
 const c=$('heat'),ctx=c.getContext('2d'),w=data.width,h=data.height
 const unit=6
 c.width=w*unit;c.height=h*unit
 ctx.fillStyle='#0d0d0d';ctx.fillRect(0,0,c.width,c.height)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const heavy=(x-w/2)%10===0||(y-h/2)%10===0
   ctx.fillStyle=heavy?'#2a2a2a':'#1c1c1c'
   ctx.fillRect(x*unit,y*unit,unit-1,unit-1)
 }
 ctx.strokeStyle='#757575';ctx.lineWidth=1
 ctx.beginPath();ctx.moveTo(c.width/2,0);ctx.lineTo(c.width/2,c.height);ctx.moveTo(0,c.height/2);ctx.lineTo(c.width,c.height/2);ctx.stroke()
 lookup=new Map()
 for(const r of results){
   const [x,y]=point(r.room)
   lookup.set(x+','+y,r)
   const i=Math.min(4,Math.max(0,Math.floor(Math.log10(r.damage))-2))
   ctx.fillStyle=colors[i]
   const b=i>=3?2:0
   ctx.fillRect(x*unit-b,y*unit-b,unit+2*b,unit+2*b)
 }
 spots=ctx.getImageData(0,0,c.width,c.height)
}
function show(r){
 focus=r
 const canvas=$('heat'),ctx=canvas.getContext('2d')
 ctx.putImageData(spots,0,0)
 const target=$('focus')
 target.replaceChildren()
 for(const tr of $('ranking').children)tr.classList.toggle('selected',tr.dataset.room===r?.room&&!!r)
 if(!r){put(target,'p',t('empty'),'fine');return}
 const [x,y]=point(r.room).map(v=>v*6+3)
 ctx.strokeStyle='white';ctx.lineWidth=2
 ctx.strokeRect(x-11,y-11,22,22)
 ctx.beginPath()
 for(const s of [-1,1]){
   ctx.moveTo(x+s*14,y);ctx.lineTo(x+s*26,y)
   ctx.moveTo(x,y+s*14);ctx.lineTo(x,y+s*26)
 }
 ctx.stroke()
 const head=put(target,'div',null,'title')
 put(head,'small','#'+String(r.rank).padStart(2,'0'));room(head,r.room)
 put(head,'strong',num(r.damage))
 replay(target,r,true)
 for(const player of r.parts){
   const info=put(target,'div',null,'contributor')
   put(info,'span',player.name);put(info,'span',num(player.damage))
 }
}
function rows(){
 const list=$('ranking')
 list.replaceChildren()
 const first=page*size,chunk=results.slice(first,first+size)
 for(const r of chunk){
   const tr=put(list,'tr')
   tr.dataset.room=r.room
   put(tr,'td',String(r.rank).padStart(2,'0'),'position')
   room(put(tr,'td'),r.room)
   const user=put(tr,'td')
   const pick=put(user,'button',r.parts[0].name,'player')
   pick.title=t('details')+' · '+r.room
   if(r.parts.length>1)put(pick,'span','+'+(r.parts.length-1))
   const dmg=put(tr,'td')
   put(dmg,'b',num(r.damage))
   const bar=put(dmg,'div',null,'intensity')
   const width=100*r.damage/data.rows[0].damage
   put(bar,'i').style.width=width+'%'
   replay(put(tr,'td'),r)
   tr.onmouseenter=()=>show(r)
   tr.onclick=e=>{
     if(e.target.closest('a'))return
     show(r)
     if(matchMedia('(max-width:940px)').matches)$('focus').scrollIntoView({block:'nearest'})
   }
   pick.onfocus=()=>show(r)
 }
 if(!chunk.length)put(put(list,'tr'),'td',data.rows.length?t('empty'):t('empty'),'nothing').colSpan=5
 $('matches').textContent=num(results.length)
 $('range').textContent=(chunk.length?first+1:0)+'–'+(first+chunk.length)+' / '+num(results.length)
 $('page').textContent=(page+1)+' / '+Math.max(1,Math.ceil(results.length/size))
 $('prev').disabled=!page
 $('next').disabled=first+size>=results.length
 show(chunk.find(r=>r.room===focus?.room)||chunk[0])
}
function filter(){
 const q=$('search').value.trim().toLowerCase()
 results=data.rows.filter(r=>(!multiple||r.parts.length>1)&&
   (r.room.toLowerCase().includes(q)||r.parts.some(p=>p.name.toLowerCase().includes(q))))
 page=Math.min(page,Math.max(0,Math.ceil(results.length/size)-1))
 drawMap();rows()
}
function render(s){
 data=s
 $('dimensions').textContent=s.width+' × '+s.height
 $('scanned').textContent=t('scanned')+' '+num(s.scanned)
 const root=$('battleTotals')
 root.replaceChildren()
 for(const [label,value] of [[t('hot'),num(s.rows.length)],[t('damage'),num(s.total)],[t('peak'),num(s.rows[0]?.damage||0)]]){
   const line=put(root,'div',null,'contributor')
   put(line,'span',label);put(line,'strong',value)
 }
 filter()
}
function nearest(e){
 const rect=$('heat').getBoundingClientRect()
 const x=(e.clientX-rect.left)/rect.width*data.width-.5,y=(e.clientY-rect.top)/rect.height*data.height-.5
 let best=2.6,item
 for(let i=Math.round(x)-2;i<=Math.round(x)+2;i++)for(let j=Math.round(y)-2;j<=Math.round(y)+2;j++){
   const r=lookup.get(i+','+j),d=(i-x)**2+(j-y)**2
   if(r&&d<best){best=d;item=r}
 }
 return item
}
$('heat').onpointermove=e=>{
 const r=nearest(e)
 $('heat').style.cursor=r?'pointer':'crosshair'
 if(r&&r!==focus)show(r)
}
$('heat').onclick=e=>{
 const r=nearest(e)
 if(!r)return
 focus=r;page=Math.floor(results.indexOf(r)/size);rows()
}
choice('sourceFilter','source',s=>{multiple=s==='multiple';page=0;filter()})
$('search').oninput=()=>{page=0;filter()}
$('prev').onclick=()=>{page--;rows()}
$('next').onclick=()=>{page++;rows()}
return {render}
}
