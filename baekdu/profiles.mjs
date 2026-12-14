import {choices,configured} from './config.mjs'
import {gpuSpeech} from './client.mjs'
import {audible,unusable} from '../web/evidence.mjs'

export function gpuModels(config=configured()){
 const list=choices(config)
 if(!list.length)return []
 const first=list[0]
 return [{id:'auto',name:'자동 · '+first.name+' 우선',ready:true,type:'auto',fallback:first.id},...list]
}
export async function fromGpu(id,pcm,packet=pcm){
 const config=configured()
 const list=choices(config)
 const item=id==='auto'?list[0]:list.find(m=>m.id===id)
 if(!item)throw Error('model')
 const buzz=item.profile==='buzz'
 if(buzz&&!audible(new Int16Array(pcm.buffer,pcm.byteOffset,pcm.length/2)))throw Error('silence')
 const {text}=await gpuSpeech(packet,item.profile,config)
 if(!text.trim()||buzz&&unusable(text))throw Error('silence')
 return {id:item.id,text}
}
