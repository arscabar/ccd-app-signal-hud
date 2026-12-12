import {shell} from './shell.mjs'
export const droid=`<svg id="droid" viewBox="0 0 320 320" aria-hidden="true">
 <defs>
 <g id="hand">
 <circle cx="81" cy="234" r="21" fill="url(#dark)"/>
 <rect x="53" y="208" width="42" height="65" rx="21" fill="url(#shell)"/>
 <rect x="61" y="222" width="27" height="15" rx="7" fill="url(#dark)"/>
 <rect x="66" y="227" width="17" height="4" rx="2" class="glow"/>
 <path d="M53 253q20 9 41 0" stroke="#747c82" fill="none"/>
 </g>
 </defs>
 <g transform="rotate(3 160 230)">
 <path d="M102 206Q97 284 134 290Q160 308 188 290Q222 284 218 206" fill="url(#dark)"/>
 <path d="M97 200Q93 262 125 281Q155 296 195 280Q225 253 223 200" fill="url(#shell)"/>
 <path d="M102 249Q165 289 219 247" fill="none" stroke="#939c9e"/>
 <rect x="134" y="222" width="53" height="37" rx="16" fill="#8e9793"/>
 <rect x="135" y="223" width="51" height="34" rx="15" fill="url(#dark)"/>
 <path d="M145 240h7l3-7 5 15 4-16 4 12 3-5h6" stroke="currentColor" stroke-width="3" stroke-linejoin="round" fill="none"/>
 <rect x="142" y="290" width="36" height="4" rx="2" class="glow"/>
 <use href="#hand" transform="rotate(26 75 234)"/>
 <use href="#hand" transform="translate(320) scale(-1 1) rotate(29 75 234)"/>
 </g>
 <g class="head">${shell}
 <g id="eyes"></g>
 <g stroke="currentColor" stroke-width="3" opacity=".7" stroke-linecap="round">
 <path d="M89 165l4-5m2 5 4-5M221 165l4-5m2 5 4-5"/></g>
 <path id="mouth" d="M148 164q12 13 24 0" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="5"/>
 </g></svg>`
export function face(id){
 const eye=id==='done'?'M-12 3q12-21 24 0':id==='error'?'M-8 -8l16 16m0-16-16 16':id==='idle'?'M-11 3q11 10 22 0':'M0 -10v19'
 const width=['done','error','idle'].includes(id)?7:16
 document.getElementById('eyes').innerHTML=[119,201].map(x=>
  '<path transform="translate('+x+' 139)" stroke="currentColor" stroke-linecap="round" stroke-width="'+width+'" d="'+eye+'" fill="none"/>').join('')
}
