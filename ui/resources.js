// Standalone vector symbols. No remote images, scripts, or HTML from resource names.
const colors={H:'#a6a7ac',O:'#a6a7ac',U:'#4bbff4',L:'#13d990',Z:'#f3ce7a',K:'#a373f2',X:'#eb7171',G:'#eff1f6'}
const bars={oxidant:'O',reductant:'H',zynthium_bar:'Z',lemergium_bar:'L',utrium_bar:'U',keanium_bar:'K',purifier:'X',ghodium_melt:'G'}
const chains=[
 ['metal','alloy','tube','fixtures','frame','hydraulics','machine'],
 ['biomass','cell','phlegm','tissue','muscle','organoid','organism'],
 ['silicon','wire','switch','transistor','microchip','circuit','device'],
 ['mist','condensate','concentrate','extract','spirit','emanation','essence']
]
const chainColors=['#cd946b','#96c83e','#45aade','#dd8cef']
const icons=new Map()
const disk=(x,y,r,color)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`
const rect=(x,y,w,h,color,r=1)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${color}"/>`
const path=(d,color)=>`<path d="${d}" fill="${color}"/>`
const label=(text,c,n=13,y=20)=>`<text x="16" y="${y}" font-family="Arial,sans-serif" font-weight="bold" font-size="${n}" fill="${c}" text-anchor="middle">${text}</text>`
const repeat=(n,f)=>Array.from({length:n},(_,i)=>`<g transform="rotate(${360*i/n} 16 16)">${f(i)}</g>`).join('')
function symbol(type){
  const dark='#1c2027'
  if(type==='energy'||type==='power'){
    const c=type==='energy'?'#ffe67d':'#f34949'
    return disk(16,16,14,c+'33')+disk(16,16,11,c)+repeat(5,i=>disk(16,2,i%2 ? .8 : .55,c))
  }
  if(type==='ops')return disk(16,16,3,'#ffe67d')+repeat(6,i=>disk(16,7,3,i===2?'#ffe67d':'#dd4545'))
  if(type==='battery')return rect(11,2,10,3,'#f7cf85')+rect(8,6,16,23,'#f7cf85',2)+rect(8,9,16,2,dark)+path('M16 13H21L17 18H20L12 26L15 20H12Z',dark)
  if(type==='composite')return rect(12,12,8,8,'white')+repeat(8,i=>rect(13,2,6,6,i%2?'#757882':'#cdd0d5'))
  if(type==='crystal')return path('M3 21L8 7L19 2L29 18L25 29L10 28Z','#888a91')+path('M19 2L29 18L25 29L6 21Z','#fff')
  if(type==='liquid')return path('M5 19Q1 8 14 4Q30 0 28 18Q25 27 23 21L20 27Q17 31 16 23Q12 27 10 21Z','#f9faff')+disk(5,24,2,'#f9faff')
  if(Object.hasOwn(bars,type)){
    const k=bars[type],c=colors[k]
    return rect(2,7,28,18,c,2)+rect(8,4,16,24,c,2)+[3,23].map(x=>[3,26].map(y=>rect(x,y,6,3,c+'aa')).join('')).join('')+label(k,dark)
  }
  if(Object.hasOwn(colors,type)){
    const c=colors[type]
    return `<path d="M3 16L12 3L22 2L30 16L23 28L10 30L4 24Z" fill="${c}55" stroke="${c}" stroke-width="1.6"/>`+label(type,c)
  }
  if(/^[HLUOKZXG][HLUOKZXG2]{1,4}$/.test(type)){
    const c=colors[type.replace(/^X/,'')[0]]||colors.H
    return rect(0,5,32,22,c,4)+label(type,dark,Math.min(12,43/type.length),19)
  }
  const j=chains.findIndex(group=>group.includes(type))
  if(j<0)return ''
  const c=chainColors[j],level=chains[j].indexOf(type)
  const frame=[
    repeat(8,()=>rect(13,1,6,6,c))+disk(16,16,12,c)+disk(16,16,9,dark),
    `<path d="M5 9Q7 3 14 5Q21 -1 26 9Q33 20 24 23Q20 32 11 26Q1 25 5 9Z" stroke="${c}" stroke-width="2" fill="${dark}"/>`+disk(4,28,1.5,c),
    repeat(4,()=>[10,15,20].map(x=>rect(x,2,2,5,c)).join(''))+rect(5,5,22,22,c,3)+rect(7,7,18,18,dark),
    `<g fill="none" stroke="${c}" stroke-width="1.5" stroke-linejoin="round"><path d="M3 24L16 2L29 24Z M3 8H29L16 30Z"/></g>`
  ][j]
  if(!level)return frame
  return frame+disk(16,16,8.7,c)+label(String(level),dark,12)
}
export function resourceIcon(type){
  if(icons.has(type))return icons.get(type)
  if(typeof type!=='string'||!/^\w{1,48}$/.test(type))return ''
  const body=symbol(type)
  const uri=body?'data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">${body}</svg>`):''
  if(uri)icons.set(type,uri)
  return uri
}
// Keep Screeps element and boost symbols intact. Only format the display text.
export function resourceName(type){
  return String(type??'').replace(/([a-z])([A-Z])/g,'$1 $2')
    .replace(/[_/\s]+/g,' ').trim().replace(/\b[a-z]/g,c=>c.toUpperCase())
}
export function prefixResource(el,type){
  el.textContent=resourceName(type)
  const url=resourceIcon(type)
  if(!url)return el
  const img=document.createElement('img')
  img.className='resourceIcon';img.src=url;img.alt=''
  el.prepend(img)
  return el
}
