import test from 'node:test'
import assert from 'node:assert/strict'
import {filterSettings,initialView,navigate,pages,shortcut} from '../ui/navigation.js'
import {tokenKind,optionTokens} from '../ui/code-tokens.js'
import {messages} from '../ui/i18n.js'

test('secondary pages return to the selected dashboard, including nested settings',()=>{
  for(const page of pages.slice(0,5)){
    const board=navigate(initialView,page)
    for(const tool of ['docs','chat']){
      const opened=navigate(board,tool)
      assert.equal(opened.tool,tool)
      for(const target of ['settings','appearance']){
        const prefs=navigate(opened,target)
        assert.equal(prefs.settings,target==='settings'?'general':'appearance')
        const previous=navigate(prefs,'back')
        assert.deepEqual(previous,opened)
        assert.deepEqual(navigate(previous,'back'),board)
        assert.deepEqual(navigate(prefs,'overview'),initialView)
      }
    }
  }
})
test('sidebar order, shortcuts and localized search',()=>{
  assert.deepEqual(pages.map((_,i)=>shortcut(String(i+1))),pages)
  assert.equal(shortcut(','),'settings')
  assert.equal(shortcut('0'),undefined)
  const groups=[{key:'appearance',fields:['font','palette']},{key:'account',fields:['signout']}]
  const label=k=>messages[k][1]
  assert.deepEqual(filterSettings(groups,'  字体   外观 ',label),[groups[0]])
  assert.deepEqual(filterSettings(groups,'退出登录',label),[groups[1]])
  assert.equal(filterSettings(groups,'no match',label).length,0)
})
test('manual highlighting retains only recognized syntax tokens',()=>{
  const kind=(...args)=>tokenKind(Object.assign(args,{contains:name=>args.includes(name)}))
  assert.equal(kind('token','literal-property','property'),'property')
  assert.equal(kind('token','keyword'),'keyword')
  assert.equal(kind('token','untrusted','constant'),'constant')
  assert.equal(kind('function'),undefined)
  assert.equal(kind('token','constructor','style','onerror'),undefined)
})
test('examples without upstream markup preserve exact source when tokenized',()=>{
  const source="{\n    fill: 'transparent', // demo\n    strokeWidth: .15, enabled: true, list: [1, 2]\n}\n"
  const tokens=Array.from(optionTokens(source))
  assert.equal(tokens.map(([s])=>s).join(''),source)
  const byValue=Object.fromEntries(tokens)
  for(const [text,category] of [['fill','property'],['// demo','comment'],['.15','number'],["'transparent'",'string']])
    assert.equal(byValue[text],category)
})

test('trade desk is a secondary view, transfer follows Market in the sidebar',()=>{
  assert.deepEqual(pages.slice(0,3),['overview','quotes','terminal'])
  const board=navigate(initialView,'quotes')
  const trading=navigate(board,{asset:'GH2O'})
  assert.equal(trading.tool,'trade')
  assert.equal(trading.asset,'GH2O')
  assert.deepEqual(navigate(trading,'back'),board)
  assert.deepEqual(navigate(navigate(trading,'settings'),'back'),trading)
})
