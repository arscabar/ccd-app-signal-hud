import './sky.mjs'
import './instruments.mjs'
import './hud-console.mjs'
import {draw} from './scene.mjs'
import {api,app} from './storage.mjs'
import {validate} from './theme.mjs'
import {$,inform,icon} from './icons.mjs'
import {play,silence} from './sound.mjs'
import {mode} from './ring.mjs'
import {devices} from './inputs.mjs'
import {hands} from './hands.mjs'
import {inFlight,queued} from './outbox.mjs'
import {assistant} from './assistant.mjs'
for(const item of document.querySelectorAll('[data-icon]'))item.innerHTML=icon(item.dataset.icon)
let answer='',mic='',agent='idle',shown,rev,loading,timer
const figure=document.querySelector('.dial')
figure.tabIndex=0
figure.setAttribute('role','button')
figure.onclick=()=>$('microphone').click()
figure.onkeydown=e=>{
 if(e.key==='Enter'||e.key===' '){e.preventDefault();figure.click()}
}
const engine=document.createElement('small')
engine.id='engineName'
$('hint').after(engine)
function render(force=false){
 const id=mic==='work'?'work':agent==='wait'||agent==='work'||agent==='talk'?agent:mic||agent
 figure.setAttribute('aria-label',mic?'음성 입력 마치기':'마이크 켜기')
 if(shown===id&&!force)return
 const s=app.theme[id]
 draw(id,s)
 if(id==='talk'&&answer)$('message').textContent=answer
 mode(s)
 if(!force&&!document.hidden&&!mic)play(s)
 else silence()
 shown=id
}
async function theme(){
 if(loading||document.hidden||mic)return
 loading=true
 try{
  if(rev&&(await api('rev')).rev===rev)return
  const data=await api('theme')
  app.theme=validate(data)
  rev=data.rev
  render(true)
 }catch{inform('저장된 테마를 읽지 못했어요.')}
 finally{loading=false}
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)silence()
 else theme()
})
window.addEventListener('pageshow',event=>{if(event.persisted)theme()})
render(true)
const desk=assistant((id,text)=>{
 clearTimeout(timer)
 const tip=$('hint')
 if([inFlight,queued].includes(tip.textContent)&&id!=='work')
  tip.textContent=id==='error'?'답변을 받지 못했어요.':id==='wait'?'작업 내용을 확인하세요.':
   mic?'계속 듣고 있어요.':'다시 말하려면 마이크를 켜세요.'
 if(id==='done'&&(agent==='work'||agent==='done'&&text!==answer)){
  answer=text||''
  agent='talk'
  timer=setTimeout(()=>{agent='done';render()},Math.min(12000,4800+answer.length*55))
 }else agent=id
 render()
 if((id==='work'||id==='wait')&&text&&mic!=='work')$('message').textContent=text.slice(0,55)
})
hands(id=>{mic=id;render()},desk)
devices()
theme()
