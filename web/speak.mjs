import {$} from './icons.mjs'

export function firstLine(text,maxLen=90){
 const clean=String(text||'')
  .replace(/```[\s\S]*?```/g,' 코드 ')
  .replace(/\[([^\]]+)\]\(https?:\/\/[^)]+\)/g,'$1')
  .replace(/https?:\/\/\S+/g,' 링크 ')
  .replace(/[`*_#>|]+/g,'')
  .replace(/\s+/g,' ')
  .trim()
 if(!clean)return ''
 const cut=clean.match(/^.{1,90}?(?:[.!?。]|$)/)?.[0]||clean
 return cut.length>maxLen?cut.slice(0,maxLen-1)+'…':cut
}

export function speechSupported(){
 return typeof window!=='undefined'&&'speechSynthesis' in window&&typeof SpeechSynthesisUtterance!=='undefined'
}

let timer,activeFinish,cachedVoice
function pickVoice(){
 if(!speechSupported())return null
 if(cachedVoice)return cachedVoice
 try{
  const list=window.speechSynthesis.getVoices?.()||[]
  cachedVoice=list.find(v=>/^ko[-_]?KR$/i.test(v.lang))||list.find(v=>/^ko/i.test(v.lang))||null
 }catch{cachedVoice=null}
 return cachedVoice
}
if(speechSupported()){
 window.speechSynthesis.addEventListener?.('voiceschanged',()=>{cachedVoice=null;pickVoice()})
}

export function stopSpeaking(){
 clearTimeout(timer)
 const fin=activeFinish
 activeFinish=null
 if(speechSupported()){
  try{window.speechSynthesis.cancel()}catch{}
 }
 fin?.()
}

export function speakSummary(text,onBusy){
 if(!speechSupported()||!$('readAloud')?.checked)return
 const line=firstLine(text)
 if(!line)return
 stopSpeaking()
 let u
 try{u=new SpeechSynthesisUtterance(line)}catch{return}
 u.lang='ko-KR'
 u.rate=1.05
 const v=pickVoice()
 if(v)u.voice=v
 let done=false
 const finish=()=>{
  if(done)return
  done=true
  clearTimeout(timer)
  if(activeFinish===finish)activeFinish=null
  onBusy?.(false)
 }
 activeFinish=finish
 u.onend=finish
 u.onerror=finish
 onBusy?.(true)
 const budget=Math.min(18000,Math.max(4000,line.length*180))
 timer=setTimeout(finish,budget)
 try{
  if(window.speechSynthesis.paused)window.speechSynthesis.resume()
  window.speechSynthesis.speak(u)
 }catch{finish()}
}
