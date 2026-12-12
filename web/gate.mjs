// Keep the original frames until the worker replies so fallback never loses audio.
export function gate(audio,opts){
 const waiting=[]
 let worker,timer,closed=false,ready,enabled=false
 const loaded=new Promise(resolve=>{ready=resolve})
 function close(flush=false){
  closed=true
  clearTimeout(timer)
  worker?.terminate()
  worker=null
  ready()
  for(const data of waiting.splice(0)){
   if(flush)audio.frame(data)
   data.fill(0)
  }
 }
 function fallback(){
  if(closed)return
  opts.basic?.()
  close(true)
 }
 async function prepare(){
  if(opts.meter||!opts.continuous&&!opts.auto)return
  try{
   const r=await fetch('./health',{signal:AbortSignal.timeout(2000)})
   if(closed)return
   if(!(await r.json()).turn)return fallback()
   if(closed)return
   worker=new Worker(new URL('./silero-worker.mjs',import.meta.url),{type:'module'})
   timer=setTimeout(fallback,9000)
   worker.onerror=e=>{e.preventDefault();fallback()}
   worker.onmessage=({data:p})=>{
    if(closed)return
    clearTimeout(timer)
    if(p==='ready'){enabled=true;ready();return}
    if(!Number.isFinite(p)||p<0||p>1||!waiting.length)return fallback()
    const data=waiting.shift()
    audio.frame(data,p)
    data.fill(0)
    if(waiting.length)timer=setTimeout(fallback,1000)
   }
   await loaded
  }catch{fallback()}
 }
 function frame(data){
  if(!worker)return audio.frame(data)
  if(!waiting.length)timer=setTimeout(fallback,1000)
  waiting.push(data)
  if(waiting.length>20)return fallback()
  worker.postMessage(data)
 }
 return {prepare,close,frame,get enabled(){return enabled&&!!worker}}
}
