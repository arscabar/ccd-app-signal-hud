import {$} from './icons.mjs'
import {shore} from './shore.mjs'
const sky=document.createElement('canvas')
$('land').append(sky)
function render(){
 const w=sky.width=Math.min(innerWidth,1920)
 const h=sky.height=Math.min(innerHeight,1200)
 const c=sky.getContext('2d',{alpha:false})
 let seed=78841
 const roll=()=>((seed=seed*16807%2147483647)/2147483647)
 const horizon=Math.floor(h*.78)
 const skyColor=c.createLinearGradient(0,0,0,horizon)
 for(const [k,col] of [[0,'#071126'],[.4,'#142651'],[.67,'#47487b'],[.9,'#a86e93'],[1,'#ffb496']]){
  skyColor.addColorStop(k,col)
 }
 c.fillStyle=skyColor
 c.fillRect(0,0,w,h)
 const x=w*.66,y=horizon-h*.072
 const light=c.createRadialGradient(x,y,0,x,y,w*.42)
 light.addColorStop(0,'#ff996ebf');light.addColorStop(.4,'#ff848a3d')
 light.addColorStop(1,'#d165b300')
 c.fillStyle=light;c.fillRect(0,0,w,h)
 c.fillStyle='#ffddab'
 c.beginPath();c.arc(x,y,Math.min(h,w)*.039,0,7);c.fill()
 for(let i=0;i<Math.floor(w*h/1450);i++){
  const px=roll()*w,py=roll()*horizon*.77
  const a=roll()**2
  c.fillStyle='rgba(205,232,255,'+(.16+a*.75)+')'
  c.fillRect(px,py,1+a,1+a)
  if(a>.978){
   c.fillStyle='#a6d8ff70';c.fillRect(px-3,py,8,1);c.fillRect(px,py-4,1,10)
  }
 }
 for(let i=0;i<38;i++){
  const px=roll()*w,py=horizon-h*(.02+.16*roll())
  c.fillStyle='#ffc19c22'
  c.fillRect(px,py,w*.11*roll(),roll()*5)
 }
 shore(c,w,h,horizon,roll)
}
render()
let timer
addEventListener('resize',()=>{
 clearTimeout(timer)
 timer=setTimeout(render,180)
})
