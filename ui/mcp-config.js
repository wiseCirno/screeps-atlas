export const localArguments=directory=>directory?['--mcp-stdio','--data',directory]:['--mcp-stdio']

export function configuration(client,path,directory){
  const local={command:path,args:localArguments(directory)}
  const args=JSON.stringify(local.args)
  if(client==='codex')return '[mcp_servers.screeps]\ncommand = '+JSON.stringify(path)+'\nargs = '+args+'\ntool_timeout_sec = 165'
  if(client==='deepseek')return [
    '- id: mcp-screeps',"  name: '@deepseek-ai/dsh-mcp-client'",'  config:','    serverName: screeps',
    '    transport: stdio','    command: '+JSON.stringify(path),'    args: '+args
  ].join('\n')
  return JSON.stringify({mcpServers:{screeps:local}},null,2)
}

export function manualData({items,at}){
  return {at,items:Array.from(items.values(),({id,args,type,cpu,deprecated,blocks})=>({
    id,args,type,cpuLevel:cpu?.level,cpu:cpu?.description||cpu?.level,deprecated,
    text:blocks.map(node=>node.textContent.trim()).join('\n\n')
  }))}
}
