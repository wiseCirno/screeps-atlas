import {readFileSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'

const read=file=>readFileSync(file,'utf8')
const {name,version}=JSON.parse(read('package.json'))
const update=process.argv[2]==='--sync'
assert.match(version,/^\d+\.\d+\.\d+$/)
if(!update){
  const lock=JSON.parse(read('package-lock.json'))
  assert.equal(lock.version,version,'Stale package-lock.json')
  assert.equal(lock.packages[''].version,version,'Stale root package')
  if(process.env.GITHUB_REF_TYPE==='tag')
    assert.equal(process.env.GITHUB_REF_NAME,'v'+version,'Tag does not match package.json')
}

// npm version edits the npm manifest and lock. Only touch the PowerToys package in Cargo.lock.
const fields=[
  ['src-tauri/tauri.conf.json',/("version":\s*")[^"]+"/],
  ['src-tauri/Cargo.toml',/(^version = ")[^"]+"/m],
  ['src-tauri/Cargo.lock',/(^name = "screeps-powertoys"\r?\nversion = ")[^"]+"/m]
]
for(const [file,pattern] of fields){
  const before=read(file)
  assert.match(before,pattern)
  const after=before.replace(pattern,(_,prefix)=>prefix+version+'"')
  if(update)writeFileSync(file,after)
  else assert.ok(before===after,'Mismatched version in '+file)
}
if(update)execFileSync('git',['add','--',...fields.map(([file])=>file)])
console.log(name,'v'+version)
