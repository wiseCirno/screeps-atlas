export const unit=6
export function point(name,{width,height}){
  const [,ew,x,ns,y]=name.match(/^([WE])(\d+)([NS])(\d+)$/)
  return [(ew==='W'?-1-x:+x)+width/2,(ns==='N'?-1-y:+y)+height/2]
}
export function world(canvas,{width:w,height:h}){
  const ctx=canvas.getContext('2d')
  canvas.width=w*unit;canvas.height=h*unit
  ctx.fillStyle='#111214';ctx.fillRect(0,0,canvas.width,canvas.height)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const heavy=(x-w/2)%10===0||(y-h/2)%10===0
    ctx.fillStyle=heavy?'#303134':'#222326'
    ctx.fillRect(x*unit,y*unit,unit-1,unit-1)
  }
  ctx.strokeStyle='#737478';ctx.lineWidth=1
  ctx.beginPath();ctx.moveTo(canvas.width/2,0);ctx.lineTo(canvas.width/2,canvas.height)
  ctx.moveTo(0,canvas.height/2);ctx.lineTo(canvas.width,canvas.height/2);ctx.stroke()
  return ctx
}
export function mark(ctx,room,dimensions,color,pad=0){
  const [x,y]=point(room,dimensions)
  ctx.fillStyle=color
  ctx.fillRect(x*unit-pad,y*unit-pad,unit+2*pad,unit+2*pad)
}

export function nearest(event,lookup,{width,height}){
  const rect=event.currentTarget.getBoundingClientRect()
  const x=(event.clientX-rect.left)/rect.width*width-.5,y=(event.clientY-rect.top)/rect.height*height-.5
  let best=2.6,item
  for(let i=Math.round(x)-2;i<=Math.round(x)+2;i++)for(let j=Math.round(y)-2;j<=Math.round(y)+2;j++){
    const r=lookup.get(i+','+j),d=(i-x)**2+(j-y)**2
    if(r&&d<best){best=d;item=r}
  }
  return item
}
