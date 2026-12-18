// One in-memory mailbox per signed-in session. No messages or drafts in dashboard storage.
export const maxMessage=100*1024
export const playerId=id=>typeof id==='string'&&/^[a-f0-9]{24}$/i.test(id)
export function sendKey(e,mode){
  return e.key==='Enter'&&!e.shiftKey&&!e.altKey&&!e.metaKey&&!e.isComposing&&e.keyCode!==229&&
    (mode==='enter'?!e.ctrlKey:e.ctrlKey)
}
export function normalizeThread(messages){
  if(!Array.isArray(messages))throw 'unavailable'
  const rows=new Map()
  for(const m of messages){
    const at=Date.parse(m?.date)
    if(!m?._id||typeof m.text!=='string'||!Number.isFinite(at)||!['in','out'].includes(m.type))continue
    rows.set(m._id,{id:m._id,text:m.text,at,out:m.type==='out',unread:m.type==='in'&&!!m.unread})
  }
  return [...rows.values()].sort((a,b)=>a.at-b.at)
}
export function conversations({messages,users},self){
  if(!Array.isArray(messages)||!users)throw 'unavailable'
  const peers=new Map()
  for(const {_id,message} of messages){
    const id=message?.respondent||_id,user=users[id]
    if(!playerId(id)||id===self||!user?.username)continue
    const last=normalizeThread([message])[0]
    if(!peers.has(id)||last?.at>peers.get(id).last?.at)
      peers.set(id,{id,name:user.username,badge:user.badge,last})
  }
  return [...peers.values()].sort((a,b)=>(b.last?.at||0)-(a.last?.at||0))
}

export function mailbox(self,read,post){
  const listeners=new Set(),drafts=new Map(),cache=new Map(),loading=new Set(),seen=new Map()
  let polled=0
  const loaded=new Map()
  let state={peers:[],active:null,rows:[],busy:false,searching:false,sending:false,loading:false},
      revision=0
  const update=patch=>{
    state={...state,...patch}
    for(const listener of listeners)listener()
  }
  const peerUpdate=(peer,last)=>{
    const peers=state.peers.filter(p=>p.id!==peer.id)
    update({peers:[{...peer,last},...peers]})
  }
  async function load(peer){
    const id=peer.id
    if(loading.has(id)||state.sending)return
    const before=revision
    loading.add(id)
    if(state.active?.id===id)update({loading:true,threadError:null})
    try{
      const history=normalizeThread((await read('thread',id)).messages)
      if(before!==revision)return
      cache.set(id,history)
      loaded.set(id,Date.now())
      if(state.active?.id===id){
        seen.set(id,history.at(-1)?.id)
        update({rows:history,threadError:null})
      }
    }catch(e){if(state.active?.id===id)update({threadError:String(e)})}
    finally{
      loading.delete(id)
      if(state.active?.id===id)update({loading:false})
    }
  }
  function select(peer){
    if(state.sending)return
    const rows=cache.get(peer.id)||[]
    update({active:peer,rows,threadError:null,sendError:null,searchError:null})
    if(cache.has(peer.id)&&seen.get(peer.id)===peer.last?.id&&Date.now()-loaded.get(peer.id)<30000)return
    return load(peer)
  }
  async function refresh(force=false){
    if(state.busy||state.sending||!force&&Date.now()-polled<20000)return
    const before=revision
    update({busy:true,inboxError:null})
    try{
      const peers=conversations(await (force?read('inbox',true):read('inbox')),self)
      polled=Date.now()
      if(revision!==before)return
      const active=state.active
      const latest=active&&peers.find(p=>p.id===active.id)
      if(active&&!latest)peers.unshift(active)
      update({peers})
      if(!active&&peers.length)await select(peers[0])
      else if(active&&(force||state.threadError||latest?.last&&latest.last.id!==seen.get(active.id)||
        Date.now()-(loaded.get(active.id)||0)>=300000))await load(active)
    }catch(e){update({inboxError:String(e)})}
    finally{update({busy:false})}
  }
  async function find(name){
    if(!name.trim()||state.searching||state.sending)return
    update({searching:true,searchError:null})
    try{
      const query=name.trim().toLowerCase()
      const peer=state.peers.find(p=>p.name.toLowerCase()===query)||await read('findPlayer',name.trim())
      if(!playerId(peer.id)||peer.id===self||peer.name?.toLowerCase()!==query)throw 'notFound'
      if(state.sending)return
      if(!state.peers.some(p=>p.id===peer.id))peerUpdate(peer)
      await select(peer)
      return true
    }catch(e){update({searchError:String(e)})}
    finally{update({searching:false})}
  }
  async function send(id,text){
    const peer=state.active
    if(state.sending||state.searching||(state.loading&&!state.rows.length)||peer?.id!==id||!playerId(id)||id===self||
       !text.trim()||text.length>maxMessage)return false
    revision++
    update({sending:true,sendError:null})
    try{
      const result=await post(id,text)
      if(result?.ok!==1)throw 'unavailable'
      const last={id:'sent-'+revision,text,out:true,at:Date.now()}
      const rows=[...state.rows,last].slice(-100)
      cache.set(id,rows)
      drafts.delete(id)
      update({rows})
      peerUpdate(peer,last)
      update({threadError:null})
      return true
    }catch(e){
      update({sendError:String(e)})
      return false
    }finally{update({sending:false})}
  }
  return {subscribe:fn=>{listeners.add(fn);return ()=>listeners.delete(fn)},snapshot:()=>state,
    drafts,refresh,select,find,send,unread:peer=>peer.last?.unread&&seen.get(peer.id)!==peer.last.id}
}

// Local sample data uses the same format as the API, but never invokes a native command.
export function demoMailbox(){
  const id='000000000000000000000001',other='000000000000000000000002'
  const users={[id]:{username:'Meridian'},[other]:{username:'Borealis'}}
  const msg=(peer,text,offset,type='in')=>({_id:String(offset),respondent:peer,type,text,date:new Date(Date.now()-offset*60000).toISOString()})
  const threads={
    [id]:[msg(id,'Safe passage through **E2S1**? My haulers will stay on the roads.',25),
      msg(id,'Sure! You are on the whitelist.',20,'out'),
      msg(id,'Thank you!\n\n> Next shipment\n\n- 2,000 energy\n- 150 `GH2O`',6)],
    [other]:[msg(other,'The east route is clear. See you on **shard2**!',46)]
  }
  return mailbox('sample',async(kind,arg)=>{
    if(kind==='inbox')return {users,messages:Object.entries(threads).map(([key,list])=>({_id:key,message:list.at(-1)}))}
    if(kind==='thread')return {messages:threads[arg]}
    if(kind==='findPlayer'&&/^[a-z0-9_-]{1,30}$/i.test(arg)){
      const key=String(Object.keys(users).length+1).padStart(24,'0')
      users[key]={username:arg};threads[key]=[]
      return {id:key,name:arg}
    }
    throw 'notFound'
  },async(key,text)=>{
    threads[key].push({...msg(key,text,0,'out'),_id:String(Date.now())})
    return {ok:1}
  })
}
