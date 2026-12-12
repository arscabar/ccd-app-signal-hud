import {paint} from './paint.mjs'
import {droid,face} from './droid.mjs'
import {icon,$} from './icons.mjs'
import {states} from './theme.mjs'
const marks=Array.from({length:96},(_,i)=>'<path transform="rotate('+i*3.75+' 200 200)" d="M200 5v'+(i%8===0?11:4)+'"/>').join('')

$('stage').innerHTML=`<div class="dial">
 <svg class="orbit" viewBox="0 0 400 400" aria-hidden="true">
  <g stroke="currentColor" stroke-width="1.5" opacity=".52">${marks}</g>
  <g fill="none" stroke="currentColor">
   <circle cx="200" cy="200" r="177" opacity=".24"/>
   <circle cx="200" cy="200" r="157" stroke-dasharray="2 6" opacity=".38"/>
  </g>
  <g class="spin">
   <circle cx="200" cy="200" r="190" fill="none" stroke="currentColor" stroke-width="2.4" stroke-dasharray="81 24 8 14 10 460"/>
   <circle cx="377" cy="200" r="5" class="glow"/>
   <circle cx="23" cy="200" r="5" class="glow"/>
  </g>
 </svg>
 <div class="pulse"></div><div class="spark"></div>
 <div id="under" class="asset"></div><div id="figure">${droid}<img id="picture" alt="사용자 이미지" hidden>
 <div id="sign"></div></div>
 <div class="scanner"></div><svg id="wave" viewBox="0 0 480 160" preserveAspectRatio="none" aria-hidden="true"></svg><div id="over" class="asset"></div></div>
 <div id="caption"><h2 id="stateTitle"></h2><p id="message"></p></div>`
export function draw(id,s){
 const stage=$('stage')
 stage.dataset.fx=s.fx
 stage.dataset.state=id
 stage.dataset.layout=s.layout
 stage.style.setProperty('--ink',s.color)
 $('picture').hidden=!s.image
 $('droid').style.display=s.image?'none':''
 if(s.image&&$('picture').getAttribute('src')!==s.image)$('picture').src=s.image
 if(!s.image)$('picture').removeAttribute('src')
 $('sign').innerHTML=icon(states[id][1])
 paint(s)
 $('message').textContent=s.text
 if(stage.dataset.visible!==id){
  stage.dataset.visible=id
  $('stateTitle').textContent=states[id][0]
  face(id)
 }
}
