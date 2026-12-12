import {$} from './icons.mjs'
const meter=$('meter').getContext('2d')
const ring=document.createElement('canvas')
ring.width=ring.height=740
ring.className='spectrum'
ring.setAttribute('aria-hidden','true')
document.querySelector('.dial').prepend(ring)
const g=ring.getContext('2d')
const values=new Float32Array(48)
const reduced=matchMedia('(prefers-reduced-motion:reduce)')
let color,fx
export function mode(style){
 color=style.color
 fx=style.fx
 ring.hidden=fx==='none'||(style.wave.on||style.layout==='bars')&&style.wave.style==='ring'
 level(null)
}
const bars=Array.from({length:96},(_,i)=>{
 const a=Math.PI*i/48
 return {x:Math.cos(a),y:Math.sin(a),v:Math.abs(Math.sin(a*7)*Math.sin(a*2.5))}
})
export function level(n){
 const on=n!==null
 if(!on)values.fill(0)
 else{values.copyWithin(0,1);values[47]=n}
 meter.clearRect(0,0,460,108)
 meter.fillStyle=on?color:'#81cfef8f'
 for(let i=0;i<48;i++){
  const h=3+values[i]*98
  meter.fillRect(2+i*9.6,(108-h)/2,5,h)
 }
 $('level').textContent=on?Math.round(n*100)+'%':'꺼짐'
 $('meterHint').textContent=on?'마이크 입력 중':'마이크 대기 중'
 const amp=on&&!reduced.matches ? .35+1.12*n : 1
 const radial=$('wave').dataset.ring==='true'
 const scale=radial?'scale('+(1+(amp-1)*.12):'scaleY('+amp
 $('wave').style.transform='translate(-50%,-50%) '+scale+')'
 if(ring.hidden||on&&reduced.matches)return
 g.clearRect(0,0,740,740)
 g.lineCap='round'
 g.lineWidth=6
 g.strokeStyle=color
 g.beginPath()
 for(let i=0;i<bars.length;i++){
  const {x,y,v}=bars[i]
  const radius=268
  const r=radius+7+(on?Math.min(47,50*(values[i%48]*.65+n*.53)+4*v):24*v)
  g.moveTo(370+x*radius,370+y*radius)
  g.lineTo(370+x*r,370+y*r)
 }
 g.stroke()
}
