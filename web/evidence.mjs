// Each value describes one 50 ms microphone frame, not the identity of a speaker.
export function evidence(){
 let frames=0,strong=0,peak=0,neural=false
 function reset(){frames=strong=peak=0;neural=false}
 function frame({rms,hit,started,pending},prob){
  if(!started&&!pending)return reset()
  if(!hit)return
  peak=Math.max(rms,peak)
  if(Number.isFinite(prob))neural=true
  if(rms>=.0012){
   frames++
   if(prob>=.8)strong++
  }
 }
 function snapshot(){return {frames,strong,peak,neural}}
 return {frame,reset,snapshot}
}

export function supported(stats,text){
 if(!stats)return true
 const {frames,strong,peak,neural}=stats
 if(peak<.002||frames<3)return false
 if(!text)return true
 const letters=text.match(/[가-힣]|[a-zA-Z0-9]{1,3}/g)?.length||0
 if(!letters||letters>Math.max(5,Math.ceil(frames*.65)+3))return false
 if(neural)return strong>=Math.min(6,Math.max(3,Math.ceil(letters/2)))
 return frames>=7&&peak>=.012
}

export const compact=s=>s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'')
export function unusable(text){
 const words=compact(text)
 return !words||/(.{1,32})\1{3}/u.test(words)
}
export function checkAgain(text){
 return /^(?:시청해주셔서|시청해주셔가지고|들어주셔서|이용해주셔서|정말|네)?감사합니다$|^(?:구독과좋아요|시청해주셔서|자막제공|한글자막|자막제작)/.test(compact(text))
}

// Preflight for the Baekdu CLI, including requests from previously opened tabs.
export function audible(pcm){
 let active=0
 for(let i=0;i+800<=pcm.length;i+=800){
  let sum=0
  for(let j=i;j<i+800;j++)sum+=pcm[j]*pcm[j]
  if(sum>800*39*39&&++active===3)return true
 }
 return false
}

export function afterWake(text,word){
 const call=compact(word)
 if(!call)return word.trim()?null:text
 let part=''
 for(const ch of text){
  part+=ch
  const said=compact(part)
  if(said===call)return text.slice(part.length).replace(/^[\s.,!?:~。]+/u,'')
  if(!call.startsWith(said))return null
 }
 return null
}
