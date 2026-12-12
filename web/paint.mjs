import {$,inform} from './icons.mjs'
export function line(shape,base=0){
 return shape.concat(shape[0]).map((v,i)=>[base+i*7.5,80-v*.74].join(',')).join(' ')
}
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
function renderWave(w){
 const wave=$('wave')
 wave.style.top=w.y+'%'
 const radial=w.style==='ring'
 wave.dataset.ring=radial
 wave.setAttribute('viewBox',radial?'0 0 480 480':'0 0 480 160')
 wave.style.height=radial?'104%':w.height+'%'
 const bars=w.style==='bars'
 const base=bars?w.shape.map((v,i)=>{
  const h=Math.max(Math.abs(v)*.74,1)
  return 'M'+(i*7.5+3.75)+' '+(80-h)+'v'+(2*h)
 }).join(''):'M'+line(w.shape)+(w.style==='fill'?'L480 160 0 160Z':'')
 const path='<path d="'+base+'" stroke="currentColor" stroke-width="'+(bars?4.6:3)+'" stroke-linejoin="round" vector-effect="'+(bars?'none':'non-scaling-stroke')+'" fill="'+(w.style==='fill'?'currentColor':'none')+'"/>'
 wave.innerHTML='<g>'+path+'<g transform="translate(480)">'+path+'</g></g>'
 if(radial){
  const d=w.shape.map((v,i)=>{
   const a=i*Math.PI/32,x=Math.sin(a),y=-Math.cos(a)
   const r=168+Math.abs(v)*w.height*.006
   return 'M'+(240+164*x)+' '+(240+164*y)+'L'+(240+r*x)+' '+(240+r*y)
  }).join('')
  wave.innerHTML='<g><path d="'+d+'" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="4"/></g>'
 }
 if(w.speed)wave.firstChild.style.animationDuration=(radial?740:110)/w.speed+'s'
 else wave.firstChild.style.animationName='none'
}
function asset(id,item){
 const box=$(id)
 if(!item){box.replaceChildren();return}
 const {src,x,y,size,opacity}=item
 if(box.firstChild?.getAttribute('src')!==src){
  const vid=src.startsWith('data:video')
  const el=document.createElement(vid?'video':'img')
  if(vid){el.playsInline=true;el.muted=true;el.loop=true;el.autoplay=!reduced.matches}
  else el.alt=''
  el.onerror=()=>inform('이 기기에서 효과 파일을 표시할 수 없습니다.')
  el.src=src
  box.replaceChildren(el)
 }
 Object.assign(box.style,{left:x+'%',top:y+'%',width:size+'%',opacity:opacity/100})
}
export function paint(s){
 const on=s.wave.on||s.layout==='bars'
 $('wave').style.display=on?'block':'none'
 if(on)renderWave(s.wave)
 asset('under',s.under);asset('over',s.over)
}
export function restart(){
 for(const video of document.querySelectorAll('.asset video')){
  video.currentTime=0
  video.play().catch(()=>inform('영상을 재생할 수 없어요.'))
 }
}
