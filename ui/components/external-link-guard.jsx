// Adapted from create-tauri-ui 1.2.2, ExternalLinkGuard (agmmnn, MIT).
// All launches go through the restricted native route, including Ctrl+click.
import {useEffect} from 'react'

export function ExternalLinkGuard({onFailure}) {
  useEffect(()=>{
    function handleClick(event) {
      const target=event.target
      if(!(target instanceof Element))return
      const anchor=target.closest("a[href]")
      if(!(anchor instanceof HTMLAnchorElement)||anchor.hasAttribute("download"))return
      const url=new URL(anchor.href,window.location.href)
      if(url.origin===window.location.origin || !window.__TAURI__)return
      event.preventDefault()
      if(event.button===2)return
      window.__TAURI__.core.invoke('visit',{url:url.href}).catch(()=>onFailure(url.href))
    }
    document.addEventListener('click',handleClick,true)
    document.addEventListener('auxclick',handleClick,true)
    return ()=>{
      document.removeEventListener('click',handleClick,true)
      document.removeEventListener('auxclick',handleClick,true)
    }
  },[onFailure])
  return null
}
