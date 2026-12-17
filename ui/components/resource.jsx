import {resourceIcon} from '../resources.js'
export function Resource({type}){
  const icon=resourceIcon(type)
  if(!icon)return type
  return <span className="resourceSymbol"><img className="resourceIcon" alt="" src={icon}/>
    <span>{type.replaceAll('_',' ')}</span></span>
}
