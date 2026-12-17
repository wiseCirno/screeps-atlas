import {useCallback,useEffect,useRef,useState} from 'react'
import {request,save,stored} from './app.js'
import {available,checkDelay,checkInterval} from './updates.js'

export function useUpdates(enabled){
  const [hours,setHours]=useState(()=>checkInterval(stored('updateHours')))
  const [release,setRelease]=useState(()=>available(stored('release'),__VERSION__))
  const [status,setStatus]=useState(()=>release?{release}:null)
  const running=useRef(false)
  const check=useCallback(async()=>{
    if(running.current)return
    running.current=true
    setStatus({pending:true})
    try{
      const {version}=await request('check_update')
      const next=available(version,__VERSION__)
      save('release',version)
      setRelease(next)
      setStatus({release:next})
    }catch(error){setStatus({error:String(error)})}
    finally{
      running.current=false
      save('lastUpdateCheck',String(Date.now()))
    }
  },[])
  useEffect(()=>{
    if(!enabled||!hours)return
    let timer,disposed=false
    function schedule(){
      clearTimeout(timer)
      if(disposed||running.current)return
      const delay=checkDelay(hours,Number(stored('lastUpdateCheck')),Date.now())
      if(delay===0)check()
      else timer=setTimeout(schedule,delay)
    }
    schedule()
    window.addEventListener('focus',schedule)
    return ()=>{disposed=true;clearTimeout(timer);window.removeEventListener('focus',schedule)}
  },[enabled,hours,check,status])
  function change(value){
    save('updateHours',value)
    setHours(checkInterval(value))
  }
  return {hours,change,check,status,release}
}
