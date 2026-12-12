import {randomUUID} from 'node:crypto'
import {callHub} from './chat.mjs'
import {apps,schedules} from './hub-queries.mjs'
import {clean} from './safe-text.mjs'

export async function change([op,a,b,time],control){
 const confirm=(target,task)=>control.approve({target:clean(target),task:clean(task),confirm:'실행 승인'})
 if(op==='todo'||op==='event'){
  const date=new Date(a+'T00:00:00Z')
  if(!Number.isFinite(+date)||date.toISOString().slice(0,10)!==a||
   time&&!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time))throw Error('invalid')
  await confirm(op==='todo'?'할 일 추가':'일정 추가',[a,time,b].filter(Boolean).join(' · '))
  const r=op==='todo'?await callHub('calendar/task/add',{title:b,date:a,tags:[]}):
   await callHub('calendar/event',{event:{date:a,time,title:b}})
  if(!r.ok)throw Error('offline')
  return {added:true,date:a,time,title:b}
 }
 if(op==='run'){
  const get=async()=> (await apps()).find(x=>x.id===a)?.actions.find(x=>x.id===b)
  const action=await get()
  if(!action||a==='signal-hud'||/stop|kill|restart|delete|종료|재시작|삭제|중지/i.test(b+' '+action.label))throw Error('target')
  await confirm('앱 실행 · '+a,action.label+' ('+b+')')
  if((await get())?.label!==action.label)throw Error('occupied')
  const {run}=await callHub('apps/'+encodeURIComponent(a)+'/run',{actionId:b})
  if(!run)throw Error('offline')
  return {runId:run.runId,status:run.status}
 }
 const action={run:'실행',pause:'일시 중지',resume:'재개'}
 if(op!=='schedule'||!Object.hasOwn(action,a))throw Error('invalid')
 const job=(await schedules()).find(x=>x.id===b)
 if(!job)throw Error('target')
 await confirm('예약 작업 '+action[a],job.name+' · '+job.id)
 const r=await callHub('schedules/'+encodeURIComponent(b)+'/'+a,
  {revision:job.revision,...(a==='run'?{requestId:randomUUID()}:{})})
 if(r.error||r.ok===false)throw Error('offline')
 return {accepted:true,id:b,action:a}
}
