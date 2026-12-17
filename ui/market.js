import {$,put,num,stamp,choice} from './common.js'
import {fill,t} from './i18n.js'
import {localDay,topResources,sortTrades,recipes} from './logic.js'

const sum=(rows,key)=>rows.reduce((s,r)=>s+r[key],0)
const total=(rows,key)=>rows.length&&rows.every(r=>r[key]!=null)?sum(rows,key):null
const shift=(d,n)=>new Date(Date.parse(d)+n*86400000).toISOString().slice(0,10)
const sign=n=>n>0?'+'+num(n,2):num(n,2)
const tint=n=>n>0?'gain':n<0?'minus':''
const limit=15
export function mount(){
  $('content').innerHTML=fill(`
    <div class="controls">
      <div class="switch" id="period"><button data-days="1" aria-pressed="true">1d</button><button data-days="7">7d</button><button data-days="30">30d</button></div>
      <div class="date"><button id="prev" aria-label="~before~">‹</button><input type="date" id="day" aria-label="~date~"><button id="next" aria-label="~after~">›</button></div>
      <button id="today">~today~</button><span class="key" id="scope"></span>
    </div>
    <div id="metrics"></div>
    <div class="panels">
    <section><div class="title"><h2>~daily~</h2><div class="key"><span class="gain">● ~sell~</span><span class="spend">● ~buy~</span></div></div><div id="chart"></div><div class="hint" id="caption"></div></section>
    <section><div class="title"><h2>~top~</h2><select id="rankingBy" aria-label="~top~"><option value="profit">~profit~</option><option value="change">~sell~</option><option value="qty">~qty~</option></select></div><div id="leaders"></div></section>
    </div>
    <section id="production" hidden><div class="title"><h2>~plan~</h2></div><div id="plans"></div><div id="planNote" class="hint"></div></section>
    <section id="daily" hidden><h2>~history~</h2><div id="dailyRows" class="scroll"></div></section>
    <section><div class="title"><h2>~performance~</h2>
      <div class="switch" id="category"><button data-filter="all" aria-pressed="true">~all~</button><button data-filter="product">~product~</button><button data-filter="raw">~raw~</button></div>
    </div><div id="products" class="scroll"></div><p class="hint">~method~</p></section>
    <section><div class="title"><h2>~orders~</h2><span id="count" class="count"></span>
      <div class="tools"><select id="side" aria-label="~direction~"><option value="">~all~</option><option value="buy">~buy~</option><option value="sell">~sell~</option><option value="other">~other~</option></select>
      <input id="search" type="search" placeholder="~filter~" aria-label="~filter~"></div></div>
      <div id="trades" class="scroll"></div>
      <div id="pages"><button id="older">~before~</button><span id="page"></span><button id="newer">~after~</button></div>
    </section>`)
  let data,period=1,category='all',page=0,selection='',current=[],sort='at',desc=true,today=''
  const day=$('day')
  function table(id,columns,keys=[]){
    const root=$(id)
    root.replaceChildren()
    const el=put(root,'table'),head=put(put(el,'thead'),'tr')
    columns.forEach((col,i)=>{
      const key=keys[i],th=put(head,'th',key?null:t(col))
      if(!key)return
      if(sort===key)th.setAttribute('aria-sort',desc?'descending':'ascending')
      const button=put(th,'button',t(col)+(key===sort?desc?' ↓':' ↑':' ↕'))
      button.onclick=()=>{
        desc=key===sort?!desc:!['home','side','type'].includes(key)
        sort=key;page=0;trades()
        $('trades').querySelector('[aria-sort] button').focus({preventScroll:true})
      }
    })
    return put(el,'tbody')
  }
  function metrics(){
    const buys=current.filter(r=>r.side==='buy'),sales=current.filter(r=>r.side==='sell')
    const products=sales.filter(r=>r.product),net=sum(current,'change'),margin=total(products,'profit')
    $('metrics').replaceChildren()
    for(const [name,value,n,cls] of [
      ['sell',num(sum(sales,'change'),2),num(sum(sales,'amount'))+' · '+t('qty'),'gain'],
      ['buy',num(-sum(buys,'change')||0,2),num(sum(buys,'amount'))+' · '+t('bought'),'spend'],
      ['net',sign(net),t('freight')+' · '+num(total(current,'fee'))+' ⚡',tint(net)],
      ['margin',sign(margin),products.length+' · '+t('orders'),margin<0?'minus':'violet']
    ]){
      const box=put($('metrics'),'section')
      put(box,'div',t(name),'hint');put(box,'strong',value,cls);put(box,'div',n,'hint')
    }
  }
  function history(){
    const chart=$('chart'),n=period===30?30:7
    const last=period!==1?day.value:[shift(day.min,6),day.value,day.value>=shift(today,-6)?today:day.value].sort().at(-1)
    chart.replaceChildren()
    chart.classList.toggle('dense',n===30)
    const points=Array.from({length:n},(_,i)=>{
      const date=shift(last,i+1-n),items=data.rows.filter(r=>r.day===date)
      return {date,buy:-sum(items.filter(x=>x.side==='buy'),'change')||0,sell:sum(items.filter(x=>x.side==='sell'),'change')}
    })
    const peak=Math.max(1,...points.flatMap(p=>[p.sell,p.buy]))
    let label=''
    for(const p of points){
      const b=put(chart,'button')
      b.title=p.date+'  ·  '+t('sell')+' '+num(p.sell,2)+'  /  '+t('buy')+' '+num(p.buy,2)+' Cr'
      b.setAttribute('aria-pressed',p.date===day.value)
      if(p.date===day.value)label=b.title
      const bars=put(b,'div',null,'amounts')
      for(const k of ['sell','buy'])put(bars,'i',null,k).style.height=Math.max(1,p[k]/peak*100)+'%'
      put(b,'span',p.date.slice(n===30?8:5))
      b.onmouseenter=b.onfocus=()=>$('caption').textContent=b.title
      b.onclick=()=>{period=1;changeDate(p.date)}
    }
    chart.onmouseleave=()=>$('caption').textContent=label
    chart.onmouseleave()
    $('daily').hidden=period===1
    if(period===1)return
    const body=table('dailyRows',['date','buy','sell','net','margin'])
    for(const p of points.reverse()){
      const row=put(body,'tr'),items=current.filter(r=>r.day===p.date)
      put(put(row,'td'),'button',p.date).onclick=()=>{period=1;changeDate(p.date)}
      put(row,'td',num(p.buy,2),'spend');put(row,'td',num(p.sell,2),'gain')
      put(row,'td',sign(sum(items,'change')))
      put(row,'td',sign(total(items.filter(i=>i.product),'profit')))
    }
  }
  function select(type){
    selection=selection===type?'':type
    $('search').value=selection;$('side').value='';page=0;trades()
    $('trades').parentElement.scrollIntoView({block:'center'})
  }
  function leaders(){
    const el=$('leaders'),by=$('rankingBy').value
    el.replaceChildren()
    for(const [i,r] of topResources(current,by).entries()){
      const b=put(el,'button',null,'leader')
      put(b,'small','0'+(i+1));put(b,'b',r.type)
      put(b,'span',by==='qty'?num(r.qty):num(r[by],2)+' Cr',tint(r[by]))
      b.onclick=()=>select(r.type)
    }
    if(!el.children.length)put(el,'p',t('empty'),'empty')
  }
  function production(){
    $('production').hidden=data.plans===undefined
    const list=$('plans');list.replaceChildren()
    for(const job of data.plans||[]){
      const el=put(list,'div',null,'lot')
      put(el,'span',job.room);put(el,'strong',job.product+' × '+num(job.amount));put(el,'small',job.step)
    }
    $('planNote').textContent=t(data.plans===null?'unavailable':list.children.length?'planned':'empty')
  }
  function products(){
    const groups=new Map()
    for(const r of current){
      if(r.side==='other'||category!=='all'&&Object.hasOwn(recipes,r.type)!==(category==='product'))continue
      if(!groups.has(r.type))groups.set(r.type,[])
      groups.get(r.type).push(r)
    }
    const body=table('products',['resource','bought','buy','qty','sell','cost','freight','unit','profit'])
    for(const [type,items] of groups){
      const buys=items.filter(r=>r.side==='buy'),sales=items.filter(r=>r.side==='sell')
      const tr=put(body,'tr'),qty=sum(sales,'amount'),net=total(sales,'profit')
      put(put(tr,'td'),'button',type).onclick=()=>select(type)
      for(const n of [sum(buys,'amount'),-sum(buys,'change'),qty,sum(sales,'change')])put(tr,'td',num(n||null,2))
      put(tr,'td',num(total(sales.filter(r=>r.product),'cost'),2));put(tr,'td',num(total(sales,'shipping'),2))
      put(tr,'td',num(net!=null&&qty?net/qty:null,3));put(tr,'td',sign(net),tint(net))
    }
    if(!body.children.length)put($('products'),'p',t('empty'),'empty')
  }
  function trades(){
    const q=$('search').value.trim().toLowerCase(),side=$('side').value
    const rows=sortTrades(current.filter(x=>(!side||x.side===side)&&(selection?x.type===selection:
      [x.type,x.home,x.other].join(' ').toLowerCase().includes(q))),sort,desc)
    const total=Math.max(1,Math.ceil(rows.length/limit))
    page=Math.max(0,Math.min(page,total-1))
    $('count').textContent=rows.length
    const body=table('trades',['time','direction','resource','room','quantity','price','change','⚡',t('freight')+' Cr','profit'],
      ['at','side','type','home','amount','price','change','fee','shipping','profit'])
    for(const r of rows.slice(page*limit,(page+1)*limit)){
      const row=put(body,'tr')
      put(put(row,'td',stamp(r.at)),'span','T '+r.tick,'note')
      put(put(row,'td'),'span',t(r.side),'tag '+r.side)
      put(row,'td',r.type);put(put(row,'td',r.home||'—'),'span',r.other||'','note')
      put(row,'td',num(r.amount||null));put(row,'td',num(r.price||null,3))
      put(row,'td',sign(r.change),tint(r.change));put(row,'td',num(r.fee));put(row,'td',num(r.shipping,2))
      put(row,'td',sign(r.profit),tint(r.profit))
      if(r.product){
        const cell=put(put(body,'tr',null,'breakdown'),'td');cell.colSpan=10
        const d=put(cell,'details')
        put(d,'summary',t('cost')+' · '+num(r.cost,2)+' Cr')
        for(const p of r.inputs)put(d,'div',p.type+'   '+num(p.amount,4)+' × '+num(p.rate,3)+' Cr · '+t(p.source))
      }
    }
    if(!rows.length)put($('trades'),'p',t('empty'),'empty')
    $('page').textContent=(page+1)+' / '+total
    $('older').disabled=!page;$('newer').disabled=page>=total-1
  }
  function changeDate(value){
    if(!data)return
    const first=shift(day.min,period-1)
    day.value=!value||value>today?today:value<first?first:value
    const start=shift(day.value,1-period)
    current=data.rows.filter(r=>r.day>=start&&r.day<=day.value)
    $('scope').textContent=[start===day.value?start:start+' — '+day.value,current.length+' · '+t('orders'),data.partial?t('partial'):'',data.missing?t('missing'):''].filter(Boolean).join('  /  ')
    $('prev').disabled=start<=day.min;$('next').disabled=day.value>=today
    for(const b of $('period').children)b.setAttribute('aria-pressed',Number(b.dataset.days)===period)
    metrics();history();leaders();production();products();trades()
  }
  function move(value){page=0;changeDate(value)}
  day.onchange=()=>move(day.value)
  $('prev').onclick=()=>move(shift(day.value,-1))
  $('next').onclick=()=>move(shift(day.value,1))
  $('today').onclick=()=>{period=1;move(today)}
  $('rankingBy').onchange=leaders
  choice('period','days',n=>{period=Number(n);move(day.value)})
  choice('category','filter',name=>{category=name;products()})
  $('search').oninput=()=>{selection='';page=0;trades()}
  $('side').onchange=()=>{page=0;trades()}
  $('older').onclick=()=>{page--;trades()};$('newer').onclick=()=>{page++;trades()}
  return {render(snapshot){
    const follow=!today||day.value===today
    data=snapshot;today=localDay(Date.now())
    day.min=shift(today,-29);day.max=today
    changeDate(follow?today:day.value)
  }}
}
