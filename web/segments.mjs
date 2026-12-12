import {evidence} from './evidence.mjs'
import {turnCheck} from './turn.mjs'
import {endpoint} from './endpoint.mjs'
export function segments({level,meter,auto,continuous,phrase,finish,overflow,feedback}){
 const pcm=meter?null:new Int16Array(480000)
 const waiting=[]
 const detector=endpoint(),turn=turnCheck(),speech=evidence()
 let length=0,active=false,overlap=false,task,phase=''
 async function drain(){
  try{
   while(waiting.length){
    const {audio,early,stats}=waiting.shift()
    try{await phrase(audio,early,stats)}
    finally{audio.fill(0)}
   }
  }finally{task=null}
 }
 function cut(){
  if(waiting.length===2)overflow?.()
  else waiting.push({audio:pcm.slice(0,length),early:overlap,stats:speech.snapshot()})
  pcm.fill(0,0,length)
  length=0
  active=false
  turn.reset()
  detector.reset()
  speech.reset()
  phase=''
  overlap=false
  if(!task)task=drain()
 }
 function frame(data,probability){
  const current=detector.frame(data,probability)
  const {rms,hit,started,gap,pending}=current
  speech.frame(current,probability)
  if(hit&&Number.isFinite(probability))turn.reset()
  level(Math.min(1,Math.sqrt(rms*4)))
  if(meter)return
  if(hit&&task)overlap=true
  active=started
  if(active&&!task){
   const next=(auto||continuous)&&gap>=7?'pause':'voice'
   if(phase!==next)feedback?.(next)
   phase=next
  }
  const chunk=data.subarray(0,pcm.length-length)
  pcm.set(chunk,length)
  length+=chunk.length
  if((continuous||auto)&&!active&&!pending){
   // Keep a 600 ms lead-in, including soft consonants before speech starts.
   pcm.copyWithin(0,Math.max(0,length-9600),length)
   length=Math.min(length,9600)
   if(gap>2)overlap=false
  }
  const ended=(auto||continuous)&&active&&(!pending||!Number.isFinite(probability))
    &&turn.ended(pcm,length,gap,Number.isFinite(probability))
  if(length===pcm.length||ended){
   if(continuous)cut()
   else finish()
  }
 }
 function final(reason){
  turn.reset()
  const valid=active&&length>=3200
  if(reason){
   for(const {audio} of waiting)audio.fill(0)
   waiting.length=0
  }else if(continuous&&(task||overlap)){
   if(valid)cut()
   pcm.fill(0)
   return ['',null,task]
  }
  const audio=!reason&&valid?pcm.slice(0,length):null
  pcm?.fill(0)
  if(audio)return ['',audio,null,speech.snapshot()]
  return [reason||(!valid&&!meter&&!continuous?'silent':''),audio]
 }
 return {frame,final}
}
