import {$} from './icons.mjs'
import {compact,afterWake,isStopWord,supported,unusable,checkAgain} from './evidence.mjs'
import {applyVocab} from './vocab.mjs'
async function read(model,pcm,signal,session){
 const send=()=>fetch('./recognize',{method:'POST',body:pcm,signal,
  headers:{...(session?{'x-hud-session':session}:{}),'x-signal':'1','x-model':model,'content-type':'application/octet-stream'}})
 let r=await send()
 if(r.status===429&&!signal.aborted){
  $('hint').textContent='다른 음성을 처리 중입니다. 다시 시도할게요.'
  await new Promise(resolve=>setTimeout(resolve,2400))
  if(!document.hidden&&!signal.aborted)r=await send()
 }
 if(!r.ok)throw Error(r.status===429?'다른 인식이 끝난 뒤 다시 말해 주세요.':'인식 모델과 연결 상태를 확인하세요.')
 const {id,text}=await r.json()
 if(signal.aborted)throw Error()
 return {id,text:text.trim()}
}

export async function transcribe(model,pcm,signal,session){
 return read(model,pcm,signal,session)
}

let armedUntil=0
export const armWake=(ms=15000)=>{armedUntil=Date.now()+ms}
export const disarmWake=()=>{armedUntil=0}
export const isArmed=()=>Date.now()<armedUntil

const uncertain='말소리가 불확실해 보내지 않았어요. 다시 말씀해 주세요.'
export async function recognize(model,pcm,signal,stats){
 if(!supported(stats))throw Error(uncertain)
 const {id,text:rawText}=await read(model,pcm,signal)
 const text=applyVocab(rawText)
 $('engineName').textContent=Array.from($('model').options).find(o=>o.value===id)?.text||id
 if(unusable(text))throw Error(uncertain)
 const key=compact(text)
 const fuzzy=$('wakeFuzzy')?.checked??false
 if(isStopWord(text,$('stopWake')?.value,fuzzy)){disarmWake();return text}
 const word=$('wake').value.trim()
 const armed=word&&isArmed()
 const phrase=armed?text:afterWake(text,word,fuzzy)
 if(phrase===null)throw Error('“'+(word.split(',')[0].trim()||word)+'”로 시작해 한 문장으로 말씀해 주세요.')
 if(!armed&&word&&!phrase){
  armWake(15000)
  return ''
 }
 disarmWake()
 if($('autoTalk').checked){
  if(!supported(stats,text))throw Error(uncertain)
  if(id==='ext-baekdu-buzz'&&checkAgain(text)){
   $('hint').textContent='잘 들었는지 다시 확인하고 있어요…'
   const alt=await read('zipformer',pcm,signal).catch(()=>null)
   if(alt?.id!=='zipformer'||compact(alt.text)!==key)throw Error(uncertain)
  }
 }
 return phrase
}
export function listening(continuous,meter){
 const wake=$('wake').value.trim().split(',')[0].trim()
 if(meter)return '이 기기에서만 표시해요.'
 if(wake&&isArmed())return '네, 듣고 있어요… (호출어 없이 말씀하세요)'
 if(wake)return '“'+wake+'”로 시작해 한 문장으로 말씀하세요.'
 if(!continuous)return '최대 30초까지 듣습니다.'
 return $('autoTalk').checked?'바로 대화 중 · “듣기 종료”로 마치세요.':'“세션 목록” · “보내기” · “듣기 종료”'
}
