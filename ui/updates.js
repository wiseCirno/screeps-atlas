export const project='https://github.com/wiseCirno/screeps-powertoys'
export const intervals=[0,1,6,12,24,168]
export function checkInterval(raw){
  const value=Number(raw)
  return raw!=null&&raw!==''&&intervals.includes(value)?value:24
}

export function checkDelay(hours,last,now){
  if(!hours)return null
  if(!last||last>now)return 0
  return Math.max(0,last+hours*3600000-now)
}

// Only a version is cached. Never open a URL obtained from storage or release notes.
export function available(version,current){
  if(typeof version!=='string'||!/^\d{1,9}\.\d{1,9}\.\d{1,9}$/.test(version))return null
  const parts=current.split('.').map(Number)
  for(const [index,n] of version.split('.').map(Number).entries()){
    if(parts[index]===n)continue
    return parts[index]<n?{version,url:project+'/releases/tag/v'+version}:null
  }
  return null
}
