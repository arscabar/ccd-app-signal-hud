import {gate} from './gate.mjs'
import {input} from './access.mjs'
import {segments} from './segments.mjs'
export function capture(opts){
 let release,stream,ctx,node,timeout,flush,check,ended=false,stopping=false
 let phase='locks'
 const audio=segments({...opts,finish})
 const vad=gate(audio,opts)
 let done=false
 function complete(reason,pcm,stats){
  if(done)return
  done=true
  document.removeEventListener('visibilitychange',hidden)
  removeEventListener('pagehide',hidden)
  release?.()
  opts.done(reason,pcm,stats)
 }
 function finish(reason){
  if(done)return
  if(ended){
   if(reason){audio.final(reason);complete(reason)}
   return
  }
  ended=true
  for(const id of [timeout,flush,check])clearTimeout(id)
  vad.close(!reason)
  node?.disconnect()
  node?.port.close()
  stream?.getTracks().forEach(t=>t.stop())
  ctx?.close().catch(()=>{})
  const [why,pcm,pending,stats]=audio.final(reason)
  if(pending){
   opts.draining?.()
   pending.then(()=>complete(why),()=>complete('cancel'))
  }else complete(why,pcm,stats)
 }
 function hidden(){finish('cancel')}
 function stop(){
  if(ended||stopping)return
  stopping=true
  node?.port.postMessage('finish')
  flush=setTimeout(()=>finish(),200)
 }
 async function start(){
  document.addEventListener('visibilitychange',hidden)
  addEventListener('pagehide',hidden)
  await vad.prepare()
  if(ended)return
  phase='input'
  stream=await input()
  if(ended)return stream.getTracks().forEach(t=>t.stop())
  stream.getAudioTracks()[0].onended=()=>finish('device')
  phase='context'
  check=setTimeout(()=>finish('nodata'),7000)
  ctx=new AudioContext()
  if(ctx.sampleRate<16000)throw Error()
  await ctx.resume()
  if(ended)return
  phase='worklet'
  await ctx.audioWorklet.addModule(new URL('./worklet.mjs',import.meta.url))
  if(ended)return
  node=new AudioWorkletNode(ctx,'signal-input')
  node.port.onmessage=({data})=>{
   if(ended)return
   if(check){clearTimeout(check);check=null}
   if(data)vad.frame(data)
   else finish()
  }
  ctx.createMediaStreamSource(stream).connect(node)
  node.connect(ctx.destination)
  if(!opts.meter&&!opts.continuous)timeout=setTimeout(()=>finish(),31000)
  opts.ready(vad.enabled)
 }
 async function acquire(){
  if(!navigator.locks)return start()
  await navigator.locks.request('signal-hud-mic',{ifAvailable:true},async key=>{
   if(ended)return
   if(!key)return finish('inUse')
   const held=new Promise(resolve=>{release=resolve})
   await start()
   await held
  })
 }
 acquire().catch(e=>finish(phase==='input'?(e.name==='Error'?e.message:e.name):phase))
 return {stop,cancel:hidden}
}
