import {$,put,num,stamp,choice,links} from './common.js'
import {fill,t} from './i18n.js'
export function mount(shard){
const {link,room}=links(shard)
$('content').innerHTML=fill(`<div class="tiles" id="totals"></div>
    <div class="splitPanels">
      <section class="trends">
        <div class="title"><h2 id="chartTitle">~balance~</h2>
          <div class="choice" id="mode">
            <button data-kind="energy" aria-pressed="true">~energy~</button><button data-kind="creeps">~parts~</button><button data-kind="control">~growth~</button>
          </div>
        </div>
        <div id="legend"></div>
        <div id="plot" tabindex="0" role="group" aria-label="~details~"><div id="tooltip" hidden></div></div>
        <p class="fine" id="chartNote"></p>
      </section>
      <section class="preview">
        <div class="title"><h2>~live~</h2>
          <div class="cycle"><button id="previous" aria-label="~before~">‹</button><a id="roomLink" rel="noopener noreferrer" target="_blank"></a><button id="nextRoom" aria-label="~after~">›</button></div>
        </div>
        <div id="mapwrap"><a target="_blank" id="roomMapLink" rel="noopener noreferrer"><canvas id="roomMap" width="500" height="500"></canvas></a>
         <dl id="roomStats"></dl></div>
        <div id="roomFoot"></div>
      </section>
    </div>
    <section class="record">
      <div class="title"><h2>~rooms~</h2><div class="choice" id="roomFilter"><button data-type="all" aria-pressed="true">~all~</button><button data-type="home">~homes~</button><button data-type="mine">~mines~</button></div></div>
      <div class="tableWrap"><table><thead id="columns"></thead><tbody id="rooms"></tbody></table></div>
      <p class="fine" id="roomNote"></p>
    </section>
    <div id="account" class="readings"></div>`)
const hours=3600000
let data,scope='',kind='energy',filter='all',sort='energyHarvested',desc=true,selected=''
const muted='#888',aqua='#4bcbb2',orange='#ff8045',blue='#609fff',violet='#b497ff'
const labels={energyHarvested:t('harvest'),energyCreeps:t('spawn'),energyConstruction:t('repair'),energyControl:t('upgrade'),
  creepsProduced:t('made'),creepsLost:t('lost'),powerProcessed:t('power'),pvpDamage:t('damage'),expense:t('expense')}
const colors={energyHarvested:aqua,energyConstruction:orange,energyCreeps:blue,energyControl:violet,expense:orange,creepsProduced:blue,creepsLost:orange}
const sum=(rows,key)=>rows.reduce((n,r)=>n+r[key],0)
const history=()=>scope?data.rooms.find(r=>r.name===scope).history:data.history
function svg(parent,tag,attrs,text){
 const el=document.createElementNS('http://www.w3.org/2000/svg',tag)
 for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v)
 if(text!=null)el.textContent=text
 parent.append(el)
 return el
}
function drawCurve(root,points,key,base,fill,stroke){
 const path=points.slice(0,-1).map(([x,y],i)=>(i?'L':'M')+x+' '+y).join(' ')
 const color=colors[key]
 const gradient=svg(root,'linearGradient',{id:fill,x1:0,y1:0,x2:0,y2:1})
 for(const [offset,opacity] of [[0,.22],[1,.01]])svg(gradient,'stop',{offset,'stop-color':color,'stop-opacity':opacity})
 svg(root,'path',{d:path+' L'+points.at(-2)[0]+' '+base+' L'+points[0][0]+' '+base+' Z',fill:'url(#'+fill+')'})
 svg(root,'path',{d:path,fill:'none',stroke:color,'stroke-width':stroke,'stroke-linejoin':'round','stroke-linecap':'round'})
 svg(root,'path',{d:'M'+points.at(-2).join(' ')+' L'+points.at(-1).join(' '),fill:'none',stroke:color,'stroke-width':stroke,'stroke-dasharray':base<50?'2 2':'5 5',opacity:.8})
}
function cards(){
 const root=$('totals'),list=history()
 root.replaceChildren()
 for(const key of ['energyHarvested','energyConstruction','energyCreeps','energyControl']){
   const tile=put(root,'section',null,'tile')
   const caption=put(tile,'div',labels[key],'tileTitle')
   const icon=svg(caption,'svg',{viewBox:'0 0 20 20',fill:'none',stroke:'currentColor','stroke-width':1.45,'stroke-linejoin':'round','stroke-linecap':'round','aria-hidden':true})
   svg(icon,'path',{d:({energyHarvested:'M11 2 3 11h6l-1 7 9-10h-7z',energyConstruction:'M12 2a5 5 0 0 0-5 6L2 14l4 4 6-6a5 5 0 0 0 6-6l-4 3-3-3 3-4z',energyCreeps:'M10 2 18 6v8l-8 4-8-4V6zM2 6l8 4 8-4m-8 4v8',energyControl:'M3 16V9m7 7V5m7 11V2'})[key]})
   put(tile,'strong',num(sum(list,key)))
   const row=put(tile,'div',null,'tileTail')
   const cur=put(row,'span',t('interval')+' ')
   put(cur,'b',num(list.at(-1)[key]))
   const points=list.map(r=>r[key]),min=Math.min(...points),range=Math.max(1,Math.max(...points)-min)
   const graph=svg(row,'svg',{viewBox:'0 0 112 32','aria-hidden':true})
   drawCurve(graph,points.map((v,i)=>[i*110/7+1,27-(v-min)/range*23]),key,32,'tile-'+key,1.6)
 }
}

function trend(){
 if(!data)return
 const area=$('plot'),tip=$('tooltip'),legend=$('legend')
 const list=history().map(r=>({...r,expense:r.energyConstruction+r.energyCreeps+r.energyControl}))
 const [title,keys]={
    energy:[t('balance'),['energyHarvested','expense']],
    creeps:[t('parts'),['creepsProduced','creepsLost']],
    control:[t('upgrade'),['energyControl']]
 }[kind]
 $('chartTitle').textContent=title
 $('chartNote').textContent=t('chartNote')
 legend.replaceChildren()
 for(const key of keys){
   const item=put(legend,'span',labels[key]);item.style.setProperty('--curve',colors[key])
   put(item,'b',num(sum(list,key)))
 }
 area.replaceChildren(tip);tip.hidden=true
 const w=Math.max(area.clientWidth,240),h=area.clientHeight||230
 const root=svg(area,'svg',{width:w,height:h,viewBox:'0 0 '+w+' '+h,'aria-hidden':'true'})
 const peak=Math.max(1,...list.flatMap(r=>keys.map(k=>r[k])))
 const unit=Math.max(4,10**Math.floor(Math.log10(peak))/4)
 const ceiling=4*Math.ceil((Math.ceil(peak/unit)*unit)/4)
 const left=w<440?45:54,bottom=h-32,right=w-19,top=14
 const x=i=>left+(right-left)*i/7,y=n=>bottom-(bottom-top)*n/ceiling
 for(let i=0;i<=4;i++){
   const v=ceiling*i/4
   svg(root,'line',{x1:left,x2:right,y1:y(v),y2:y(v),stroke:'var(--line)','stroke-dasharray':i?'3 4':'none'})
   svg(root,'text',{x:left-9,y:y(v)+4,'text-anchor':'end',fill:muted},v>=1000?num(v/1000,2)+'k':num(v,1))
 }
 list.forEach(({end},i)=>{
   if(w>440||i===7||i%2===0&&i<6)svg(root,'text',{x:x(i),y:h-6,'text-anchor':'middle',fill:i===7?'var(--text)':muted},i===7?t('interval'):stamp(end,true))
 })
 for(const key of keys){
   const points=list.map((r,i)=>[x(i),y(r[key])])
   drawCurve(root,points,key,bottom,'graph-'+key,2)
   for(const [cx,cy] of points)svg(root,'circle',{cx,cy,r:2.9,fill:'var(--card)',stroke:colors[key],'stroke-width':1.7})
 }
 const rule=svg(root,'line',{y1:top,y2:bottom,stroke:'#999','stroke-dasharray':'3 3',opacity:0})
 let idx=7
 function highlight(i){
   idx=Math.min(7,Math.max(0,i))
   const row=list[idx]
   for(const attr of ['x1','x2'])rule.setAttribute(attr,x(idx))
   rule.setAttribute('opacity',1)
   tip.hidden=false
   tip.replaceChildren()
   put(tip,'small',stamp(row.end-3*hours)+' – '+stamp(Math.min(row.end,data.at),true))
   for(const key of keys){
     const text=put(tip,'div',labels[key])
     put(text,'b',num(row[key])).style.color=colors[key]
   }
   tip.style.left=Math.max(0,Math.min(w-tip.offsetWidth,x(idx)+(idx>3?-tip.offsetWidth-10:10)))+'px'
 }
 function hide(){tip.hidden=true;rule.setAttribute('opacity',0)}
 area.onpointermove=area.onpointerdown=e=>highlight(Math.round((e.clientX-area.getBoundingClientRect().left-left)*7/(right-left)))
 area.onpointerleave=area.onblur=hide
 area.onfocus=()=>highlight(idx)
 area.onkeydown=e=>{
   if(e.key==='Escape')hide()
   if(['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();highlight(idx+(e.key==='ArrowRight'?1:-1))}
 }
}
function drawRoom(r){
 const canvas=$('roomMap'),p=canvas.getContext('2d')
 canvas.setAttribute('aria-label',r.name+' · '+t('live'))
 p.fillStyle='#111';p.fillRect(0,0,500,500)
 for(let j=0;j<2500;j++){
   const v=Number(r.terrain?.[j]||0)
   p.fillStyle=v&1?'#383838':v&2?'#1d302b':'#141414'
   p.fillRect(j%50*10,Math.floor(j/50)*10,10,10)
 }
 for(let i=0;i<500;i+=50){
   p.fillStyle='#ffffff0a';p.fillRect(i,0,1,500);p.fillRect(0,i,500,1)
 }
 const roads=new Set(r.buildings.filter(([k])=>k==='road').map(([,x,y])=>x*50+y))
 for(const [k,x,y] of r.buildings){
   if(k==='road'){
     p.strokeStyle='#868686';p.lineWidth=3;p.lineCap='round'
     for(const [dx,dy] of [[0,1],[1,0],[1,1],[1,-1]]){
       if(!roads.has((x+dx)*50+y+dy))continue
       p.beginPath();p.moveTo(10*x+5,10*y+5);p.lineTo(10*(x+dx)+5,10*(y+dy)+5);p.stroke()
     }
   }
   if(k==='rampart'||k==='constructedWall'){p.fillStyle=k==='rampart'?'#358969':'#62707a';p.fillRect(10*x,10*y,10,10)}
 }
 for(const [k,x,y] of r.buildings){
   const color={tower:'#ffeac1',mineral:'#90afff',source:'#ffe27b',spawn:'#fff',extension:'#efb968',storage:'#fff',
    terminal:'#ddd',controller:'#5be1af',lab:'#ad9efe',factory:'#fe9061',link:'#85b3f4',observer:'#ccc',powerSpawn:'#ee716d',container:'#b0b1ad',nuker:'#f09777',extractor:'#8cb3ff'}[k]
   if(!color)continue
   const size=['source','controller','storage','spawn','terminal','mineral'].includes(k)?13:8
   const cx=x*10+5,cy=y*10+5
   p.fillStyle=color;p.strokeStyle='#111';p.lineWidth=2
   p.beginPath()
   if(['extension','spawn','controller','lab','tower'].includes(k))p.arc(cx,cy,size/2,0,Math.PI*2)
   else p.rect(cx-size/2,cy-size/2,size,size)
   p.stroke();p.fill()
   if(k==='spawn'||k==='controller'){p.fillStyle='#141414';p.fillRect(cx-3,cy-3,6,6)}
 }
}
function preview(name){
 const r=data.rooms.find(o=>o.name===name)||data.rooms[0]
 selected=r.name
 $('roomLink').textContent=selected
 link($('roomLink'),selected);link($('roomMapLink'),selected)
 drawRoom(r)
 const stats=$('roomStats')
 stats.replaceChildren()
 for(const [title,v] of [[t('controller'),r.home?'RCL '+r.level:t('mines')],...(r.goal?[[t('progress'),num(r.progress/r.goal*100,1)+'%']]:[]),[t('creeps'),num(r.creeps)],[t('mineral'),r.mineral],
   ...(r.home?[[t('shield'),r.shield?num(r.shield/1e6,2)+' M':'—'],[t('stock'),num(r.energy)]]:[[t('sites'),num(r.sites)],[t('road'),r.buildings.filter(o=>o[0]==='road').length]])]){
   put(stats,'dt',title);put(stats,'dd',v)
 }
 const foot=$('roomFoot')
 foot.replaceChildren()
 for(const [label,tint] of [[t('source'),'#ffe27b'],[t('extension'),'#efb968'],[t('lab'),violet],[t('wall'),'#358969']])
   put(foot,'span',label).style.setProperty('--curve',tint)
 for(const row of $('rooms').children)row.classList.toggle('selected',row.dataset.name===selected)
}
function cycle(delta){
 const i=data.rooms.findIndex(r=>r.name===selected)
 preview(data.rooms[(i+delta+data.rooms.length)%data.rooms.length].name)
}
const fields=[['name',t('room')],['level','RCL'],['energyHarvested',t('harvest')],['energyConstruction',t('repair')],['energyCreeps',t('spawn')],['energyControl',t('growth')],['creepsProduced',t('made')],['creepsLost',t('lost')],['energy',t('stock')],['creeps',t('creeps')]]
function table(){
 const head=$('columns'),body=$('rooms')
 head.replaceChildren();body.replaceChildren()
 const tr=put(head,'tr')
 for(const [k,label] of fields){
   const th=put(tr,'th')
   if(k===sort)th.setAttribute('aria-sort',desc?'descending':'ascending')
   const b=put(th,'button',label+(sort===k?(desc?' ↓':' ↑'):''))
   b.onclick=()=>{desc=sort===k?!desc:k!=='name';sort=k;table()}
 }
 const list=data.rooms.filter(r=>filter==='all'||r.home===(filter==='home')).map(r=>{
   const row={...r}
   for(const [k] of fields)if(!(k in r))row[k]=sum(r.history,k)
   return row
 })
 list.sort((a,b)=>a[sort]==null?b[sort]==null?0:1:b[sort]==null?-1:(desc?-1:1)*(sort==='name'?a.name.localeCompare(b.name):a[sort]-b[sort]))
 for(const r of list){
   const row=put(body,'tr')
   row.dataset.name=r.name
   row.classList.toggle('selected',r.name===selected)
   row.onclick=e=>{if(!e.target.closest('a'))preview(r.name)}
   for(const [k] of fields){
     const td=put(row,'td')
     if(k==='name'){
       const b=put(td,'button',r.name,'viewRoom')
       b.title=t('live')+' '+r.name
       link(put(td,'a','↗','go'),r.name).setAttribute('aria-label',t('live')+' '+r.name)
     }else if(k==='level'){
       put(td,'span',r.home?'RCL '+r.level:t('mines'),r.home?'role':'role remote')
       if(r.goal)td.title=num(r.progress)+' / '+num(r.goal)+' · '+num(r.progress/r.goal*100,1)+'%'
     }else td.textContent=num(r[k])
   }
 }
 if(!list.length)put(put(body,'tr'),'td',t('empty'),'nothing').colSpan=fields.length
 $('roomNote').textContent=t('previewRoom')+(data.skipped.length?' · '+t('skipped')+' '+data.skipped.join(', '):'')
}
function account(){
 const target=$('account'),a=data.account
 target.replaceChildren()
 const level=Math.floor(Math.pow(a.gcl/1e6,1/2.4))+1
 const start=Math.round((level-1)**2.4*1e6),end=Math.round(level**2.4*1e6)
 const progress=(a.gcl-start)/(end-start)
 const readings=[
   ['GCL',level,num(progress*100,2)+'%'],
   [t('credits'),num(a.credits/1e6,2)+' M','Cr'],
   [t('power'),num(sum(data.history,'powerProcessed')),'Σ '+num(a.power)],
   ['CPU',num(a.cpu),a.name]]
 for(const [title,val,note] of readings){
   const block=put(target,'div')
   put(block,'span',title);put(block,'strong',val);put(block,'span',note)
 }
}
function render(s){
 data=s
 const sel=$('scope')
 sel.replaceChildren(new Option(t('allRooms')+' · '+data.rooms.length,''))
 for(const r of data.rooms)sel.add(new Option(r.name+(r.home?'':' · '+t('mines')),r.name))
 if(!data.rooms.some(r=>r.name===scope))scope=''
 sel.value=scope
 cards();trend();table();preview(selected);account()
 $('plot').setAttribute('aria-label',t('details'))
}
$('scope').onchange=e=>{scope=e.target.value;cards();trend();if(scope)preview(scope)}
$('previous').onclick=()=>cycle(-1)
$('nextRoom').onclick=()=>cycle(1)
choice('mode','kind',k=>{kind=k;trend()})
choice('roomFilter','type',k=>{filter=k;table()})
const observer=new ResizeObserver(trend)
observer.observe($('plot'))
return {render,destroy(){observer.disconnect()}}
}
