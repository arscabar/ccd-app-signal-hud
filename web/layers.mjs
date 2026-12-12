import './panel.mjs'
import {importShape} from './samples.mjs'
import {app} from './storage.mjs'
import {pick} from './files.mjs'
import {plot,drawPad} from './drawing.mjs'
import {points} from './layer-data.mjs'
import {$} from './icons.mjs'
import {states} from './theme.mjs'
const current=()=>app.theme[app.id]
const sliders=$('layers').querySelectorAll('[data-part]')
const styles=$('layers').querySelectorAll('[data-style]')
export function refresh(){
 const s=current()
 $('customize').classList.toggle('custom',!!(s.wave.on||s.under||s.over))
 if($('layers').hidden)return
 $('layers').querySelector('h1').textContent=states[app.id][0]+' 효과'
 $('pad').style.color=s.color
 $('showWave').checked=s.wave.on||s.layout==='bars'
 $('showWave').disabled=s.layout==='bars'
 plot(s.wave.shape)
 styles.forEach(el=>el.setAttribute('aria-pressed',s.wave.style===el.dataset.style))
 for(const slot of ['under','over']){
  $(slot+'Fields').hidden=$(slot+'Del').hidden=!s[slot]
 }
 for(const el of sliders){
  const {part,prop}=el.dataset
  if(!s[part])continue
  el.value=s[part][prop]
  el.nextSibling.textContent=el.value+'%'
 }
}
export function panels(patch){
 const show=visible=>{
  $('layers').hidden=!visible
  $('settings').hidden=visible
  document.body.classList.toggle('drawing',visible)
  refresh()
  if(innerWidth<=740)window.scrollTo(0,window.scrollY+document.querySelector('nav').getBoundingClientRect().bottom)
  else (visible?$('pad'):$('customize')).focus()
 }
 $('fromAudio').onclick=()=>importShape(app,patch)
 $('customize').onclick=()=>show(true)
 $('back').onclick=()=>show(false)
 const wave=options=>patch({wave:{...current().wave,...options}})
 drawPad(()=>current().wave,wave)
 $('showWave').onchange=e=>wave({on:e.target.checked})
 $('origin').onclick=()=>wave({shape:points(),on:true})
 $('flat').onclick=()=>wave({shape:Array(64).fill(0),on:true})
 for(const el of styles)el.onclick=()=>wave({style:el.dataset.style,on:true,...(el.dataset.style==='ring'?{y:50}:{})})
 for(const el of sliders)el.oninput=()=>{
  const {part,prop}=el.dataset
  if(part==='wave')return wave({[prop]:el.valueAsNumber,on:true})
  patch({[part]:{...current()[part],[prop]:el.valueAsNumber}})
 }
 for(const slot of ['under','over']){
  $(slot+'Del').onclick=()=>patch({[slot]:null})
  $(slot+'Add').onclick=()=>{
   const key=app.id
   pick('asset',src=>patch({[slot]:{src,x:50,y:50,size:100,opacity:100}},key))
  }
 }
}
