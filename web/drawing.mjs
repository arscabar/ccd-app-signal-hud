import {$} from './icons.mjs'
import {line} from './paint.mjs'
let cursor=0
export function plot(shape){
 $('trace').setAttribute('points',line(shape))
 $('handle').setAttribute('cx',cursor*7.5)
 $('handle').setAttribute('cy',80-shape[cursor]*.74)
 $('pad').setAttribute('aria-valuenow',shape[cursor])
 $('pad').setAttribute('aria-valuetext',(cursor+1)+'번째 점, 높이 '+shape[cursor])
}
const limit=(x,n)=>Math.min(n,Math.max(0,x))
export function drawPad(current,apply){
 const pad=$('pad')
 let previous
 function move(e){
  const box=pad.getBoundingClientRect()
  const x=limit(Math.round((e.clientX-box.left)/box.width*64),63)
  const y=limit(Math.round((.5-(e.clientY-box.top)/box.height)*216)+100,200)-100
  const shape=current().shape.slice()
  if(previous){
   const distance=Math.abs(previous.x-x)
   const dir=Math.sign(x-previous.x)
   for(let i=0;i<distance;i++){
    shape[previous.x+i*dir]=Math.round(previous.y+(y-previous.y)*i/distance)
   }
  }
  previous={x,y};cursor=x;shape[x]=y
  apply({on:true,shape})
 }
 pad.onpointerdown=e=>{
  if(!e.isPrimary)return
  pad.setPointerCapture(e.pointerId)
  previous=null;move(e)
 }
 pad.onpointermove=e=>{if(pad.hasPointerCapture(e.pointerId))move(e)}
 pad.onkeydown=e=>{
  if(!e.key.startsWith('Arrow'))return
  e.stopPropagation();e.preventDefault()
  const shape=current().shape.slice()
  if(['ArrowRight','ArrowLeft'].includes(e.key)){
   cursor=limit(cursor+(e.key==='ArrowRight'?1:-1),63)
   plot(shape)
  }else{
   shape[cursor]=limit(shape[cursor]+100+(e.key==='ArrowUp'?5:-5),200)-100
   apply({shape,on:true})
  }
 }
}
