import fs from 'node:fs'
import path from 'node:path'
import local from './local.cjs'
import {spawn} from 'node:child_process'
const config=path.join(local.dir,'providers.json')
export function sources(){
 if(!fs.existsSync(config))return {}
 const data=JSON.parse(fs.readFileSync(config,'utf8').replace(/^\uFEFF/,''))
 return Object.fromEntries(Object.entries(data).filter(([k,c])=>
  (/^ext-[a-z0-9-]{1,25}$/.test(k)||k==='baekdu'&&c.type==='gpu')&&
  ['speech','chat'].includes(c.use)&&['api','cli','gpu'].includes(c.type)&&
  typeof c.name==='string'&&c.name.length<=65))
}
export function options(use){
 return Object.entries(sources()).filter(([,c])=>c.use===use)
 .map(([id,c])=>({id,name:c.name+' · '+({cli:'CLI',api:'API',gpu:'GPU'})[c.type],ready:true,type:c.type}))
}
async function cli(c,input){
 if(!path.isAbsolute(c.exe)||!Array.isArray(c.args))throw Error('config')
 return new Promise((resolve,reject)=>{
  const p=spawn(c.exe,c.args,{stdio:['pipe','pipe','ignore'],windowsHide:true,cwd:local.dir})
  let body='',overflow=false
  p.stdout.setEncoding('utf8')
  p.stdout.on('data',s=>{if(body.length<64000)body+=s;else overflow=true})
  p.on('error',reject)
  p.on('close',code=>code||overflow?reject(Error('cli')):resolve(body.trim()))
  p.stdin.on('error',()=>{})
  p.stdin.end(input)
 })
}
export async function external(c,input){
 if(c.type==='cli')return cli(c,input)
 const url=new URL(c.url)
 if(url.protocol!=='https:'&&!['127.0.0.1','localhost','[::1]'].includes(url.hostname))throw Error('url')
 const headers={}
 if(c.keyEnv){
  if(!process.env[c.keyEnv])throw Error('key')
  headers.authorization='Bearer '+process.env[c.keyEnv]
 }
 let body
 if(c.use==='speech'){
  body=new FormData()
  body.set('file',new Blob([input],{type:'audio/wav'}),'voice.wav')
  body.set('model',c.model)
  body.set('language','ko')
 }else{
  headers['content-type']='application/json'
  body=JSON.stringify({model:c.model,messages:[{role:'user',content:input}]})
 }
 const res=await fetch(url,{method:'POST',headers,body,redirect:'error',signal:AbortSignal.timeout(60000)})
 if(!res.ok)throw Error('api')
 const data=await res.json()
 const out=c.use==='speech'?data.text:data.choices?.[0]?.message?.content
 if(typeof out!=='string')throw Error('api')
 return out.trim()
}
