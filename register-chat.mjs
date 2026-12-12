import fs from 'node:fs'
import path from 'node:path'
import local from './local.cjs'
import {available} from './dialog-options.mjs'

const choices=await available()
if(!choices.size)throw Error('No CLI profiles')
const file=path.join(local.dir,'providers.json')
function read(){return fs.existsSync(file)?fs.readFileSync(file,'utf8'):''}
const old=read()
const data=JSON.parse(old.replace(/^\uFEFF/,'')||'{}')
const runner=path.join(import.meta.dirname,'dialogue.mjs')
for(const [key,item] of Object.entries(data)){
 if(!key.startsWith('ext-talk-'))continue
 if(path.basename(item?.args?.[0]||'')!=='dialogue.mjs'||item.type!=='cli'||item.use!=='chat')throw Error('Provider conflict')
 delete data[key]
}
for(const [id,{name,params}] of choices){
 data[id]={type:'cli',use:'chat',name,exe:process.execPath,args:[runner,...params]}
}
const profile=path.join(local.instance,'assistant.json')
const current=fs.existsSync(profile)?JSON.parse(fs.readFileSync(profile,'utf8')).model:''
if(current?.startsWith('ext-talk-')&&!data[current])throw Error('Current model unavailable')
if(old!==read())throw Error('Configuration changed')
const tmp=file+'.'+process.pid
fs.mkdirSync(local.dir,{recursive:true,mode:0o700})
fs.writeFileSync(tmp,JSON.stringify(data,null,2)+'\n',{mode:0o600,flag:'wx'})
fs.renameSync(tmp,file)
console.log('HUD chat options',choices.size)
