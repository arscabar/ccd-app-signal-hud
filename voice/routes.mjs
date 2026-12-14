import {standby,owner} from './standby.mjs'
import {catalog,install,run} from './engine.mjs'
import {readBody,json} from '../body.mjs'
export default async function voice(name,req,send){
 if(name==='models'&&req.method==='GET')return send(200,catalog())
 if(name==='models'&&req.method==='POST')return send(200,await standby(await json(req,256),catalog))
 if(name==='install'){
  const {id}=await json(req,128)
  return send(typeof id==='string'&&install(id)?202:409,catalog())
 }
 if(name!=='recognize'||req.method!=='POST'||req.headers['content-type']!=='application/octet-stream'){
  return send(405)
 }
 const id=req.headers['x-model']
 if(!catalog().models.some(m=>m.id===id&&m.ready))return send(409,{error:'model'})
 const pcm=await readBody(req,960000)
 if(pcm.length<6400||pcm.length%2)return send(400)
 try{send(200,await run(id,pcm,owner(req.headers['x-hud-session'],id)))}
 catch(e){send(e.message==='busy'?429:503,{error:'recognition'})}
 finally{pcm.fill(0)}
}
