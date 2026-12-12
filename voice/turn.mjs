import {createInterface} from 'node:readline'
import {python} from './models.mjs'
import {readBody} from '../body.mjs'

let worker,timer
function retire(w){
 if(w===worker)worker=null
 w?.proc.stdin.end()
}
export function closeTurn(){clearTimeout(timer);retire(worker)}
function spawnWorker(){
 const proc=python('turn.py',[],['pipe','pipe','ignore'])
 const w={proc}
 proc.stdin.on('error',()=>{})
 function lost(){
  if(worker===w)worker=null
  w.pending?.reject(Error('unavailable'))
 }
 proc.once('error',lost)
 proc.once('close',lost)
 createInterface({input:proc.stdout}).on('line',line=>{
  const p=Number(line)
  if(line&&p>=0&&p<=1)w.pending?.resolve(p)
  else w.pending?.reject(Error('score'))
 })
 return w
}
export async function turn(req,send){
 if(req.method!=='POST'||req.headers['content-type']!=='application/octet-stream')return send(405)
 const pcm=await readBody(req,256000)
 if(pcm.length<6400||pcm.length%2)return send(400)
 if(worker?.pending){pcm.fill(0);return send(429)}
 clearTimeout(timer)
 const w=worker??=spawnWorker()
 let deadline
 try{
  const score=await new Promise((resolve,reject)=>{
   w.pending={resolve,reject}
   deadline=setTimeout(()=>reject(Error('timeout')),4500)
   const head=Buffer.alloc(4)
   head.writeUInt32LE(pcm.length)
   w.proc.stdin.write(head)
   w.proc.stdin.write(pcm)
  })
  send(200,{score})
 }catch{
  retire(w)
  send(503)
 }finally{
  clearTimeout(deadline)
  w.pending=null
  pcm.fill(0)
  if(worker===w){
   timer=setTimeout(()=>retire(w),90000)
   timer.unref()
  }
 }
}
