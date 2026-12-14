import './sky.mjs'
import './instruments.mjs'
import './hud-console.mjs'
import {draw} from './scene.mjs'
import {api,app} from './storage.mjs'
import {validate} from './theme.mjs'
import {$,inform,icon} from './icons.mjs'
import {play,silence} from './sound.mjs'
import {mode} from './ring.mjs'
import {devices,blockMic} from './inputs.mjs'
import {hands} from './hands.mjs'
import {armWake} from './listen-check.mjs'
import {speakSummary,stopSpeaking} from './speak.mjs'
import {inFlight,queued} from './outbox.mjs'
import {assistant} from './assistant.mjs'
for(const item of document.querySelectorAll('[data-icon]'))item.innerHTML=icon(item.dataset.icon)
let answer='',mic='',agent='idle',shown,rev,loading,timer
const core=$('core'),orbToggle=$('orbToggle'),miniToggle=$('miniToggle')
const orbBadge=document.createElement('span')
orbBadge.id='orbBadge'
orbBadge.hidden=true
core.append(orbBadge)
let unreadDone=0,trackingCount=0
function syncOrbBadge(){
 if(!isOrb()||(!unreadDone&&!trackingCount)){orbBadge.hidden=true;return}
 orbBadge.hidden=false
 orbBadge.dataset.kind=unreadDone?'done':'track'
 orbBadge.textContent=unreadDone?String(unreadDone):trackingCount+'…'
}
const tauriInvoke=window.__TAURI_INTERNALS__?.invoke||window.__TAURI__?.core?.invoke
if(tauriInvoke)document.body.classList.add('tauri')
{
 const dl=$('clientDownload')
 const ua=navigator.userAgent||''
 const isAndroid=/Android/i.test(ua)
 const isIOS=/iPhone|iPad|iPod/i.test(ua)
 const isDesktop=/Windows|Macintosh|Linux/i.test(ua)&&!isAndroid
 if(dl&&!tauriInvoke&&!window.SignalAndroid&&!isIOS){
  if(isAndroid){
   dl.href='./clients/signal-hud-android.apk'
   dl.querySelector('span').textContent='APK 받기'
   dl.title='Android 오버레이 앱(.apk) 내려받기'
   dl.setAttribute('aria-label','Android 오버레이 앱 내려받기')
   dl.hidden=false
  }else if(isDesktop){
   dl.href='./clients/signal-hud-desktop.exe'
   dl.querySelector('span').textContent='EXE 받기'
   dl.title='Windows 투명 HUD(.exe) 내려받기'
   dl.setAttribute('aria-label','Windows 투명 HUD 내려받기')
   dl.hidden=false
  }
 }
}
const figure=document.querySelector('.dial')
figure.tabIndex=0
figure.setAttribute('role','button')
let orbX=0,orbY=0,dragged=false
try{
 const saved=JSON.parse(localStorage.signalOrbPos||'null')
 if(saved&&Number.isFinite(saved.x)&&Number.isFinite(saved.y)){orbX=saved.x;orbY=saved.y}
}catch{}
function clampOrb(x,y){
 const size=core.offsetWidth||76,pad=12,right=20,bottom=20
 const minX=-(innerWidth-right-size-pad),maxX=right-pad
 const minY=-(innerHeight-bottom-size-pad),maxY=bottom-pad
 return [Math.min(Math.max(x,Math.min(minX,maxX)),Math.max(minX,maxX)),
  Math.min(Math.max(y,Math.min(minY,maxY)),Math.max(minY,maxY))]
}
function placeOrb(x,y,save=false){
 [orbX,orbY]=clampOrb(x,y)
 core.style.setProperty('--orb-x',orbX+'px')
 core.style.setProperty('--orb-y',orbY+'px')
 if(save)try{localStorage.signalOrbPos=JSON.stringify({x:orbX,y:orbY})}catch{}
}
function isOrb(){return document.body.classList.contains('orb')}
function isMini(){return document.body.classList.contains('mini')}
function setHudMode(next,focusTarget=false){
 const target=next==='orb'||next==='mini'?next:'full'
 document.body.classList.toggle('orb',target==='orb')
 document.body.classList.toggle('mini',target==='mini')
 try{localStorage.signalMode=target}catch{}
 orbToggle?.setAttribute('aria-expanded',String(target!=='orb'))
 if(miniToggle){
  const toFull=target==='mini'
  miniToggle.innerHTML=icon(toFull?'expand':'mini')
  miniToggle.setAttribute('aria-label',toFull?'전체 콘솔로 펼치기':'미니 플로팅 HUD')
  miniToggle.title=toFull?'전체 콘솔로 펼치기':'미니 플로팅 HUD'
 }
 tauriInvoke?.('set_hud_mode',{mode:target}).catch(()=>{})
 if(target==='orb'){
  if(!tauriInvoke)placeOrb(orbX,orbY)
  figure.setAttribute('aria-expanded','false')
  figure.setAttribute('aria-label','미니 HUD 열기')
  if(focusTarget)figure.focus()
 }else{
  unreadDone=0
  figure.removeAttribute('aria-expanded')
  figure.setAttribute('aria-label',mic?'음성 입력 마치기':'마이크 켜기')
  if(focusTarget)(target==='mini'?miniToggle:orbToggle)?.focus()
 }
 syncOrbBadge()
}
if(orbToggle)orbToggle.onclick=()=>setHudMode(isOrb()?'mini':'orb',true)
if(miniToggle)miniToggle.onclick=()=>setHudMode(isMini()?'full':'mini',true)
{
 const q=new URLSearchParams(location.search)
 const init=q.get('orb')==='1'?'orb':q.get('mini')==='1'?'mini':localStorage.signalMode
 if(init==='orb'||init==='mini')setHudMode(init)
}
window.addEventListener('resize',()=>{if(isOrb())placeOrb(orbX,orbY)})
{
 let startX=0,startY=0,baseX=0,baseY=0,activeId=null
 figure.addEventListener('pointerdown',e=>{
  if(!isOrb()||e.button>0)return
  activeId=e.pointerId
  dragged=false
  startX=e.clientX;startY=e.clientY
  baseX=orbX;baseY=orbY
  figure.setPointerCapture?.(e.pointerId)
 })
 figure.addEventListener('pointermove',e=>{
  if(activeId!==e.pointerId||!isOrb())return
  const dx=e.clientX-startX,dy=e.clientY-startY
  if(!dragged&&Math.hypot(dx,dy)>6){
   dragged=true
   if(tauriInvoke){activeId=null;tauriInvoke('start_drag').catch(()=>{});return}
  }
  if(dragged&&!tauriInvoke)placeOrb(baseX+dx,baseY+dy)
 })
 const endDrag=e=>{
  if(activeId!==e.pointerId)return
  activeId=null
  if(dragged)placeOrb(orbX,orbY,true)
 }
 figure.addEventListener('pointerup',endDrag)
 figure.addEventListener('pointercancel',endDrag)
}
figure.onclick=()=>{
 if(dragged){dragged=false;return}
 if(isOrb()){setHudMode('mini',true);return}
 $('microphone').click()
}
figure.onkeydown=e=>{
 if(e.key==='Enter'){e.preventDefault();figure.click()}
 else if(e.key===' ')e.preventDefault()
}
figure.onkeyup=e=>{
 if(e.key===' '){e.preventDefault();figure.click()}
}
const engine=document.createElement('small')
engine.id='engineName'
$('hint').after(engine)
function render(force=false){
 const id=mic==='work'?'work':agent==='wait'||agent==='work'||agent==='talk'?agent:mic||agent
 if(isOrb()&&(id==='work'||id==='talk'||id==='wait'))setHudMode('mini')
 figure.setAttribute('aria-label',isOrb()?'미니 HUD 열기':mic?'음성 입력 마치기':'마이크 켜기')
 core.dataset.alert=id==='wait'||id==='talk'?'1':'0'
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
 if(document.hidden){silence();stopSpeaking()}
 else theme()
})
window.addEventListener('pagehide',stopSpeaking)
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
  if(isOrb())unreadDone++
  if($('hands')?.checked&&$('wake')?.value.trim())armWake(15000)
  if(!document.hidden)speakSummary(answer,busy=>blockMic(busy))
  timer=setTimeout(()=>{agent='done';render()},Math.min(12000,4800+answer.length*55))
 }else agent=id
 if(id==='wait'&&text&&!document.hidden)speakSummary('승인 확인이 필요해요. '+text,busy=>blockMic(busy))
 trackingCount=desk.current?.()?.tracking||0
 syncOrbBadge()
 render()
 if((id==='work'||id==='wait')&&text&&mic!=='work')$('message').textContent=text.slice(0,55)
})
hands(id=>{mic=id;render()},desk,()=>{if(isOrb())setHudMode('mini')})
desk.clientAction(action=>{
 if(action.type==='orb'){setHudMode(action.value?'orb':'full',true);return}
 if(action.type==='open_url'){
  const opened=window.open(action.url,'_blank','noopener,noreferrer')
  if(!opened){
   const n=$('notice'),a=document.createElement('a')
   a.href=action.url;a.target='_blank';a.rel='noopener noreferrer'
   a.textContent=(action.label||'링크')+' 열기'
   a.style.cssText='color:var(--mint);font-weight:700;margin-left:10px;text-decoration:underline'
   n.replaceChildren(document.createTextNode('팝업이 차단되었어요. '),a)
   n.hidden=false
  }
 }
})
devices()
theme()
