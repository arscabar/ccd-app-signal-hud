import {tagged} from './standby.mjs'
import {models,install,status} from './models.mjs'
import {loaded,recognize,release} from './pool.mjs'
import {gpuModels,fromGpu} from '../baekdu/profiles.mjs'
import {sources,options,external} from '../providers.mjs'
function wav(pcm){
 const h=Buffer.alloc(44)
 h.write('RIFF');h.writeUInt32LE(36+pcm.length,4)
 h.write('WAVEfmt ',8);h.writeUInt32LE(16,16)
 h.writeUInt16LE(1,20);h.writeUInt16LE(1,22)
 h.writeUInt32LE(16000,24);h.writeUInt32LE(32000,28)
 h.writeUInt16LE(2,32);h.writeUInt16LE(16,34)
 h.write('data',36);h.writeUInt32LE(pcm.length,40)
 return Buffer.concat([h,pcm])
}
export function catalog(){
 const remotes=gpuModels()
 const list=[...remotes,...options('speech').filter(m=>m.id!=='baekdu'&&!m.id.startsWith('ext-baekdu-'))]
 const cpu=models()
 return {...status(),loaded:loaded(),models:[...list,...cpu]}
}
export {install}
let busy=false
export async function run(id,pcm,session){
 if(busy)throw Error('busy')
 busy=true
 try{
  const cpu=models().filter(m=>m.ready)
  const src=sources()[id]
  if(gpuModels().some(x=>x.id===id)){
   await release()
   try{return await fromGpu(id,pcm,session?tagged(pcm,session):pcm)}catch(e){
    if(id!=='auto')throw e
    id=cpu.find(x=>x.id==='zipformer')?.id||cpu[0]?.id
   }
  }else if(src?.use==='speech'){
   await release()
   return {id,text:await external(src,wav(pcm))}
  }
  const m=cpu.find(x=>x.id===id)
  if(!m)throw Error('model')
  const {text}=await recognize(m,pcm)
  return {id,text}
 }finally{busy=false}
}
