import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import {spawn} from 'node:child_process'
import catalog from './catalog.json' with {type:'json'}
import {fileURLToPath} from 'node:url'

const home=path.join(os.homedir(),'.signal-hud','voice')
const has=p=>fs.existsSync(path.join(home,p))
function extra(){
 try{return JSON.parse(fs.readFileSync(path.join(home,'extra.json'),'utf8'))}
 catch{return {}}
}
export function models(){
 const list=[]
 for(const [id,m] of Object.entries({...extra(),...catalog})){
  if(!/^[a-z][a-z0-9-]{0,31}$/.test(id)||id==='meter'||!m||
    !Object.hasOwn(catalog,m.engine)||typeof m.label!=='string')continue
  const builtIn=Object.hasOwn(catalog,id)
  const files=Object.keys(catalog[m.engine].files)
  let ready=has('runtime-2.0.4')&&files.every(name=>has(id+'/'+name))
  if(ready&&builtIn){
   try{ready=fs.readFileSync(path.join(home,id,'.ready'),'utf8')===m.rev}
   catch{ready=false}
  }
  list.push({id,name:m.label.slice(0,48),engine:m.engine,ready,mb:builtIn?m.mb:0})
 }
 return list
}

export function python(script,args,stdio){
 return spawn(process.env.SIGNAL_PYTHON||'python',
  ['-I','-B',fileURLToPath(new URL(script,import.meta.url)),...args],{
   windowsHide:true,stdio,env:{...process.env,CUDA_VISIBLE_DEVICES:'-1',OMP_NUM_THREADS:'2',OPENBLAS_NUM_THREADS:'1'}
  })
}
let installing='',failed=''
export function status(){return {models:models(),installing,failed}}
export function install(id){
 if(installing||!Object.hasOwn(catalog,id)||models().some(x=>x.id===id&&x.ready))return false
 const child=python('install.py',[id],'ignore')
 installing=id
 failed=''
 child.on('error',()=>{})
 child.once('close',code=>{
  installing=''
  if(code!==0)failed=id
 })
 return true
}
