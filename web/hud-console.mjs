import {download} from './download.mjs'
import {message} from './message.mjs'
import {$,icon} from './icons.mjs'
$('conversation').innerHTML=`
 <div class="sectionTitle"><i class="led"></i><div class="modelName"><span id="channel">Signal</span><small id="profile"></small></div>
 <button id="room" aria-label="기본 세션 설정" title="기본 세션 설정">${icon('cpu')} 설정</button></div>
 <div id="transcript" role="log" aria-label="HUD 대화"></div>
 <div id="quick"><span class="eyebrow">음성으로도 말할 수 있어요</span>
  <button>오늘 브리핑</button><button>세션 목록</button><button>진행 중인 작업</button>
 </div>
 <div id="question" hidden></div>
 <form id="write">
  <textarea id="draft" rows="2" maxlength="3000" aria-label="메시지" placeholder="메시지를 입력하세요"></textarea>
  <button type="submit" id="send" aria-label="보내기" title="보내기" disabled>
   <svg viewBox="0 0 24 24"><path d="M12 20V4m-7 7 7-7 7 7"/></svg>
  </button>
 </form>
 <span id="sent" role="status">기본 세션을 준비 중입니다.</span>`
export const draft=$('draft')
export function fill(text){
 if(text.length+draft.value.length+1>draft.maxLength)return false
 draft.value+=(draft.value?' ':'')+text
 draft.dispatchEvent(new Event('input'))
 return true
}
export function display(room,act){
 const log=$('transcript'),box=$('question')
 log.replaceChildren()
 function add(role,text,files=[]){
  const el=document.createElement('div')
  el.className='bubble '+role
  message(el,text,role)
  for(const f of files)download(el,f)
  log.append(el)
 }
 if(!room.messages.length)add('assistant','캐릭터를 누르고 원하는 일을 말씀하세요. 직접 처리하거나 알맞은 허브 세션을 찾아 맡길게요.')
 for(const m of room.messages)add(m.role,m.text,m.files)
 if(room.state==='work')add('assistant',room.activity||'확인하고 있어요…')
 if(room.target)add('assistant',room.target+' · 90초 안에 “'+(room.confirm||'작업 전송')+'” 또는 “취소”라고 말씀하세요.')
 $('quick').hidden=!!room.messages.length
 box.replaceChildren()
 box.classList.toggle('review',!!room.target)
 box.hidden=!room.target&&!room.choices.length||room.state==='work'
 function option(label,op,text){
  const b=document.createElement('button')
  b.textContent=label
  b.onclick=()=>act(op,text)
  box.append(b)
 }
 if(room.task){
  const p=document.createElement('p')
  p.textContent=room.task
  p.tabIndex=0
  box.append(p)
 }
 if(room.target)option(room.confirm||'작업 전송','confirm')
 else{
  room.choices.forEach((c,i)=>option((i+1)+' · '+c.title+'  ('+c.info+')','ask',i+1+'번'))
  if(room.more)option('다음 목록','ask','다음 목록')
 }
 if(room.target||room.choices.length)option('취소','cancel')
 log.scrollTop=log.scrollHeight
 if(room.target&&!document.hidden)box.scrollIntoView({block:'nearest'})
}
