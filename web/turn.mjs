// Silence limits use 50 ms frames. Ignore a stale reply if the user continues.
export function turnCheck(){
 let request,limit=17
 function reset(){
  request?.abort()
  request=null
  limit=17
 }
 async function predict(pcm){
  const active=request=new AbortController()
  try{
   const r=await fetch('./turn',{method:'POST',body:pcm,signal:active.signal,
    headers:{'x-signal':'1','content-type':'application/octet-stream'}})
   if(!r.ok)return
   const {score}=await r.json()
   if(active===request&&Number.isFinite(score))limit=score>.5?10:30
  }catch{
   // Keep the bounded silence timeout if the CPU worker is busy or unavailable.
  }finally{pcm.fill(0)}
 }
 function ended(pcm,length,gap,neural){
  if(neural&&!request&&gap>=5)predict(pcm.slice(Math.max(0,length-128000),length))
  return gap>=limit
 }
 return {ended,reset}
}
