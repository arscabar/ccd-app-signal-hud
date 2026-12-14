import sounds from './pronounce.mjs'
import './instruments.mjs'
import './hud-console.mjs'
import {draw} from './scene.mjs'
import {level,mode} from './ring.mjs'
import {api,app} from './storage.mjs'
import {validate} from './theme.mjs'
import {$} from './icons.mjs'
import {assistant} from './assistant.mjs'
import {dictate} from './dictate.mjs'
import {isStopWord,supported,unusable} from './evidence.mjs'
import {transcribe} from './listen-check.mjs'
import {mobileSpeech} from './hud-speech.mjs'
import {gate} from './gate.mjs'
import {applyVocab} from './vocab.mjs'

document.body.classList.add('ambient')
if(config.showOrb===false)document.body.classList.add('voiceOnly')
const bridge=window.SignalAndroid
const chat=$('conversation'),line=$('hint'),draft=$('draft')
const meter=$('meter')
$('core').append(meter)
chat.prepend(line)
const badge=document.createElement('span')
badge.id='micState'
badge.setAttribute('role','status')
$('core').append(badge)
const wake=config.wake.split(/[,、，;；؛،]/)[0].trim()
let note='음성 인식기 연결 중',lastFrame=0,nonzero=0,issue='',phase='준비',heard=''
function status(short,detail){
 phase=short
 note=detail
 displayState()
}
function displayState(){
 const label=issue?(issue.startsWith('무음')?'무음':'끊김'):phase
 const text=active?issue||note:label
 if(badge.textContent!==text)badge.textContent=text
 badge.dataset.state=label
}
function standby(){
 status('대기',active?'마이크 연결됨 · 바로 말씀하세요':'“'+wake+'” 대기 중')
}
$('hands').checked=true
let notified=false,active=false,timer,epoch=0,voice,model,secondary,started
displayState()
function paint(id){
 const s=app.theme[id]
 draw(id,s)
 mode(s)
}
function keep(){
 clearTimeout(timer)
 if(active)timer=setTimeout(()=>{
  if(phase==='인식'&&!issue)keep()
  else show(false)
 },30000)
}
function show(value,native=false){
 if(value!==active){
  if(native||!value)audio.cancel()
  epoch++
  voice?.abort()
  active=value
  if(!active)draft.blur()
  document.body.classList.toggle('awake',active)
  if(!native)bridge.expand(active)
 }
 keep()
 line.textContent=active?(heard||'무엇을 도와드릴까요?'):''
 if(!active)heard=''
 if(lastFrame&&(!active||['대기','감지','완료','인식'].includes(phase)))standby()
 else displayState()
 paint(active?'listen':'idle')
}
window.hudPanel=value=>{
 if(value!==active)show(value,true)
 return true
}
const desk=assistant((state,text)=>{
 if(!active)return
 if(state==='error')status('오류','대화 연결 확인 필요 · 입력창을 확인하세요')
 else if(state==='work')status('처리','요청 처리 중…')
 else if(state==='wait')status('확인','사용자 확인 필요')
 else if(text)status('완료','답변 도착 · 이어서 말씀하세요')
 if(text)line.textContent=text
 paint(state==='work'?'work':'listen')
 keep()
})
desk.clientAction(a=>{if(a.type==='orb')show(!a.value)})
document.addEventListener('pointerdown',e=>{
 if(!active)return
 if(!e.target.closest('.dial,#conversation'))show(false)
 else keep()
})
draft.addEventListener('input',keep)
$('figure').onclick=()=>show(!active)
$('write').addEventListener('submit',()=>{
 if(draft.value.trim()&&!$('send').disabled){line.textContent=draft.value;status('전송','답변 대기 중…')}
 keep()
},true)
paint('idle')
api('theme').then(v=>{app.theme=validate(v);paint(active?'listen':'idle')}).catch(()=>{})

const normalize=s=>s.normalize('NFKC').toLowerCase()
const chars=/[\p{L}\p{M}\p{N}]/u
const clean=s=>Array.from(normalize(s)).filter(c=>chars.test(c)).join('')
function aliases(s){
 const names=new Set()
 for(const label of normalize(s).split(/[,、;؛،]/)){
  const key=clean(label)
  if(!key)continue
  names.add(key)
  const spoken=clean(label.replace(/[a-z]+/g,w=>Object.hasOwn(sounds,w)?sounds[w]:w))
  if(spoken.length>=2)names.add(spoken)
  if(['바이바이','byebye','bibi'].includes(key)){
   for(const k of ['바이바이','byebye','bibi'])names.add(k)
  }
 }
 return [...names].sort((a,b)=>b.length-a.length)
}
const starts=aliases(config.wake),ends=aliases(config.stop)
const foreign=names=>names.some(k=>/[^가-힣0-9]/u.test(k))
const foreignWake=foreign(starts),foreignEnd=foreign(ends)
const stopping=words=>ends.includes(clean(words))||isStopWord(words,'')
function match(text){
 const source=text.normalize('NFKC')
 for(const name of starts){
  let key='',i=0
  for(const c of source){
   i+=c.length
   if(!chars.test(c))continue
   key+=c.toLowerCase()
   if(!name.startsWith(key))break
   if(key===name){
    if(/\p{Script=Latin}$/u.test(key)&&/^\p{Script=Latin}/u.test(source.slice(i)))break
    return source.slice(i).replace(/^[\s\p{P}]+/u,'')
   }
  }
 }
 return null
}
async function phrase(pcm,overlap,stats){
 if(!model)return
 if(!supported(stats)){standby();return}
 status('인식','음성을 글로 바꾸는 중…')
 const turn=epoch,room=started
 const request=voice=new AbortController()
 const timer=setTimeout(()=>request.abort(),active?12000:6000)
 const slow=setTimeout(()=>{if(turn===epoch)status('인식','인식기 응답 대기 중…')},3500)
 try{
  const read=async id=>{
   const result=await transcribe(id,pcm,request.signal,config.session)
   return unusable(result.text)?'':result.text.trim()
  }
  let failed=false
  const text=await read(model).catch(()=>{failed=true;return ''})
  if(turn!==epoch)return
  if(request.signal.aborted){status('지연','음성 인식 시간 초과 · 다시 말씀하세요');return}
  let rest=match(text)
  if(active&&stopping(rest??text))return show(false)
  const checkEnd=active&&foreignEnd&&clean(text).length<=Math.max(5,...ends.map(k=>k.length+2))
  if(secondary&&rest===null&&(active?checkEnd:foreignWake)){
   clearTimeout(timer)
   const deadline=setTimeout(()=>request.abort(),4000)
   const other=await read(secondary).catch(()=>'').finally(()=>clearTimeout(deadline))
   if(turn!==epoch)return
   if(active&&stopping(other))return show(false)
   if(!active)rest=match(other)
  }
  if(!active&&rest===null){
   status(failed?'오류':'불일치',failed?'음성 인식 실패 · 허브 연결을 확인하세요':'시동어 불일치 · “'+wake+'” 대기 중')
   return
  }
  if(!text&&rest===null){
   status(failed?'오류':'다시',failed?'음성 인식 실패 · 허브 연결을 확인하세요':'말을 구분하지 못했어요 · 다시 말씀하세요')
   return
  }
  const words=rest??text
  if(stopping(words))return show(false)
  if(!active){
   show(true)
   status('호출','“'+wake+'” 호출 확인 · 말씀하세요')
  }
  keep()
  if(!words){status('호출','시동어 확인 · 바로 말씀하세요');return}
  if(!desk.current()){line.textContent=words;status('오류','대화 연결 끊김 · 전송하지 않았어요');return}
  const evidence=words.replace(/(?![가-힣a-zA-Z0-9])[\p{L}\p{N}]/gu,'하')
  if(!supported(stats,evidence)){
   status('다시','인식이 불확실해 전송하지 않았어요')
   return
  }
  heard=words
  line.textContent=words
  const result=dictate(applyVocab(words),desk,()=>show(false),overlap||!!desk.current().target&&room!==desk.current(),room?.model)
  if(active)status(result?.includes('전송하지')?'확인':'전송',result||'답변 대기 중…')
 }catch{
  if(turn===epoch)status('오류','음성 처리 실패 · 다시 말씀하세요')
 }finally{clearTimeout(timer);clearTimeout(slow)}
}
const opts={continuous:true,awake:()=>active,level,phrase,overflow:()=>status('다시','음성 처리가 밀렸어요 · 다시 말씀하세요'),feedback:step=>{
 if(step==='noise'){status('잡음','연속 소음 감지 · 잠시 조용해지면 다시 듣습니다');return}
 if(step==='quiet'){standby();return}
 if(step==='voice')started=desk.current()
 status('감지',step==='voice'?'말소리 감지 중…':'말끝 확인 중…')
 keep()
}}
const audio=mobileSpeech(opts),detector=gate(audio,opts)
window.hudFrame=data=>{
 if(data==='error'){issue='마이크 사용 불가 · 재연결 중';displayState();return}
 if(data.length!==2136)return
 const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0))
 const pcm=new Int16Array(bytes.buffer)
 const now=performance.now()
 const first=!lastFrame
 lastFrame=now
 if(first||pcm.some(x=>x!==0))nonzero=now
 if(first)standby()
 if(issue&&now-nonzero<3000){issue='';displayState()}
 detector.frame(pcm)
}
setInterval(()=>{
 if(!model)return
 const now=performance.now()
 if(now-lastFrame>12000||lastFrame&&now-lastFrame>3000)
  issue='마이크 입력이 도착하지 않아요 · 앱에서 다시 시작하세요'
 else if(lastFrame&&now-nonzero>3000)issue='무음 입력 · 휴대폰 마이크 액세스를 확인하세요'
 displayState()
},1000)
async function warm(){
 if(!config.session)return
 const r=await fetch('./models',{method:'POST',headers:{'x-signal':'1','content-type':'application/json'},
  body:JSON.stringify({session:config.session,id:model}),signal:AbortSignal.timeout(45000)})
 if(!r.ok)throw Error('warm')
}
async function start(){
 try{
  const {models}=await api('models')
  const ready=models.filter(m=>m.ready&&m.id!=='meter')
  const find=id=>ready.find(m=>m.id===id)?.id
  const cpu=['sense','whisper','zipformer'].map(engine=>ready.find(m=>m.engine===engine)?.id).find(Boolean)
  model=config.primary?find(config.primary):find('auto')||cpu||ready.find(m=>m.engine)?.id
  if(!model)throw Error()
  secondary=config.secondary!==model?find(config.secondary):undefined
  status('준비','인식기 예열 중…')
  await Promise.all([detector.prepare(),warm().catch(()=>{})])
  status('준비','마이크 입력 확인 중…')
  bridge.ready()
 }catch{
  if(!notified)show(true)
  notified=true
  status('오류','인식기 연결 실패 · 15초 후 재시도')
  setTimeout(start,15000)
 }
}
start()
