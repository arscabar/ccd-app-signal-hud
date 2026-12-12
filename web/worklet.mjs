// Mono PCM, 16 kHz. Average the input samples in each output interval.
class Input extends AudioWorkletProcessor{
 constructor(){
  super()
  this.n=this.sum=this.phase=this.size=0
  this.buf=new Int16Array(800)
  this.port.onmessage=()=>{
   this.send()
   this.port.postMessage(null)
   this.finished=true
  }
 }
 send(){
  if(!this.size)return
  const pcm=this.buf.subarray(0,this.size)
  this.port.postMessage(pcm,[pcm.buffer])
  this.buf=new Int16Array(800)
  this.size=0
 }
 process([input],outputs){
  if(this.finished)return false
  const samples=input[0]
  // Muted inputs can yield an empty channel list after the last word.
  if(samples?.length)this.received=true
  if(!this.received)return true
  const size=samples?.length||outputs?.[0]?.[0]?.length||0
  for(let i=0;i<size;i++){
   this.sum+=samples?.[i]??0
   this.n++
   this.phase+=16000
   if(this.phase>=sampleRate){
    this.phase-=sampleRate
    this.buf[this.size++]=Math.max(-32768,Math.min(32767,this.sum*32768/this.n))
    this.n=this.sum=0
    if(this.size===800)this.send()
   }
  }
  return true
 }
}
registerProcessor('signal-input',Input)
