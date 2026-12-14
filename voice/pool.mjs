import {createInterface} from 'node:readline'
import {python} from './models.mjs'
let current,busy=false,timer
export const idle=()=>!busy
export const loaded=()=>current?.id||''
function start(model){
 const proc=python('worker.py',[model.id,model.engine],['pipe','pipe','ignore'])
 const w={id:model.id,proc}
 proc.stdin.on('error',()=>{})
 proc.on('error',()=>{})
 w.end=new Promise(resolve=>proc.once('close',code=>{
  if(current===w)current=null
  w.pending?.reject(Error(code===75?'busy':'engine'))
  resolve()
 }))
 createInterface({input:proc.stdout}).on('line',line=>{
  try{
   const result=JSON.parse(line)
   if(typeof result.text==='string')w.pending?.resolve(result)
  }catch{}
 })
 return w
}
export async function release(){
 clearTimeout(timer)
 if(current){
  current.proc.stdin.end()
  await current.end
 }
}
export async function recognize(model,pcm,idleMs=90000){
 if(busy)throw Error('busy')
 busy=true
 clearTimeout(timer)
 try{
  if(current&&(current.id!==model.id||current.proc.stdin.writableEnded))await release()
  const w=current??=start(model)
  const head=Buffer.alloc(4)
  head.writeUInt32LE(pcm.length)
  return await new Promise((resolve,reject)=>{
   const timeout=setTimeout(()=>{
    w.proc.stdin.end()
    reject(Error('timeout'))
   },45000)
   w.pending={
    resolve:r=>{clearTimeout(timeout);resolve(r)},
    reject:e=>{clearTimeout(timeout);reject(e)}
   }
   w.proc.stdin.write(head)
   if(pcm.length)w.proc.stdin.write(pcm)
  })
 }finally{
  if(current)current.pending=null
  busy=false
  timer=setTimeout(release,idleMs)
  timer.unref()
 }
}
