import './inspector.mjs'
import {$,icon} from './icons.mjs'
import {states} from './theme.mjs'
import {app,bindStorage} from './storage.mjs'
import {restart} from './paint.mjs'
import {draw} from './scene.mjs'
import {fields,edit} from './editor.mjs'
import {unlock,play,silence} from './sound.mjs'
import {connection} from './connect.mjs'
const ids=Object.keys(states)
const buttons=ids.map(id=>{
 const b=document.createElement('button')
 const [name,glyph]=states[id]
 b.innerHTML=icon(glyph)+name+'<i></i>'
 b.onclick=()=>{stop();unlock();select(id)}
 $('states').append(b)
 return b
})
function render(){
 buttons.forEach((b,i)=>{
  b.setAttribute('aria-pressed',ids[i]===app.id)
  b.style.setProperty('--dot',app.theme[ids[i]].color)
 })
 fields()
 draw(app.id,app.theme[app.id])
}
function replay(){
 restart()
 for(const a of $('stage').getAnimations({subtree:true}))if(a.animationName)a.currentTime=0
 play(app.theme[app.id])
}
function select(id,playSound=true){
 app.id=id;render()
 if(playSound)replay()
}
let timer
const cycle=$('cycle')
function stop(){
 clearInterval(timer);timer=null
 cycle.innerHTML=icon('play')+'<span>전체 재생</span>'
 $('mode').textContent='미리보기'
 silence()
}
cycle.onclick=()=>{
 if(timer)return stop()
 unlock()
 cycle.innerHTML=icon('stop')+'<span>재생 중지</span>'
 let i=0
 function step(){
  if(i>=ids.length)return stop()
  $('mode').textContent='전체 재생 · '+(i+1)+' / '+ids.length
  select(ids[i++])
 }
 step()
 timer=setInterval(step,2200)
}
$('replay').onclick=()=>{unlock();replay()}
function focus(on){
 stop()
 if(!on)disconnect()
 document.body.classList.toggle('focus',on)
 $('full').innerHTML=on?icon('edit')+'편집기로':icon('expand')+'HUD 보기'
 $('full').title=on?'편집기로':'HUD 보기'
}
const disconnect=connection(select,focus,stop)
$('full').onclick=()=>focus(!document.body.classList.contains('focus'))
addEventListener('keydown',e=>{
 if($('sessions').open||e.altKey||e.ctrlKey||e.metaKey)return
 if(e.key==='Escape'){
  if(!document.body.classList.contains('focus')&&!$('layers').hidden)$('back').click()
  else focus(false)
  return
 }
 if(e.target.matches('input,select'))return
 if(e.code==='Space'&&e.target===document.body){e.preventDefault();$('replay').click()}
 if(!document.body.classList.contains('focus')&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
  e.preventDefault()
  const d=['ArrowLeft','ArrowUp'].includes(e.key)?-1:1
  const b=buttons[(ids.indexOf(app.id)+d+ids.length)%ids.length]
  b.click();b.focus()
 }
})
if(location.search==='?hud'){
 const back=document.createElement('a')
 back.href='./'
 back.textContent='‹ HUD'
 back.style.cssText='color:var(--lime);font-weight:bold'
 $('home').replaceWith(back)
}
edit(render,stop)
render()
bindStorage(render,stop)
