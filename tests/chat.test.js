import test from 'node:test'
import assert from 'node:assert/strict'
import {mailbox,demoMailbox,conversations,normalizeThread,sendKey,maxMessage} from '../ui/chat.js'

const self='000000000000000000000001'
const ada={id:'000000000000000000000002',name:'Ada'}
const lin={id:'000000000000000000000003',name:'Lin'}
const message=(id,text,type='in')=>({_id:id,text,type,unread:true,date:new Date(Number(id)*1000).toISOString()})
const thread={messages:[message('1','Hi')]}
const inbox={users:{[ada.id]:{username:ada.name}},messages:[{_id:ada.id,message:{...message('1','Hi'),respondent:ada.id}}]}
const deferred=()=>{
  let resolve
  return {promise:new Promise(r=>resolve=r),resolve}
}

test('chat shortcuts respect modifiers, composition and line breaks',()=>{
  const event={key:'Enter'}
  assert.ok(sendKey(event,'enter'))
  assert.ok(sendKey({...event,ctrlKey:true},'ctrl'))
  assert.ok(!sendKey(event,'ctrl'))
  assert.ok(!sendKey({...event,ctrlKey:true},'enter'))
  for(const field of ['altKey','shiftKey','metaKey','isComposing','keyCode']){
    const data={...event,[field]:field==='keyCode'?229:true}
    assert.ok(!sendKey(data,'enter'))
    assert.ok(!sendKey({...data,ctrlKey:true},'ctrl'))
  }
})
test('inbox identifies recipients, orders messages and handles unread messages locally',async()=>{
  assert.equal(conversations(inbox,ada.id).length,0)
  assert.equal(conversations(inbox,self)[0].name,'Ada')
  const data=normalizeThread([message('2','**bold**','out'),message('1','Hi'),message('1','Hi')])
  assert.deepEqual(data.map(r=>[r.text,r.unread]),[['Hi',true],['**bold**',false]])
  const calls=[]
  const box=mailbox(self,async(kind,arg)=>{calls.push([kind,arg]);return kind==='inbox'?inbox:thread})
  await box.refresh()
  assert.deepEqual(calls,[['inbox',undefined],['thread',ada.id]])
  assert.equal(box.unread(box.snapshot().peers[0]),false)
  assert.equal(box.snapshot().rows[0].text,'Hi')
})
test('slow history and stale buttons cannot redirect a reply after changing players',async()=>{
  const late=deferred(),sent=[]
  const box=mailbox(self,(_,id)=>id===ada.id?late.promise:thread,async(...args)=>{sent.push(args);return {ok:1}})
  const loading=box.select(ada)
  await box.select(lin)
  late.resolve({messages:[message('9','not for Lin')]})
  await loading
  assert.equal(box.snapshot().active.id,lin.id)
  assert.equal(box.snapshot().rows[0].text,'Hi')
  assert.equal(await box.send(ada.id,'wrong'),false)
  assert.equal(await box.send(lin.id,'**correct**'),true)
  assert.deepEqual(sent,[[lin.id,'**correct**']])
})
test('send once even when the hotkey repeats, retain draft after uncertain delivery',async()=>{
  const gate=deferred()
  let count=0
  const box=mailbox(self,async()=>thread,async()=>{count++;await gate.promise;throw 'network'})
  await box.select(ada)
  box.drafts.set(ada.id,'message')
  const work=box.send(ada.id,'message')
  assert.equal(await box.send(ada.id,'message'),false)
  await box.select(lin)
  assert.equal(box.snapshot().active.id,ada.id)
  gate.resolve()
  assert.equal(await work,false)
  assert.equal(box.snapshot().sendError,'network')
  assert.equal(box.drafts.get(ada.id),'message')
  assert.equal(box.snapshot().sending,false)
  assert.equal(count,1)
})
test('server responses cannot replace a newer outgoing message or bypass recipient checks',async()=>{
  const gate=deferred()
  let calls=0
  const box=mailbox(self,async(kind)=>kind==='findPlayer'?lin:++calls===1?thread:gate.promise,async()=>({ok:1}))
  await box.find('Ada')
  assert.equal(box.snapshot().searchError,'notFound')
  await box.select(ada)
  const refresh=box.select(ada)
  assert.equal(await box.send(ada.id,'   '),false)
  assert.equal(await box.send(ada.id,'a'.repeat(maxMessage+1)),false)
  assert.equal(await box.send(ada.id,'this stays'),true)
  gate.resolve(thread)
  await refresh
  assert.equal(box.snapshot().rows.at(-1).text,'this stays')
})
test('offline demo sends and replies stay in its own session',async()=>{
  const box=demoMailbox()
  await box.refresh()
  assert.ok(await box.find('Example'))
  const peer=box.snapshot().active
  await box.send(peer.id,'test message')
  await box.refresh()
  assert.equal(box.snapshot().rows.length,1)
  assert.equal(box.snapshot().rows[0].text,'test message')
  const other=demoMailbox()
  await other.refresh()
  assert.ok(!other.snapshot().peers.some(p=>p.name==='Example'))
})

test('reopening and polling unchanged mail avoids thread reads, explicit refresh bypasses both caches',async t=>{
  let now=Date.now()
  t.mock.method(Date,'now',()=>now)
  const calls=[]
  const data=structuredClone(inbox)
  const box=mailbox(self,async(kind,arg)=>{calls.push([kind,arg]);return kind==='inbox'?data:thread})
  await box.refresh()
  await box.refresh()
  assert.equal(calls.length,2)
  now+=30000
  await box.refresh()
  assert.deepEqual(calls.slice(2),[['inbox',undefined]])
  data.messages[0].message._id='2'
  now+=30000
  await box.refresh()
  assert.deepEqual(calls.slice(3),[['inbox',undefined],['thread',ada.id]])
  await box.refresh(true)
  assert.deepEqual(calls.slice(5),[['inbox',true],['thread',ada.id]])
})
