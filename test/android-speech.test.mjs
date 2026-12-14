import test from 'node:test'
import assert from 'node:assert/strict'
import {mobileSpeech} from '../android/app/src/main/assets/hud-speech.mjs'

function simulate(awake=false){
 const events=[],clips=[]
 const mic=mobileSpeech({
  awake:()=>awake,level:()=>{},feedback:e=>events.push(e),
  phrase:pcm=>clips.push(pcm.length),overflow:()=>assert.fail('overflow')
 })
 function send(n,amp,p){
  const data=Int16Array.from({length:800},(_,i)=>amp*Math.sin(i*.1))
  for(let i=0;i<n;i++)mic.frame(data,p)
 }
 return {events,clips,send,mic}
}

test('대기 및 대화 중 작은 소음, 일정한 소리와 짧은 충격음은 무시한다',()=>{
 for(const awake of [false,true]){
  const {send,events,clips}=simulate(awake)
  send(30,50,.9)
  send(25,170)
  send(2,7000,.97)
  send(20,0,0)
  send(80,1800)
  send(20,0)
  assert.deepEqual(events,[])
  assert.deepEqual(clips,[])
 }
})
test('짧은 시동어는 350ms, 대화는 650ms 무음 이후 인식한다',()=>{
 for(const awake of [false,true]){
  const {send,events,clips}=simulate(awake)
  send(20,0,0)
  send(8,2000,.95)
  send(awake?12:6,20,.03)
  assert.equal(clips.length,0)
  send(1,0,0)
  assert.equal(clips.length,1)
  assert.equal(events[0],'voice')
 }
})
test('연속 잡음은 4초 이내에 차단하고 조용해지면 다시 듣는다',()=>{
 const {send,events,clips}=simulate()
 send(650,2000,.9)
 assert.deepEqual(clips,[])
 assert.ok(events.includes('noise'))
 send(10,0,0)
 send(8,3000,.9)
 send(10,0,0)
 assert.equal(clips.length,1)
})
test('기본 감지에서도 음량이 달라지는 발화를 살리고 취소한 소리는 보내지 않는다',()=>{
 const {send,clips,mic}=simulate()
 send(18,140)
 send(3,2000)
 send(3,4500)
 mic.cancel()
 send(20,100)
 assert.equal(clips.length,0)
 send(4,1000)
 send(6,3000)
 send(10,100)
 assert.equal(clips.length,1)
})
