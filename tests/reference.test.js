import test from 'node:test'
import assert from 'node:assert/strict'
import {messages} from '../ui/i18n.js'

test('official CPU classes distinguish action charges and leave missing costs unmarked',async t=>{
  globalThis.window={}
  t.after(()=>{delete globalThis.window})
  const {cpuCost}=await import('../ui/reference.js')
  const cost=(code,title)=>cpuCost({classList:{contains:key=>key==='api-property__cpu--'+code},title})
  for(const [code,level] of Object.entries({0:'minimal',1:'low',2:'medium',3:'high',A:'action'})){
    assert.deepEqual(cost(code,' Official description '),{level,description:'Official description'})
    assert.ok(messages['cpu'+level[0].toUpperCase()+level.slice(1)])
  }
  assert.equal(cpuCost(null),undefined)
  assert.equal(cost('undefined','undefined'),undefined)
  assert.deepEqual(cost('unknown','New cost category'),{description:'New cost category'})
})
