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

export function editDistance(a,b){
 if(a===b)return 0
 const m=a.length,n=b.length
 if(!m)return n
 if(!n)return m
 const dp=Array.from({length:n+1},(_,j)=>j)
 for(let i=1;i<=m;i++){
  let prev=dp[0]
  dp[0]=i
  for(let j=1;j<=n;j++){
   const tmp=dp[j]
   dp[j]=a[i-1]===b[j-1]?prev:1+Math.min(prev,dp[j],dp[j-1])
   prev=tmp
  }
 }
 return dp[n]
}

function matchExact(text,call){
 let part=''
 for(const ch of text){
  part+=ch
  const said=compact(part)
  if(said===call)return text.slice(part.length).replace(/^[\s.,!?:~。]+/u,'')
  if(!call.startsWith(said))return null
 }
 return null
}

function matchFuzzy(text,call){
 if(call.length<2)return null
 const minLen=Math.max(2,call.length-1),maxLen=call.length+1
 let part='',best=null,bestScore=Infinity
 const callJamo=call.normalize('NFD')
 for(const ch of text){
  part+=ch
  const said=compact(part)
  if(said.length<minLen)continue
  if(said.length>maxLen)break
  if(ch&&/[\s.,!?:~。]/u.test(ch))continue
  const sylDist=editDistance(said,call)
  const jamoDist=editDistance(said.normalize('NFD'),callJamo)
  const ok=sylDist<=1||(call.length>=3&&jamoDist<=2)
  if(ok){
   const score=sylDist*10+jamoDist
   if(score<bestScore){
    bestScore=score
    best=text.slice(part.length).replace(/^[\s.,!?:~。]+/u,'')
   }
  }
 }
 return best
}

export function afterWake(text,word,fuzzy=false){
 const list=String(word||'').split(',').map(w=>compact(w)).filter(Boolean)
 if(!list.length)return String(word||'').trim()?null:text
 list.sort((a,b)=>b.length-a.length)
 for(const call of list){
  const exact=matchExact(text,call)
  if(exact!==null)return exact
 }
 if(!fuzzy)return null
 for(const call of list){
  const near=matchFuzzy(text,call)
  if(near!==null)return near
 }
 return null
}

export function calibrateWake(samples,seed=''){
 const cleanWord=s=>String(s||'').trim().replace(/^[\s.,!?:~。]+|[\s.,!?:~。]+$/gu,'')
 const items=samples.map(cleanWord).filter(s=>compact(s)&&!unusable(s)&&!checkAgain(s))
 const seedList=String(seed||'').split(',').map(cleanWord).filter(s=>compact(s))
 let anchor=compact(seedList[0]||'')
 if(!anchor&&items.length){
  let bestScore=Infinity
  for(const cand of items){
   const cj=compact(cand).normalize('NFD')
   const score=items.reduce((sum,other)=>sum+editDistance(cj,compact(other).normalize('NFD')),0)
   if(score<bestScore){bestScore=score;anchor=compact(cand)}
  }
 }
 if(!anchor)return {words:[],accepted:[],rejected:samples.length}
 const anchorJamo=anchor.normalize('NFD')
 const maxDist=Math.max(2,Math.ceil(anchorJamo.length*0.55))
 const seen=new Set(),words=[],accepted=[]
 let rejected=samples.length-items.length
 for(const s of seedList){
  const cs=compact(s)
  if(!seen.has(cs)){seen.add(cs);words.push(s)}
 }
 for(const s of items){
  const cs=compact(s)
  const ok=cs.length>=Math.max(1,Math.floor(anchor.length*0.5))&&
   cs.length<=Math.ceil(anchor.length*2)&&
   editDistance(cs.normalize('NFD'),anchorJamo)<=maxDist
  if(!ok){rejected++;continue}
  accepted.push(s)
  if(!seen.has(cs)){seen.add(cs);words.push(s)}
 }
 return {words,accepted,rejected}
}

const builtInStop=/^(마이크끄기|마이크꺼줘|듣기종료|그만듣기|듣기중지)$/
export function isStopWord(text,stopWord='',fuzzy=false){
 const key=compact(text)
 if(!key)return false
 if(builtInStop.test(key))return true
 const list=String(stopWord||'').split(',').map(w=>compact(w)).filter(Boolean)
 if(!list.length)return false
 for(const call of list){
  if(key===call)return true
 }
 if(!fuzzy)return false
 const keyJamo=key.normalize('NFD')
 for(const call of list){
  if(call.length<2)continue
  const sylDist=editDistance(key,call)
  const jamoDist=editDistance(keyJamo,call.normalize('NFD'))
  if(sylDist<=1||(call.length>=3&&jamoDist<=2))return true
 }
 return false
}
