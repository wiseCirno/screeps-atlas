import {resourceIcon,resourceName} from '../resources.js'
export function Resource({type}){
  const icon=resourceIcon(type)
  if(!icon)return resourceName(type)
  return <span className="resourceSymbol"><img className="resourceIcon" alt="" src={icon}/>
    <span>{resourceName(type)}</span></span>
}
