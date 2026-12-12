import test from 'node:test'
import assert from 'node:assert/strict'
import {segments} from '../web/segments.mjs'

function delayed(){
 const seen=[],buffers=[]
 let unblock,overflow=0,active=0
 const hold=new Promise(resolve=>{unblock=resolve})
 const input=segments({continuous:true,level:()=>{},overflow:()=>overflow++,
  async phrase(a,early){
   assert.equal(active++,0)
   seen.push([Math.max(...a),early])
   buffers.push(a)
   if(seen.length===1)await hold
   active--
  }})
 const frames=(value,n)=>{
  for(let i=0;i<n;i++)input.frame(new Int16Array(800).fill(value))
 }
 function say(value){frames(value,10);frames(0,17)}
 return {input,seen,buffers,unblock,frames,say,overflow:()=>overflow}
}
test('captures speech during inference, bounds waiting audio and drains in order',async()=>{
 const m=delayed()
 for(const v of [1100,1400,1800,2200])m.say(v)
 assert.deepEqual(m.seen,[[1100,false]])
 assert.equal(m.overflow(),1)
 const [,,done]=m.input.final()
 m.unblock()
 await done
 assert.deepEqual(m.seen,[[1100,false],[1400,true],[1800,true]])
 assert.ok(m.buffers.every(a=>!a.some(Boolean)))
})
test('manual stop keeps an unfinished sentence with its original overlap flag',async()=>{
 const m=delayed()
 m.say(1000)
 m.frames(2400,6)
 m.unblock()
 await new Promise(resolve=>setImmediate(resolve))
 const [,,done]=m.input.final()
 await done
 assert.deepEqual(m.seen,[[1000,false],[2400,true]])
})
test('cancel discards waiting audio even during a manual drain',async()=>{
 const m=delayed()
 m.say(900)
 m.say(1200)
 const [,,done]=m.input.final()
 assert.deepEqual(m.input.final('cancel'),['cancel',null])
 m.unblock()
 await done
 assert.deepEqual(m.seen,[[900,false]])
})
test('meter only never records or transmits',()=>{
 const input=segments({meter:true,level:()=>{},phrase:()=>assert.fail()})
 for(let i=0;i<610;i++)input.frame(new Int16Array(800).fill(2000))
 assert.deepEqual(input.final(),['',null])
})
