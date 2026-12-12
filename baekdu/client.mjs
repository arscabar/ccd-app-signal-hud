import {spawn} from 'node:child_process'
import path from 'node:path'
import {transcribe} from './ssh.mjs'
import {configured} from './config.mjs'
import {callHub} from '../chat.mjs'

const running=new Set()
async function start({key,host,dir}){
 const label='signal-hud-asr-'+key.replace(':','-')
 if(running.has(key))return
 const gpu=await callHub('gpu')
 if([...gpu.active,...gpu.waiting].some(x=>x.label===label))return
 const card=gpu.gpus.find(x=>x.key===key)
 if(!card||!gpu.servers.some(s=>s.id===host&&s.reachable&&s.enabled))throw Error('offline')
 if(running.has(key))return
 const cli=path.join(process.env.HUB_DIR,'ccd.js')
 const job=spawn(process.execPath,[cli,'gpu','run','--gpu',key,'--mem','8G','--ram','10G',
  '--est','4m','--label',label,'--remote-dir',dir,'--','.venv/bin/python','-B','serve.py'],
  {stdio:'ignore',windowsHide:true,cwd:path.resolve(import.meta.dirname,'..')})
 job.unref()
 running.add(key)
 job.once('error',()=>running.delete(key))
 job.once('close',()=>running.delete(key))
}
export async function gpuSpeech(pcm,profile='base',config=configured()){
 try{return await transcribe(pcm,0,profile,config)}
 catch(e){
  if(e.message!=='cold')throw e
  await start(config)
  return transcribe(pcm,35,profile,config)
 }
}
