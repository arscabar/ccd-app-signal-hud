import test from 'node:test'
import assert from 'node:assert/strict'
import {Readable} from 'node:stream'
import {readBody} from '../body.mjs'
import voice from '../voice/routes.mjs'
import {models} from '../voice/models.mjs'
import {loaded} from '../voice/pool.mjs'

test('reject oversized audio and unknown models before spawning',async()=>{
 await assert.rejects(readBody(Readable.from([Buffer.alloc(960001)]),960000),/limit/)
 const req=Readable.from([Buffer.alloc(6400)])
 req.method='POST'
 req.headers={'x-model':'../private','content-type':'application/octet-stream'}
 assert.equal(await voice('recognize',req,n=>n),409)
 assert.equal(loaded(),'')
 const list=models()
 assert.deepEqual(list.filter(m=>m.mb).map(m=>m.id),['sense','whisper','zipformer'])
})
test('worklet produces mono 16 kHz PCM and flushes its tail',async t=>{
 let Processor
 globalThis.AudioWorkletProcessor=class{port={}}
 globalThis.registerProcessor=(_,type)=>{Processor=type}
 t.after(()=>{
  delete globalThis.AudioWorkletProcessor
  delete globalThis.registerProcessor
  delete globalThis.sampleRate
 })
 await import('../web/worklet.mjs')
 for(const rate of [16000,44100,48000]){
  globalThis.sampleRate=rate
  const processor=new Processor()
  let n=0
  const buf=new Float32Array(rate).fill(.25)
  processor.port.postMessage=pcm=>{
   if(pcm){
    assert.equal(pcm[0],8192)
    n+=pcm.length
   }
  }
  for(let i=0;i<buf.length;i+=128)processor.process([[buf.subarray(i,i+128)]])
  processor.port.onmessage()
  assert.equal(n,16000)
  assert.equal(processor.process([]),false)
 }
})
