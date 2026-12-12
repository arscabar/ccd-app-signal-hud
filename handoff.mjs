import {accountId} from './codex-prefs.mjs'
import {prepare,deliver} from './jobs.mjs'
import {target,root} from './workspace.mjs'
import {channel,callHub} from './chat.mjs'
import {clean} from './safe-text.mjs'

export async function submit(p,control){
 control.progress('작업을 전달하고 있어요')
 await deliver(p)
 control.track(p)
 return {submitted:true,id:p.target.id,status:'결과는 HUD에 자동으로 도착합니다. 아직 완료된 것은 아닙니다.'}
}
export async function handoff(args,control){
 const [op,id,text,request]=args
 if(op==='answer'){
  const item=await target(id)
  if(!id.startsWith('chat-'))throw Error('invalid')
  const {prompt,cursor}=await channel({op:'read',id})
  if(!prompt||prompt.secret)throw Error('occupied')
  const button=prompt.buttons.find(b=>b.label===text)
  if(prompt.buttons.length&&!button)throw Error('invalid')
  await control.approve({target:clean(item.title)+' · 질문 답변',
   task:clean(prompt.title)+'\n→ '+text,confirm:'작업 전송'})
  await channel({op:'answer',id,promptId:prompt.id,text:button?.value??text,
   revision:cursor.after,settingsRevision:cursor.settingsRevision})
  return {answered:true,id}
 }
 if(op==='send'){
  const item=await target(id)
  const p=await prepare(item,text)
  await control.approve({target:clean(item.title)+' · '+(id.startsWith('chat-')?id.slice(5,13):id),task:text,confirm:'작업 전송'})
  return submit(p,control)
 }
 if(!['codex','claude','agy'].includes(id)||!request||request.length>2400||/^[-/!]/.test(request))throw Error('invalid')
 const cwd=await root(text)
 const {accounts}=await callHub('structured-chat?agent='+id)
 const pinned=id==='codex'?accountId(id):null
 const account=(pinned?accounts.find(a=>a.id===pinned):accounts[0])?.id
 if(!account)throw Error('account')
 await control.approve({target:'새 '+(id==='claude'?'Claude API':id)+' 작업 · '+cwd,task:request,confirm:'작업 전송'})
 if(cwd!==await root(text))throw Error('occupied')
 const created=await callHub('structured-chat',{action:'create',agent:id,account,cwd,group:'Signal HUD'})
 if(!created.id)throw Error('offline')
 const item=await target(created.id)
 if(!item)throw Error('target')
 return submit(await prepare(item,request),control)
}
