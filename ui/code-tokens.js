// Retain only the token names used by the manual. No HTML or attributes are copied.
const groups={
  keyword:'keyword',operator:'operator',punctuation:'punctuation',function:'function',
  number:'number',boolean:'number',constant:'constant',string:'string',comment:'comment',
  'class-name':'constant',property:'property',regex:'string','interpolation-punctuation':'keyword'
}

export function tokenKind(classes){
  if(classes.contains('token')){
    for(const value of classes)if(Object.hasOwn(groups,value))return groups[value]
  }
}

// A few upstream JavaScript option objects have no token markup.
export function* optionTokens(text){
  const parts=/(\/\/[^\n]*|"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|\b[a-zA-Z_$][\w$]*(?=\s*:)|\b(?:true|false|null)\b|\d*\.?\d+|[{}:,\[\]])/g
  let end=0
  for(const match of text.matchAll(parts)){
    if(match.index>end)yield [text.slice(end,match.index)]
    const value=match[0]
    const kind=value.startsWith('//')?'comment':/^['"]/.test(value)?'string':
      /^(?:true|false|null|[\d.])/.test(value)?'number':/^[\w$]/.test(value)?'property':'punctuation'
    yield [value,kind]
    end=match.index+value.length
  }
  if(end<text.length)yield [text.slice(end)]
}

export function highlight(source,pre){
  // Trim empty lines even when they cross upstream syntax spans.
  const full=source.textContent
  const start=full.match(/^(?:[ \t]*\r?\n)*/)[0].length
  const end=full.trimEnd().length
  let offset=0
  const append=(text,kind)=>{
    const from=offset
    offset+=text.length
    if(offset<=start||from>=end)return
    text=text.slice(Math.max(0,start-from),end-from)
    if(!kind){pre.append(text);return}
    const span=document.createElement('span')
    span.className='syntax-'+kind
    span.textContent=text
    pre.append(span)
  }
  if(!source.querySelector('span.token')){
    for(const [part,kind] of optionTokens(source.textContent))append(part,kind)
    return
  }
  const walker=document.createTreeWalker(source,NodeFilter.SHOW_TEXT)
  for(let text=walker.nextNode();text;text=walker.nextNode()){
    let kind
    for(let el=text.parentElement;el&&el!==source;el=el.parentElement){
      if(el.tagName==='SPAN'&&(kind=tokenKind(el.classList)))break
    }
    append(text.nodeValue,kind)
  }
}
