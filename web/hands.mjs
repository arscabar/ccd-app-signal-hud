import {$,icon,inform} from './icons.mjs'
import {explain} from './access.mjs'
import {capture} from './listener.mjs'
import {level} from './ring.mjs'
import {dictate} from './dictate.mjs'
import {recognize,listening} from './listen-check.mjs'
import {selected,endOnQuiet,lock,blockMic} from './inputs.mjs'
const button=$('microphone'),cancel=$('cancelMic'),hint=$('hint')
export function hands(status,desk,onWake){
 let mic,blocked,resume=false,interrupt,manual
 function forget(){resume=false}
 document.addEventListener('visibilitychange',forget)
 window.addEventListener('pagehide',forget)
 $('hands').addEventListener('change',forget)
 desk.activity((busy,room)=>{
  if(room===null)forget()
  if(blocked===busy)return
  blocked=busy
  if(busy)interrupt?.()
  blockMic(busy)
  if(busy){
   hint.textContent='마이크 꺼짐 · 응답 대기 중'
   return
  }
  const restart=resume&&room?.state!=='error'&&!document.hidden&&$('hands').checked
  forget()
  if(restart&&!button.disabled)button.click()
 })
 button.onclick=()=>{
  if(blocked)return
  if(mic){manual=true;return mic.stop()}
  manual=false
  const model=selected(),meter=model==='meter'
  let began=desk.current()
  const continuous=$('hands').checked&&!meter
  const request=new AbortController()
  let paused=false
  interrupt=()=>{
   paused=true
   resume=continuous&&!manual&&!document.hidden
   request.abort()
   mic?.cancel()
  }
  lock(true)
  button.disabled=true
  hint.textContent=meter?'마이크 준비 중…':'음성 감지 준비 중…'
  cancel.hidden=false
  async function phrase(pcm,overlap,stats){
   if(request.signal.aborted)return
   status('work')
   level(null)
   const reading='받아쓰는 중…'
   hint.textContent=reading
   const waiting=setTimeout(()=>{
    if(request.signal.aborted||hint.textContent!==reading)return
    hint.textContent='음성 인식 결과를 기다리고 있어요…'
   },3200)
   try{
    const text=await recognize(model,pcm,request.signal,stats)
    if(request.signal.aborted)return
    if(!text){
     onWake?.()
     if(!paused)hint.textContent='네, 듣고 있어요… (호출어 없이 말씀하세요)'
     return
    }
    const message=dictate(text,desk,()=>{request.abort();mic?.stop()},overlap||!!desk.current()?.target&&began!==desk.current(),began?.model)
    if(!paused)hint.textContent=message
   }catch(e){
    if(!request.signal.aborted)hint.textContent=e.message
   }finally{
    clearTimeout(waiting)
    pcm.fill(0)
    if(!request.signal.aborted)status(continuous?'listen':'')
   }
  }
  mic=capture({meter,level,auto:endOnQuiet(),continuous,phrase,
   feedback(step){
    if(step==='voice')began=desk.current()
    hint.textContent=step==='pause'?'말끝을 확인하고 있어요…':'말소리를 듣고 있어요.'
   },
   overflow(){inform('대기가 가득 찼어요. 방금 하신 말을 다시 말씀해 주세요.')},
   draining(){
    button.disabled=true
    button.textContent='마이크 꺼짐 · 인식 중'
    level(null)
   },
   basic(){inform('기본 말끝 감지를 사용합니다.')},
   ready(neural){
    if(neural)$('engineName').textContent='Silero · Smart Turn'
    button.disabled=false
    button.innerHTML=icon('stop')+(meter||continuous?'마이크 끄기':'입력 마치기')
    status('listen')
    hint.textContent=listening(continuous,meter)
   },
   async done(reason,pcm,stats){
    if(reason&&!paused)desk.cancel()
    if(!pcm)request.abort()
    mic=null
    level(null)
    button.disabled=true
    button.innerHTML=icon('mic')+'마이크 켜기'
    cancel.hidden=true
    if(pcm)await phrase(pcm,false,stats)
    interrupt=null
    const message=hint.textContent
    lock(false)
    status('')
    if(paused)return
    const known={inUse:'다른 탭에서 마이크를 사용 중이에요.',silent:'조금 더 크게 말씀해 주세요.',cancel:'음성 입력을 취소했어요.'}
    if(reason&&known[reason])hint.textContent=known[reason]
    else if(reason){
     const note=document.createElement('span')
     hint.replaceChildren(note)
     explain(reason,note)
    }else if(pcm)hint.textContent=message
   }
  })
 }
 cancel.onclick=()=>mic?.cancel()
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!document.querySelector('dialog[open]'))mic?.cancel()
 })
}
