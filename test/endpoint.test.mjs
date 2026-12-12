import test from 'node:test'
import assert from 'node:assert/strict'
import {segments} from '../web/segments.mjs'

function run(t,respond){
 const posts=[],results=[]
 const original=globalThis.fetch
 t.after(()=>{globalThis.fetch=original})
 globalThis.fetch=async(url,opts)=>{
  assert.equal(url,'./turn')
  posts.push(opts)
  return Response.json({score:await respond(posts.length)})
 }
 const input=segments({continuous:true,level(){},phrase:async a=>results.push(a.length)})
 const frames=(p,n)=>{
  for(let i=0;i<n;i++)input.frame(new Int16Array(800).fill(1700),p)
 }
 return {input,posts,results,frames}
}
const tick=()=>new Promise(r=>setImmediate(r))
test('Silero suppresses hum and Smart Turn commits a complete phrase',async t=>{
 const {frames,posts,results}=run(t,()=>.95)
 frames(.02,300)
 assert.equal(posts.length,0)
 frames(.91,11)
 frames(.02,5)
 assert.equal(posts.length,1)
 await tick()
 frames(.02,5)
 assert.equal(results.length,1)
 frames(.02,40)
 assert.equal(results.length,1)
})
test('resumed speech invalidates a late prediction, timeout stays bounded',async t=>{
 let finish
 const late=new Promise(r=>finish=r)
 const {frames,posts,results}=run(t,n=>n===1?late:.09)
 frames(.8,9)
 frames(.01,6)
 frames(.93,9)
 frames(.01,6)
 assert.ok(posts[0].signal.aborted)
 finish(.99)
 await tick()
 frames(.01,20)
 assert.equal(results.length,0)
 frames(.01,4)
 assert.equal(results.length,1)
})
test('cancel clears pending audio and sends no transcript',async t=>{
 const {input,frames,posts,results}=run(t,()=>.9)
 frames(.9,241)
 frames(.01,6)
 assert.equal(posts[0].body.length,128000)
 input.final('cancel')
 await tick()
 assert.ok(posts[0].signal.aborted)
 assert.ok(posts[0].body.every(x=>x===0))
 assert.equal(results.length,0)
})
test('fallback recognizes soft speech after steady room noise',async()=>{
 let calls=0
 const input=segments({level(){},continuous:true,phrase(){calls++}})
 const send=(v,n)=>{for(let i=0;i<n;i++)input.frame(new Int16Array(800).fill(v))}
 send(380,25)
 send(3100,12)
 send(380,23)
 assert.equal(calls,1)
 await tick()
 send(0,65)
 send(190,8)
 send(0,23)
 assert.equal(calls,2)
})
