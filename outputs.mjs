import fs from 'node:fs'
import path from 'node:path'
import {createHash} from 'node:crypto'
import {work} from './workspace.mjs'

function location(name){
 if(typeof name!=='string'||!/^[\p{L}\p{N}][\p{L}\p{N} _().-]{0,115}\.(txt|md|csv|json|tsv)$/iu.test(name)||
  /^(?:aux|prn|nul|con|clock\$|(?:com|lpt)[1-9])(?:\.| )/i.test(name))throw Error('invalid')
 return path.join(work(),name)
}
function signature(data){
 return createHash('sha256').update(data).digest('hex')
}
export function output({name,hash}){
 const file=location(name)
 const stat=fs.lstatSync(file)
 if(!stat.isFile()||stat.size>160000)throw Error('invalid')
 const text=fs.readFileSync(file,'utf8')
 if(hash!==signature(text))throw Error('conflict')
 return {name,text}
}
export function write(name,text){
 const file=location(name)
 const hash=signature(text)
 try{fs.writeFileSync(file,text,{flag:'wx',mode:0o600})}
 catch(e){
  if(e.code!=='EEXIST')throw e
  output({name,hash})
 }
 return {name,hash}
}
