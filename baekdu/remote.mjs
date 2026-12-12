import {createRequire} from 'node:module'
import path from 'node:path'
import {callHub} from '../chat.mjs'
const req=createRequire(import.meta.url)
export async function remote(config,command,input,install=false){
 const root=process.env.HUB_DIR
 const {sshProcess}=req(path.join(root,'plugins/remote-gpu/ssh-process.js'))
 const {key,host}=config
 const server=await callHub('gpu/remote?'+new URLSearchParams({host,key}))
 if(server.id!==host||!server.canLaunch)throw Error('offline')
 const base='http://127.0.0.1:'+Number(process.env.CCD_PORT||process.env.ACH_HOOK_PORT||7777)
 const fn=sshProcess(server,{dir:root,base})
 return new Promise((resolve,reject)=>{
  const child=fn(command,['pipe','pipe','ignore'])
  const data=[]
  let size=0
  child.stdout.on('data',b=>{
   size+=b.length
   if(size<=64000)data.push(b)
  })
  child.stdin.on('error',()=>{})
  child.stdin.end(input)
  child.on('error',()=>reject(Error('offline')))
  child.on('close',code=>{
   const output=Buffer.concat(data).toString()
   if(install&&code)return reject(Error(output.match(/HUD_ERROR [a-z_]+/g)?.at(-1)||'설치에 실패했습니다. 서버의 Python과 디스크를 확인하세요.'))
   if(code||size>64000)return reject(Error(code===3?'cold':'remote'))
   resolve(output)
  })
 })
}
