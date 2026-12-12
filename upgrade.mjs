// A live upgrade shares the original process' theme and settings.
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import local from './local.cjs'

export async function existing(){
 const port=local.previous
 if(!port)return
 let response
 try{
  response=await fetch('http://127.0.0.1:'+port+'/health',
   {redirect:'error',signal:AbortSignal.timeout(1500)})
 }catch(e){
  if(e.cause?.code==='ECONNREFUSED')return
  throw e
 }
 if(!response.ok||(await response.json()).app!=='signal-hud')throw Error('기존 HUD를 확인하세요.')
 const state=path.join(local.dir,'control')
 const original=fs.readFileSync(state,'utf8')
 return function forward(name,req,res,send){
  if(fs.readFileSync(state,'utf8')!==original)return send(503)
  const headers={'x-signal':'1'}
  for(const key of ['content-type','x-model']){
   if(req.headers[key])headers[key]=req.headers[key]
  }
  const route=http.request({hostname:'127.0.0.1',port,path:'/'+name,headers,
   method:req.method,timeout:75000},up=>{
    res.writeHead(up.statusCode,{'Content-Type':'application/json'})
    up.pipe(res)
   })
  route.on('timeout',()=>route.destroy())
  route.on('error',()=>{if(!res.headersSent&&!res.destroyed)send(503)})
  res.once('close',()=>route.destroy())
  req.pipe(route)
 }
}
