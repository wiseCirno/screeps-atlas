import {resourceIcon} from '../resources.js'
export function Resource({type,compact=false}){
  const icon=resourceIcon(type)
  if(!icon)return type
  const tiny=compact&&(/^[A-Z0-9]+$/.test(type)||['energy','power','ops','battery'].includes(type))
  return <span className="resourceSymbol"><img className="resourceIcon" alt={tiny?type:''} src={icon}/>
    {!tiny&&<span>{type.replaceAll('_',' ')}</span>}</span>
}
