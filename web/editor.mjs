import {panels,refresh} from './layers.mjs'
import {$,icon,inform} from './icons.mjs'
import {initial,states} from './theme.mjs'
import {changed,app} from './storage.mjs'
import {pick} from './files.mjs'
import {play,unlock,silence} from './sound.mjs'
const tiles=document.querySelectorAll('[data-layout]')
const swatches=document.querySelectorAll('[data-color]')
function mark(btn,on){btn.setAttribute('aria-pressed',on)}
export function fields(){
 refresh()
 const s=app.theme[app.id]
 $('selected').textContent=states[app.id][0]
 tiles.forEach(b=>mark(b,b.dataset.layout===s.layout))
 swatches.forEach(b=>mark(b,b.dataset.color===s.color))
 for(const k of ['fx','text','level'])if($(k).value!==String(s[k]))$(k).value=s[k]
 $('customAudio').hidden=!s.audio
 $('tone').value=s.audio?'file':s.tone
 $('custom').value=s.color
 $('hex').textContent=s.color.toUpperCase()
 $('percent').textContent=s.level+'%'
 $('image').querySelector('span').textContent=s.image?'내 이미지 바꾸기':'내 이미지 사용'
 $('clearImage').hidden=!s.image
 $('listen').disabled=(!s.audio&&s.tone==='none')||s.level===0
}
export function edit(render,stop){
 const patch=(changes,id=app.id)=>{
  stop()
  Object.assign(app.theme[id],changes)
  changed()
  render()
 }
 panels(patch)
 tiles.forEach(b=>b.onclick=()=>patch({layout:b.dataset.layout}))
 swatches.forEach(b=>b.onclick=()=>patch({color:b.dataset.color}))
 $('custom').oninput=e=>patch({color:e.target.value})
 $('text').oninput=e=>patch({text:e.target.value})
 $('level').oninput=e=>patch({level:e.target.valueAsNumber})
 $('fx').onchange=e=>patch({fx:e.target.value})
 $('tone').onchange=e=>{silence();patch({tone:e.target.value,audio:''})}
 $('listen').onclick=()=>{
  unlock()
  play(app.theme[app.id],true)
 }
 $('reset').onclick=()=>{
  patch(initial()[app.id])
  inform('이 상태만 기본값으로 되돌렸습니다.')
 }
 $('image').onclick=()=>{
  const key=app.id
  pick('image',image=>patch({image,layout:'bot'},key))
 }
 $('clearImage').onclick=()=>patch({image:''})
 $('audio').onclick=()=>{
  const key=app.id
  pick('audio',audio=>patch({audio},key))
 }
}
