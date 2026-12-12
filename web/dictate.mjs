import {draft,fill} from './hud-console.mjs'
import {$} from './icons.mjs'
export function dictate(text,{act,current,voice,cancel},end,overlap=false,model=current()?.model){
 const key=text.replace(/[\s.,?!。]/g,'')
 const room=current()
 if(/^(마이크끄기|마이크꺼줘|듣기종료|그만듣기|듣기중지)$/.test(key)){
  end()
  return '마이크를 껐어요.'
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
 if(room?.target){
  const label=room.confirm||'작업 전송'
  if(key===label.replace(' ','')){act('confirm');return '처리하고 있어요.'}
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
