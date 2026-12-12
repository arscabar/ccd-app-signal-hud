export const inFlight='답변을 기다리고 있어요.'
export const queued='앞선 답변 뒤에 이어서 보냅니다.'
// Only unsent voice messages can wait here. A submitted request is never retried.
export function outbox({current,busy,send,save,notice}){
 const waiting=[]
 function hold(text){
  if(!save(text)){notice('입력창이 가득 차 보관하지 못했어요.');return false}
  return true
 }
 function clear(){waiting.length=0}
 function pause(){
  if(!waiting.length)return
  const ok=waiting.splice(0).map(({text})=>hold(text))
  if(ok.every(Boolean))notice('대기하던 말은 입력창에서 확인해 주세요.')
 }
 function resume(){
  if(!waiting.length||busy())return
  const room=current()
  if(!room||room.model!==waiting[0].model||room.target||room.state==='error')return pause()
  if(room.state==='work')return
  send(waiting.shift().text)
 }
 function voice(text,model){
  const room=current()
  if(!room||model!==room.model||room.target||waiting.length>=2||text.length>3000){
   return hold(text)?'전송하지 않았어요. 입력창을 확인하세요.':'입력창이 가득 차 전송하지 않았어요.'
  }
  if(busy()||room.state==='work'||waiting.length){
   waiting.push({text,model})
   return queued
  }
  send(text)
  return inFlight
 }
 return {voice,clear,resume,pause}
}
