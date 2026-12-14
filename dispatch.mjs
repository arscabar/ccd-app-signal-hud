import {shortcut,match} from './lookup.mjs'
import {jobs,prepare,caption} from './jobs.mjs'
import {submit} from './handoff.mjs'
import {reply} from './replies.mjs'
import {shortcutClientAction} from './client-actions.mjs'
import {isBriefingRequest,buildBriefing} from './briefing.mjs'
let all=[],start=0,task='',pending
export function clear(){
 pending=null
 task=''
 all=[]
 start=0
}
const page=()=>all.slice(start,start+5)
export function selection(){
 const choices=page().map(({title,status,id,agent})=>({
  title,info:(id.startsWith('t:')?id+' · ':'')+agent+' · '+caption[status]}))
 return {choices,more:all.length>5,task:pending?.task||task,target:pending?.target.title}
}
export async function dispatch(data,profile,control){
 if(data.op==='confirm'){
  const p=pending
  clear()
  if(!p)throw Error('conflict')
  await submit(p,control)
  return '「'+p.target.title+'」에 요청을 전달했습니다.'
 }
 const direct=shortcutClientAction(data.text)
 if(direct){
  clear()
  control.clientActions?.push(direct)
  return direct.type==='open_url'?direct.label+'을(를) 호출한 기기에서 엽니다.':
   direct.value?'동그라미 모드로 접습니다.':'전체 화면으로 펼칩니다.'
 }
 if(isBriefingRequest(data.text)){
  clear()
  control.progress('오늘 브리핑 정리 중')
  return buildBriefing()
 }
 const action=shortcut(data.text,page())
 if(!action){
  const list=page().map((c,i)=>[i+1,c.id,c.title])
  clear()
  return reply(profile,data.text,control,list)
 }
 if(action.more)start=start+5>=all.length?0:start+5
 else{
  const previous=page().find(c=>c.id===action.id)
  const list=match(await jobs(),action)
  if(previous&&(previous.title!==list[0]?.title||previous.since!==list[0]?.since)){
   clear()
   return '세션이 바뀌었어요. 목록을 다시 확인해 주세요.'
  }
  task=action.task||(action.id?task:'')
  all=list
  start=0
 }
 if(all.length===0){
  clear()
  return '일치하는 세션이 없어요. “세션 목록”이라고 말하거나 이름을 짧게 말해 주세요.'
 }
 if(all.length===1){
  const item=all[0]
  if(task){
   pending=await prepare(item,task)
   return '「'+item.title+'」에 이 내용을 보낼까요? 90초 안에 “작업 전송” 또는 “취소”라고 말하세요.'
  }
  return '「'+item.title+'」은 '+caption[item.status]+' 상태입니다.'
 }
 return all.length+'개 중 '+(start+1)+'번부터 보여 드려요. '+(task?'대상 번호를 말씀해 주세요.':'원하는 작업을 편하게 말씀하세요.')
}
