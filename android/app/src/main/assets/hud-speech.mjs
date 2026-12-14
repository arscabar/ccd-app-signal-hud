// Android delivers 50 ms, 16 kHz mono frames. Keep the onset before confirming speech.
export function mobileSpeech({awake,level,phrase,feedback,overflow}){
 const buf=new Int16Array(16000*16),history=[],hits=[]
 let length=0,talking=false,quiet=0,blocked=false,busy=false,overlap=false
 let frames=0,strong=0,peak=0,generation=0
 function reset(){
  buf.fill(0,0,length)
  length=quiet=frames=strong=peak=0
  hits.length=0
  talking=overlap=false
  level(null)
 }
 function cancel(){generation++;reset()}
 let pending
 async function submit(item){
  if(busy){
   if(pending){item.pcm.fill(0);overflow()}
   else pending=item
   return
  }
  busy=true
  try{
   if(item.gen===generation)await phrase(item.pcm,item.overlap,item.stats)
  }finally{
   item.pcm.fill(0)
   busy=false
   if(pending){const next=pending;pending=null;submit(next)}
  }
 }
 function frame(data,prob){
  let sum=0,cross=0
  for(let i=0;i<data.length;i++){
   sum+=data[i]*data[i]
   if(i&&data[i]*data[i-1]<0)cross++
  }
  const rms=Math.sqrt(sum/data.length)/32768
  const neural=Number.isFinite(prob)
  const floor=history.length<12?0:history.slice().sort((a,b)=>a-b)[Math.floor(history.length*.25)]
  const hit=neural?prob>(talking ? .52:.76)&&rms>.0025:
   cross>9&&cross<300&&rms>Math.max(talking ? .006:.011,floor*(talking?1.6:2.6))
  if(!talking||blocked){
   history.push(rms)
   if(history.length>60)history.shift()
  }
  quiet=hit?0:quiet+1
  if(blocked){if(quiet>=8){blocked=false;feedback('quiet')};return}
  buf.set(data,length)
  length+=data.length
  if(!talking){
   hits.push(hit?rms:0)
   if(hits.length>6)hits.shift()
   const voiced=hits.filter(Boolean)
   if(voiced.length<4||(!neural&&Math.max(...voiced)<1.35*Math.min(...voiced))){
    if(length>8000){buf.copyWithin(0,800,length);length-=800}
    return
   }
   talking=true
   overlap=busy
   frames=voiced.length
   peak=Math.max(...voiced)
   strong=neural?frames:0
   if(!busy)feedback('voice')
  }else if(hit){
   frames++
   peak=Math.max(peak,rms)
   if(prob>=.8)strong++
  }
  level(Math.min(1,Math.sqrt(rms*4)))
  if(quiet===5&&!busy)feedback('pause')
  if(quiet>=(awake()?13:7)){
   // Keep 100 ms before the first audible sample, including quiet consonants.
   const first=buf.subarray(0,length).findIndex(x=>Math.abs(x)>58)
   const start=Math.max(0,Math.floor(first/800)-2)*800
   const item={pcm:buf.slice(start,length),stats:{frames,strong,peak,neural},gen:generation,overlap}
   reset()
   submit(item)
  }else if(length>=(awake()?15:4)*16000){
   blocked=true
   reset()
   feedback('noise')
  }
 }
 return {frame,cancel}
}
