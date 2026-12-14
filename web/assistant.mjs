import {$,inform} from './icons.mjs'
import {outbox,inFlight} from './outbox.mjs'
import {draft,display,fill} from './hud-console.mjs'
import {defaults} from './defaults.mjs'
export function assistant(status){
 let room,controller,timer,sending=false
 let onActivity,onClientAction
 const seenActions=new Set()
 const button=$('send')
 const pending=outbox({current:()=>room,busy:()=>sending,
  send:text=>{
   $('hint').textContent=inFlight
   act('ask',text,true)
  },save:fill,notice:inform})
 function update(){
  for(const b of document.querySelectorAll('#quick button,#question button')){
   b.disabled=!room||sending||room.state==='work'
  }
  button.disabled=!room||sending||!draft.value.trim()||!!room.target||room.state==='work'
 }
 async function act(op,text,voice=false){
  if(sending||(!room&&op!=='home'))return
  if(op!=='watch')sending=true
  clearTimeout(timer)
  controller?.abort()
  const {signal}=controller=new AbortController()
  if(op==='ask'||op==='confirm')onActivity?.(true)
  update()
  try{
   const r=await fetch('./channel',{method:'POST',headers:{'x-signal':'1','content-type':'application/json'},
    body:JSON.stringify({op,rev:room?.rev,[op==='set'?'model':'text']:text}),signal})
   if(!r.ok)throw Error()
   const next=await r.json()
   if(signal.aborted||next.unchanged)return
   room=next
   if(Array.isArray(room.clientActions)){
    for(const a of room.clientActions){
     if(!a?.id||seenActions.has(a.id))continue
     seenActions.add(a.id)
     if(op!=='home')onClientAction?.(a)
    }
   }
   if(!voice&&op==='ask'&&text===draft.value)draft.value=''
   defaults(room,act)
   display(room,act)
   $('conversation').classList.add('connected')
   $('sent').textContent=room.target?'“'+(room.confirm||'작업 전송')+'” 또는 “취소”':room.state==='work'?'작업 중…':
    room.state==='error'?'요청을 확인하세요.':room.tracking?'맡긴 작업 '+room.tracking+'건 · 답변을 기다리고 있어요':'HUD 전용 대화'
   status(room.state,room.state==='work'?room.activity:room.target||room.messages.at(-1)?.text)
   return true
  }catch{
   if(signal.aborted)return
   room=null
   if(voice&&!fill(text))inform('전송 상태와 입력창 여유를 확인하세요.')
   $('conversation').classList.remove('connected')
   $('sent').textContent='다시 연결 중…'
   if(op!=='watch'&&op!=='home'&&!voice)inform('요청 상태를 확인하세요. 자동 재전송하지 않습니다.')
   if(voice)inform('전송 여부를 확인하세요. 자동으로 다시 보내지 않습니다.')
   status('error')
  }finally{
   if(!signal.aborted){
    sending=false
    update()
    if(!document.hidden){
     timer=setTimeout(()=>act(room?'watch':'home'),room?80:3500)
     pending.resume()
    }
    if(!sending)onActivity?.(!room||room.state==='work'||room.tracking>0,room)
   }
  }
 }
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden)pending.pause()
  if(sending)return
  if(!document.hidden)act('home')
  else{controller?.abort();clearTimeout(timer)}
 })
 draft.oninput=update
 draft.onkeydown=e=>{
  if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){
   e.preventDefault()
   $('write').requestSubmit()
  }
 }
 $('write').onsubmit=e=>{
  e.preventDefault()
  if(!button.disabled)act('ask',draft.value)
 }
 $('quick').querySelectorAll('button').forEach(b=>b.onclick=()=>act('ask',b.textContent))
 act('home')
 return {act,current:()=>room,voice:pending.voice,cancel:pending.clear,
  activity(fn){onActivity=fn;fn(true)},
  clientAction(fn){onClientAction=fn}}
}
