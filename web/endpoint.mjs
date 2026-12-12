// 50 ms mono frames. A short average reduces the influence of broadband hiss.
export function endpoint(){
 const history=[]
 let last=0,gap=0,hits=0,started=false
 function reset(){
  started=false
  gap=hits=last=0
 }
 function frame(data,probability){
  let energy=0,band=0,group=0
  for(let i=0;i<data.length;i++){
   const sample=data[i]
   energy+=sample*sample
   group+=sample
   if(i%8===7){band+=group*group/8;group=0}
  }
  const rms=Math.sqrt(energy/data.length)/32768
  const value=Math.max(0,Math.sqrt(band/data.length)/32768-.435*rms)
  // Estimate the background from quiet frames in the last three seconds.
  const sorted=history.slice().sort((a,b)=>a-b)
  let base=sorted[Math.floor(sorted.length*.12)]??value
  if(history.length<12)base=Math.min(base,.008)
  // A steady new sound (e.g. a fan) can start during speech.
  const recent=history.slice(-7)
  if(recent.length===7&&Math.max(...recent)<.65*sorted.at(-1)
   &&Math.max(...recent)<1.22*Math.min(...recent))
   base=Math.max(base,Math.min(...recent))
  const limit=Math.max(started ? .00045 : .00115,base*(started ? 1.33 : 1.6))
  const neural=Number.isFinite(probability)
  const hit=neural?probability>(started ? .32 : .55):value>limit
  history.push(value)
  if(history.length>60)history.shift()
  gap++
  // Require three nearby hits to start. One click cannot restart the delay.
  if(!last)hits=0
  if(hit)hits++
  if(hit&&last&&(started||hits>=(neural?2:3))){
   started=true
   gap=0
  }
  last=hit?2:Math.max(0,last-1)
  return {rms,hit,started,gap,pending:last>0}
 }
 return {frame,reset}
}
