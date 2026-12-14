import {draft,fill} from './hud-console.mjs'
import {isStopWord} from './evidence.mjs'
import {matchShortcut} from './shortcuts.mjs'
import {$} from './icons.mjs'
export function dictate(text,{act,current,voice,cancel},end,overlap=false,model=current()?.model){
 const key=text.replace(/[\s.,?!。]/g,'')
 const room=current()
 const fuzzy=$('wakeFuzzy')?.checked??false
 if(isStopWord(text,$('stopWake')?.value,fuzzy)){
  end()
  return '마이크를 껐어요.'
 }
 const custom=matchShortcut(text,undefined,fuzzy)
 if(custom){
  if(custom.kind==='url'){
   const opened=typeof window!=='undefined'&&window.open?.(custom.target,'_blank','noopener,noreferrer')
   if(!opened&&$('notice')){
    const n=$('notice'),a=document.createElement('a')
    a.href=custom.target;a.target='_blank';a.rel='noopener noreferrer'
    a.textContent=custom.trigger+' 열기'
    a.style.cssText='color:var(--mint);font-weight:700;margin-left:10px;text-decoration:underline'
    n.replaceChildren(document.createTextNode('팝업이 차단되었어요. '),a)
    n.hidden=false
   }
   return '“'+custom.trigger+'” 실행했어요.'
  }
  act('ask',custom.target)
  return '“'+custom.trigger+'” 요청을 보냈어요.'
 }
 if(/^(취소|입력취소|다시말할게)$/.test(key)){
  cancel?.()
  draft.value=''
  draft.dispatchEvent(new Event('input'))
  if(room?.target||room?.choices.length)act('cancel')
  return '취소했어요.'
 }
 // An utterance begun before the preceding result cannot approve it.
 const auto=$('autoTalk')?.checked&&voice
 if(overlap){
  if(/^(작업전송|실행승인|보내기|보내줘|전송|전송해줘)$/.test(key))
   return '앞선 인식 중에 들었어요. 내용을 확인하고 다시 말씀해 주세요.'
  if(auto&&!room?.target)return voice(text,model)
  if(!fill(text))return '입력창이 가득 찼어요.'
  return room?.target?'추가 입력은 전송 대기 중인 작업에 포함되지 않아요.':'이어서 입력했어요. 확인 후 “보내기”라고 말하세요.'
 }
 const filler=/^(?:음|어|아|그|저|저기|잠깐|잠깐만|글쎄)$/
 if(filler.test(key)&&!room?.target){
  return '이어서 말씀하세요…'
 }
 if(room?.target){
  const label=room.confirm||'작업 전송'
  if(key===label.replace(' ','')||/^(?:응|네|예|그래|좋아|맞아|승인|확인|보내|보내줘)$/.test(key)){
   act('confirm');return '처리하고 있어요.'
  }
  if(/^(?:아니|아니야|아뇨|됐어|싫어)$/.test(key)){
   act('cancel');return '취소했어요.'
  }
  return '대상과 요청을 확인한 뒤 “'+label+'” 또는 “취소”라고 말하세요.'
 }
 if(key==='작업전송'||key==='실행승인')return '전송 대기 중인 작업이 없어요.'
 if(/^(보내기|보내줘|전송|전송해줘)$/.test(key)){
  if(!draft.value.trim())return '보낼 초안이 없어요.'
  if($('send').disabled)return '처리 중입니다. 잠시 후 다시 말하세요.'
  $('write').requestSubmit()
  return '요청을 보냈어요.'
 }
 if(auto)return voice(text,model)
 if(room&&room.state!=='work'&&!draft.value&&(
  /^(허브)?(세션목록|세션찾아줘|진행중인작업|작업목록)$/.test(key)||
  room.choices.length&&(/^(다음목록|[12345일이삼사오]번)$/.test(key)||
   /^(?:[1-5일이삼사오첫두세네]|다섯)번(?:째)?(?:세션)?(?:에|으로|한테).+/.test(key)))){
  act('ask',text)
  return '세션을 확인하고 있어요.'
 }
 if(!fill(text))return '입력창이 가득 찼어요.'
 return '“보내기” 또는 “취소”라고 말하세요.'
}
