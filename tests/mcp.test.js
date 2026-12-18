import test from 'node:test'
import assert from 'node:assert/strict'
import {configuration,manualData} from '../ui/mcp-config.js'
import {highlight} from '../ui/code-tokens.js'

test('client snippets preserve Windows paths and only reference the local service key for HTTP',()=>{
  const exe="D:\\User's files\\工具\\Screeps PowerToys.exe",url='http://127.0.0.1:31742/mcp'
  for(const client of ['codex','deepseek','generic']){
    const stdio=configuration(client,'stdio',exe,url)
    assert.ok(stdio.includes(JSON.stringify(exe)))
    assert.match(stdio,/--mcp-stdio/)
    assert.ok(!stdio.includes(url))
    const http=configuration(client,'http',exe,url)
    assert.ok(http.includes(url)&&http.includes('SCREEPS_MCP_TOKEN'))
    assert.ok(!http.includes(exe))
  }
  assert.deepEqual(JSON.parse(configuration('generic','stdio',exe,url)).mcpServers.screeps,{command:exe,args:['--mcp-stdio']})
  assert.deepEqual(JSON.parse(configuration('generic','stdio',exe,url,exe)).mcpServers.screeps.args,['--mcp-stdio','--data',exe])
  assert.match(configuration('deepseek','http',exe,url),/Bearer \$\{process.env.SCREEPS_MCP_TOKEN\}/)
})
test('reference snapshots contain plain text and documented fields only',()=>{
  const item={id:'Test',cpu:{level:'high'},blocks:[{textContent:' example ',innerHTML:'unsafe'}],private:1}
  const data=manualData({at:10,items:new Map([['Test',item]])})
  assert.equal(data.items[0].text,'example')
  assert.equal(data.items[0].cpu,'high')
  assert.ok(!JSON.stringify(data).includes('unsafe'))
  assert.equal(data.items[0].private,undefined)
})
test('examples preserve indentation, internal newlines and long source lines',()=>{
  const text='  first\n\n'+'second '.repeat(65)+'last'
  let output=''
  highlight({textContent:' \r\n\n'+text+'\n ',querySelector:()=>null},{append:s=>{output+=s}})
  assert.equal(output,text)
})
