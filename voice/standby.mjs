import {loaded,recognize,release,idle} from './pool.mjs'
import {gpuModels} from '../baekdu/profiles.mjs'
import {gpuSpeech} from '../baekdu/client.mjs'
import {transcribe} from '../baekdu/ssh.mjs'

const clients=new Map()
const ttl=80000
const marker=(op,key)=>Buffer.from('HUD1:'+op+key)
export function owner(key,id){
 const c=clients.get(key)
 return c?.warm&&c.model.id===id&&!c.stopped?key:undefined
}
export function tagged(pcm,key){
 return key&&pcm.length<959960?Buffer.concat([marker('A',key),pcm]):pcm
}

async function end(key,c){
 c.stopped=true
 clearTimeout(c.timer)
 c.timer=setTimeout(()=>clients.delete(key),ttl)
 c.timer.unref()
 await c.pending?.catch(()=>{})
 if(c.profile){
  await transcribe(marker('D',key),0,c.profile).catch(()=>{})
 }else if(c.model?.engine&&loaded()===c.model.id&&idle()&&
   ![...clients.values()].some(x=>!x.stopped&&x.model?.id===c.model.id)){
  await release()
 }
}
export async function standby({session:key,id,release:stop},catalog){
 if(typeof key!=='string'||!(/^[a-f0-9]{32}$/).test(key))throw Error('body')
 let c=clients.get(key)
 if(c?.stopped)return {stopped:true}
 if(!c&&clients.size>=128)throw Error('busy')
 if(stop===true){
  if(!c)clients.set(key,c={})
  await end(key,c)
  return {stopped:true}
 }
 if(id===''){
  const ready=catalog().models.filter(m=>m.ready)
  id=ready.find(m=>m.id==='auto')?.id||['sense','whisper','zipformer'].map(engine=>ready.find(m=>m.engine===engine)?.id).find(Boolean)||ready.find(m=>m.engine)?.id
 }
 if(!c){
  const model=catalog().models.find(m=>m.id===id&&m.ready)
  if(!model)throw Error('body')
  const profile=gpuModels().find(m=>m.id===(model.fallback||id))?.profile
  if(!profile&&!model.engine)return {warm:false,state:'외부 인식기 · 요청 시 연결'}
  clients.set(key,c={model,profile})
 }
 if(c.model.id!==id)throw Error('body')
 clearTimeout(c.timer)
 c.timer=setTimeout(async()=>{
  await end(key,c)
  // A phone may reconnect with the same session after a network outage.
  clearTimeout(c.timer)
  if(clients.get(key)===c)clients.delete(key)
 },ttl)
 c.timer.unref()
 if(!c.pending){
  const task=c.profile?gpuSpeech(marker('W',key),c.profile):
   recognize(c.model,Buffer.alloc(loaded()===id?0:16000),ttl+10000)
  c.pending=task.finally(()=>{c.pending=null})
 }
 await c.pending
 c.warm=true
 return {warm:!c.stopped,state:c.profile?'GPU 서버 준비 완료':'허브 CPU 준비 완료'}
}
