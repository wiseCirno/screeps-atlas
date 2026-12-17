export const palettes={
  Codex:{
    dark:{accent:'#CA7554',bg:'#1E1D1B',fg:'#E8E4DC',font:'DM Sans'},
    light:{accent:'#CA7554',bg:'#F8F6F1',fg:'#38342E',font:'Sarasa UI SC'}
  },
  Atlas:{
    dark:{accent:'#5DE6BF',bg:'#0C1013',fg:'#ECF2F4',font:'DM Sans'},
    light:{accent:'#12866B',bg:'#F4F9F8',fg:'#192E29',font:'Segoe UI'}
  },
  Indigo:{
    dark:{accent:'#AB9BFE',bg:'#191A24',fg:'#EDEDF8',font:'Segoe UI'},
    light:{accent:'#6964C8',bg:'#F5F5FD',fg:'#302D49',font:'Segoe UI'}
  }
}
export const modes=['system','light','dark']
export const defaults={mode:'system',palette:'Codex',scale:100,motion:true,custom:{}}
export function validColor(value){return /^#[0-9a-f]{6}$/i.test(value)}
export function colors(theme,systemDark){
  const mode=theme.mode==='system'?(systemDark?'dark':'light'):theme.mode
  const base=palettes[theme.palette][mode],custom=theme.custom?.[mode]||{}
  const result={mode,...base}
  for(const key of ['bg','fg','accent'])if(validColor(custom[key]))result[key]=custom[key].toUpperCase()
  if(custom.font?.trim())result.font=custom.font.trim()
  return result
}
function ink(hex){
  const [r,g,b]=hex.slice(1).match(/../g).map(s=>parseInt(s,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4)
  return .2126*r+.7152*g+.0722*b>.179?'#171512':'#FFFFFF'
}
export function paint(theme,values){
  const root=document.documentElement
  root.style.colorScheme=values.mode
  root.dataset.theme=values.mode
  root.dataset.motion=theme.motion?'on':'off'
  root.classList.toggle('dark',values.mode==='dark')
  root.style.zoom=theme.scale/100
  for(const key of ['bg','fg','accent'])root.style.setProperty('--'+key,values[key])
  root.style.setProperty('--on-accent',ink(values.accent))
  const face=values.font==='DM Sans'?'DM Sans Variable':values.font
  root.style.setProperty('--typeface','"'+CSS.escape(face)+'", "DM Sans Variable","Sarasa UI SC","Microsoft YaHei UI","Segoe UI",sans-serif')
}
