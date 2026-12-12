import fs from 'node:fs'
import {createHash} from 'node:crypto'
import path from 'node:path'
import {sources} from './providers.mjs'

// Preserve the same model's context across changes of effort or speed only.
export function pairId(a,b){
 return createHash('sha256').update(JSON.stringify([a.model,a.text,b.model,b.text])).digest('hex')
}
const lines=list=>list.slice(-12).map(m=>m.role+': '+m.text).join('\n').slice(-5000)
function shared(room,profiles,excluded){
 const source=profiles[room.model]?.args
 const messages=room.messages||[]
 return lines(messages.filter((m,i)=>{
  const j=m.role==='user'?i:i-1
  const a=messages[j],b=messages[j+1]
  if(excluded.length&&a?.role==='user'&&b?.role==='assistant'&&excluded.includes(pairId(a,b)))return false
  const args=profiles[m.model]?.args
  return m.model===room.model||!!(source&&args&&args[0]===source[0]&&args[1]===source[1]&&args[2]===source[2])
 }))
}
function exclusions(dir){
 const file=path.join(dir,'excluded-pairs.json')
 return fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):[]
}
export function context(profile,profiles,dir,text){
 const room={model:profile.model,messages:profile.messages.slice(0,-1)}
 const active=(profile.pending||[]).filter(j=>j.model===profile.model)
  .map(({id,title,task})=>({id,title,task:task.slice(0,400)})).slice(-8)
 const last=profile.lastSession?.model===profile.model?profile.lastSession:undefined
 return ['이전 대화 (참고용)',shared(room,profiles,exclusions(dir)),
  '내가 맡긴 작업 (참고용)',JSON.stringify({active,last}),'현재 요청',text].join('\n')
}
export function history(prompt,room,profiles,params,excluded=[]){
 const current=profiles[room.model]
 if(!current||!params.every((p,i)=>p===current.args?.[i+1]))return prompt
 const old=room.messages.filter(m=>m.model===room.model).slice(-10)
  .map(m=>m.role+': '+m.text).join('\n').slice(-2500)
 return prompt.replace('\n이전 대화\n'+old+'\n현재 질문\n',()=>
  '\n이전 대화\n'+shared(room,profiles,excluded)+'\n현재 질문\n')
}
export function conversation(prompt,params){
 const file=path.join(process.cwd(),'assistant.json')
 if(fs.existsSync(file)){
  const room=JSON.parse(fs.readFileSync(file,'utf8'))
  prompt=history(prompt,room,sources(),params,exclusions(process.cwd()))
 }
 const i=prompt.indexOf('\n이전 대화\n')
 return i>=0&&prompt.startsWith('당신은 Signal HUD 전용 대화 비서입니다.')?prompt.slice(i+1):prompt
}
