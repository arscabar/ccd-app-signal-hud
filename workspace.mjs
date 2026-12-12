import fs from 'node:fs'
import path from 'node:path'
import {jobs} from './jobs.mjs'
import {callHub,channel} from './chat.mjs'
import local from './local.cjs'

export function work(){
 const cwd=path.join(local.instance,'work')
 fs.mkdirSync(cwd,{recursive:true,mode:0o700})
 return cwd
}
export async function target(id){
 const job=(await jobs()).find(x=>x.id===id)
 if(!job)throw Error('target')
 return job
}
export async function root(id){
 if(id==='HUD')return work()
 const item=id.startsWith('chat-')?(await callHub('structured-chat')).chats.find(x=>x.id===id):
  id.startsWith('t:')?await target(id):
  (await callHub('projects')).projects.find(x=>x.id===id)
 if(!item?.cwd)throw Error('target')
 return item.cwd
}
export async function screen(id){
 if(id.startsWith('t:')){
  const data=await callHub('term/read?id='+id.slice(2)+'&lines=190')
  if(!data.ok)throw Error('target')
  return data.lines.filter(l=>l.trim()).slice(-60).join('\n').slice(-6500)
 }
 const chat=await channel({op:'read',id})
 return {messages:chat.messages.slice(-8).map(({role,text})=>({role,text:text.slice(-1200)})),
  question:chat.prompt&&!chat.prompt.secret?
   {title:chat.prompt.title,choices:chat.prompt.buttons.map(b=>b.label)}:undefined}
}
export async function lookup([op,id,name]){
 if(op==='ls'){
  const list=await jobs()
  return {count:list.length,sessions:list.map(({id,agent,title,folder,status})=>({id,agent,title,folder,status}))}
 }
 if(op==='read'){
  const {title,status}=await target(id)
  return {id,title,status,recent:await screen(id)}
 }
 if(op==='search'){
  const d=await callHub('search?'+new URLSearchParams({q:id,screens:'0',auto:'0',role:'all'}))
  return d.sessions.slice(0,12).map(({sessionId,title,hits})=>({sessionId,title,hits:hits.slice(-2).map(h=>h.snippet?.slice(0,250))}))
 }
 if(op==='log'&&/^[\w-]{8,80}$/.test(id)){
  const d=await callHub('transcript?id='+id)
  return d.messages.slice(-8).map(({role,text})=>({role,text:text.slice(-1000)}))
 }
 if(op==='projects')return (await callHub('projects')).projects.map(({name,id,termIds,tasks})=>({id,name,termIds,tasks:tasks?.length}))
 if(op==='files')return (await callHub('code/find?'+new URLSearchParams({cwd:await root(id),q:name}))).files?.slice(0,60)
 if(op==='artifacts'&&/^t:\d+$/.test(id)){
  await target(id)
  return (await callHub('artifacts?term='+id.slice(2))).items.map(({path,title})=>({path,title}))
 }
 throw Error('invalid')
}
