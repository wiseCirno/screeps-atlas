import test from 'node:test'
import assert from 'node:assert/strict'
import {available,checkInterval,checkDelay} from '../ui/updates.js'

test('default daily checks, manual opt-out and clock changes',()=>{
  for(const input of [null,undefined,'',-1,0.5,'42',NaN])assert.equal(checkInterval(input),24)
  assert.equal(checkInterval('0'),0)
  assert.equal(checkDelay(0,null,123),null)
  assert.equal(checkDelay(1,10,1010),3599000)
  assert.equal(checkDelay(1,10,3600010),0)
  assert.equal(checkDelay(24,1000,900),0)
  assert.equal(checkDelay(168,0,900),0)
})

test('only strictly newer numeric releases on this project can produce a download pill',()=>{
  for(const raw of [null,'0.6.1','0.6.0','0.6.2-beta','0.6.2/../','https://example.com','0.6.2?x','1.0.0.1'])
    assert.equal(available(raw,'0.6.1'),null)
  assert.deepEqual(available('0.10.0','0.9.9'),{
    version:'0.10.0',url:'https://github.com/wiseCirno/screeps-powertoys/releases/tag/v0.10.0'
  })
})
