import http from 'node:http'
import fs from 'node:fs'
import {randomUUID} from 'node:crypto'
import local from './local.cjs'
import {existing} from './upgrade.mjs'
import bridge from './bridge.cjs'
import themes from './themes.mjs'
import voice from './voice/routes.mjs'
import {release} from './voice/pool.mjs'
import {output} from './outputs.mjs'
import {channel} from './desk.mjs'
import {json,reqType} from './body.mjs'
import {turn,closeTurn} from './voice/turn.mjs'
import {installed,serveAsset} from './voice/assets.mjs'
import app from './app.json' with {type:'json'}
const {port,control}=local
const instance=randomUUID()
const forward=await existing()
const host='127.0.0.1:'+port
const server=http.createServer(async(req,res)=>{
 const send=(code,data={})=>{
  res.writeHead(code,{'content-type':'application/json'})
  res.end(JSON.stringify(data))
 }
 res.setHeader('Cache-Control','no-store')
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Referrer-Policy','no-referrer')
 res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; media-src 'self' data:; frame-ancestors 'self'; base-uri 'none'")
 const {origin}=req.headers
 if(req.headers.host!==host||origin&&origin!=='http://'+host)return send(403)
 const name=req.url.split('?')[0].slice(1)||'home.html'
 try{
  if(name==='health')return send(200,{app:app.id,version:app.version,turn:installed(),shared:!!forward})
  if(name==='silero-worker.mjs')res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self' 'wasm-unsafe-eval'")
  if(serveAsset(name,req,res))return
  if(name==='stop'&&req.method==='POST'&&req.headers['x-control']===instance){
   send(200);closeTurn();await release();server.close();return
  }
  if(['output','theme','sessions','rev','channel','turn','recognize','install','models'].includes(name)){
   if(req.headers['x-signal']!=='1')return send(403)
   if(name==='output')return send(200,output(await json(req,1800)))
   if(name==='turn')return await turn(req,send)
   if(name==='channel')return send(200,await channel(await json(req,48000),res))
   if(['recognize','install','models'].includes(name))return await voice(name,req,send)
   if(forward)return forward(name,req,res,send)
   if(name==='sessions'&&req.method==='GET')return send(200,await bridge.sessions())
   if(name==='theme'||name==='rev'&&req.method==='GET'){
    return await themes(req,send,name)
   }
  }
  if(name==='clients/signal-hud-desktop.exe'||name==='clients/signal-hud-android.apk'){
   if(req.method!=='GET')return send(405)
   const fileName=name.split('/').pop()
   const localFile=new URL(fileName.endsWith('.exe')?'./desktop/target/release/signal-hud-desktop.exe':'./android/app/build/outputs/apk/debug/app-debug.apk',import.meta.url)
   if(fs.existsSync(localFile)){
    res.writeHead(200,{'content-type':'application/octet-stream','content-disposition':'attachment; filename="'+fileName+'"'})
    fs.createReadStream(localFile).pipe(res)
    return
   }
   res.writeHead(302,{location:'https://github.com/arscabar/ccd-app-signal-hud/releases/latest/download/'+fileName})
   res.end()
   return
  }
  if(req.method!=='GET'||!/^[-\w]+\.(html|mjs|css|svg)$/.test(name))return send(404)
  const file=new URL('./web/'+name,import.meta.url)
  if(!fs.existsSync(file))return send(404)
  res.writeHead(200,{'content-type':reqType(name)+'; charset=utf-8'})
  res.end(fs.readFileSync(file))
 }catch(e){
  const code={limit:413,body:400,conflict:409}[e.message]
  send(code||503)
 }
})
server.listen(port,'127.0.0.1',()=>{
 fs.writeFileSync(control,instance,{mode:0o600})
})
