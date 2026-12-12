import {Tensor,InferenceSession,env} from './ort.wasm.min.mjs'
env.wasm.numThreads=1
env.wasm.proxy=false
env.wasm.wasmPaths=new URL('./',location.href).href
const model=await InferenceSession.create(new URL('silero.onnx',location.href).href,
 {executionProviders:['wasm'],graphOptimizationLevel:'all'})
const sr=new Tensor('int64',BigInt64Array.of(16000n),[])
let state=new Tensor('float32',new Float32Array(256),[2,1,128])
// One 32 ms window plus 64 samples of context at 16 kHz.
const buffer=new Float32Array(576)
let n=64,queue=Promise.resolve(),prior=0
async function score(pcm){
 let peak=-1
 for(const x of pcm){
  buffer[n++]=x/32768
  if(n!==buffer.length)continue
  const input=new Tensor('float32',buffer,[1,576])
  const {output,stateN}=await model.run({input,state,sr})
  state=stateN
  prior=output.data[0]
  peak=Math.max(peak,prior)
  buffer.copyWithin(0,512)
  n=64
 }
 pcm.fill(0)
 postMessage(peak<0?prior:peak)
}
onmessage=({data})=>{
 queue=queue.then(()=>score(data)).catch(()=>{postMessage('error')})
}
postMessage('ready')
