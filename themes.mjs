import {randomUUID} from 'node:crypto'
import local from './local.cjs'
import {totalLimit} from './web/layer-data.mjs'
import {initial,validate} from './web/theme.mjs'
let cached
const get=()=>{
 if(cached)return cached
 const raw=local.read()
 if(!raw)return {version:1,rev:'default',states:initial()}
 const data=JSON.parse(raw)
 cached={version:1,rev:data.rev,states:validate(data)}
 return cached
}
export default async function themes(req,send,name){
 if(req.method==='GET'){
  const current=get()
  return send(200,name==='rev'?{rev:current.rev}:current)
 }
 if(req.method!=='PUT'||req.headers['content-type']!=='application/json')return send(405)
 const chunks=[]
 let size=0
 for await(const chunk of req){
  size+=chunk.length
  if(size>totalLimit)return send(413)
  chunks.push(chunk)
 }
 let next,states
 try{next=JSON.parse(Buffer.concat(chunks));states=validate(next)}
 catch{return send(400)}
 if(next.rev!==get().rev)return send(409)
 const rev=randomUUID()
 local.save({rev,version:1,states})
 cached={version:1,rev,states}
 send(200,{rev})
}
