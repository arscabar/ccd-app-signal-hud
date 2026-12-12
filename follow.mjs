import {callHub,channel} from './chat.mjs'
import {target} from './workspace.mjs'
import {clean} from './safe-text.mjs'

export function ticket(p,model){
 const {id,title,since,sessionId}=p.target
 return {id,title,since,sessionId,model,start:p.started,task:p.task}
}
export function result(messages,job){
 const i=messages.findLastIndex(m=>m.role==='user'&&m.text?.trim()===job.task.trim()&&
  (typeof m.ts==='number'?m.ts:Date.parse(m.ts))>=job.start-1000)
 if(i<0)return
 const tail=messages.slice(i+1)
 const end=tail.findIndex(m=>m.role==='user')
 const reply=(end<0?tail:tail.slice(0,end)).findLast(m=>m.role==='assistant'&&m.text?.trim())
 if(reply)return clean(reply.text.trim()).slice(0,5800)
}
async function check(job){
 const item=await target(job.id)
 if(item.since!==job.since||job.sessionId&&item.sessionId&&item.sessionId!==job.sessionId)return '세션이 변경되어 결과를 확인하지 못했어요.'
 if(item.status==='work')return
 if(item.status==='wait'){
  const prompt=job.id.startsWith('chat-')?(await channel({op:'read',id:job.id})).prompt:null
  const question=prompt&&!prompt.secret?[prompt.title,...prompt.buttons.map(b=>b.label)].join(' · '):''
  return {wait:clean(question).slice(0,900)||'대상 세션 화면에서 확인이 필요해요.'}
 }
 if(item.status==='error')return '대상 세션에서 오류가 발생했어요.'
 const sid=item.sessionId||job.sessionId
 if(job.id.startsWith('t:')&&!sid)return
 const d=await callHub(sid?'transcript?id='+encodeURIComponent(sid):'structured-chat?id='+encodeURIComponent(job.id))
 if(d.status==='working')return
 return result(d.messages,job)
}
export function follow(job,finish){
 let failed=0,notified
 async function poll(){
  let answer
  try{answer=await check(job);failed=0}catch{failed++}
  const age=Date.now()-job.start
  if(answer?.wait){
   if(notified!==answer.wait)finish(job,'「'+clean(job.title)+'」에서 확인을 요청했어요.\n'+answer.wait,true)
   notified=answer.wait
   answer=null
  }else notified=null
  if(answer||failed>=6||age>86400000){
   finish(job,'「'+clean(job.title)+' · '+(job.id.startsWith('chat-')?job.id.slice(5,13):job.id)+'」\n'+(answer||'자동 확인을 마쳤지만 최종 답변을 확인하지 못했어요.'))
   return
  }
  setTimeout(poll,age<90000?5000:30000).unref()
 }
 setTimeout(poll,5000).unref()
}
