const key='SCREEPS_MCP_TOKEN'
export const localArguments=directory=>directory?['--mcp-stdio','--data',directory]:['--mcp-stdio']

export function configuration(client,transport,path,url,directory){
  const http=transport==='http'
  const local={command:path,args:localArguments(directory)}
  const args=JSON.stringify(local.args)
  if(client==='codex'){
    const body=http?'url = '+JSON.stringify(url)+'\nbearer_token_env_var = "'+key+'"':
      'command = '+JSON.stringify(path)+'\nargs = '+args
    return '[mcp_servers.screeps]\n'+body
  }
  if(client==='deepseek'){
    const lines=['- id: mcp-screeps',"  name: '@deepseek-ai/dsh-mcp-client'",'  config:','    serverName: screeps']
    if(http)lines.push('    transport: streamable-http','    url: '+url,'    headers:',
      "      Authorization: !!js '\x60Bearer $"+"{process.env."+key+"}\x60'")
    else lines.push('    transport: stdio','    command: '+JSON.stringify(path),'    args: '+args)
    return lines.join('\n')
  }
  return JSON.stringify({mcpServers:{screeps:http?{type:'http',url,headers:{Authorization:'Bearer $'+'{'+key+'}'}}:local}},null,2)
}

export function manualData({items,at}){
  return {at,items:Array.from(items.values(),({id,args,type,cpu,deprecated,blocks})=>({
    id,args,type,cpu:cpu?.description||cpu?.level,deprecated,
    text:blocks.map(node=>node.textContent.trim()).join('\n\n')
  }))}
}
