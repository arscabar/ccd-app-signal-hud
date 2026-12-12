import test from 'node:test'
import assert from 'node:assert/strict'
import {intent,match} from '../lookup.mjs'
import {prepare} from '../jobs.mjs'
import {segments} from '../web/segments.mjs'
const list=[{id:'t:41',title:'회계 장부',status:'idle',agent:'codex'},
 {id:'t:52',title:'그림 그리기',status:'work',agent:'claude'}]
test('voice picks a numbered result, never an arbitrary terminal',async()=>{
 assert.equal(intent('오늘 기분 어때?'),undefined)
 assert.equal(match(list,intent('세션 목록')).length,2)
 assert.equal(match(list,intent('진행 중인 작업'))[0].id,'t:52')
 assert.equal(match(list,intent('회계 세션 찾아줘'))[0].id,'t:41')
 assert.equal(match(list,intent('4번',list)).length,0)
 const choice=intent('1번에 표를 정리해 줘 전달해 줘',list)
 assert.equal(choice.id,'t:41')
 const pending=await prepare(list[0],choice.task)
 assert.equal(pending.task,'표를 정리해 줘')
 await assert.rejects(prepare(list[1],'test'),/occupied/)
 await assert.rejects(prepare(list[0],'--force'),/invalid/)
})
test('one stream, two segments with a 600 ms lead-in and 850 ms tail',async()=>{
 const phrases=[]
 const audio=segments({level:()=>{},continuous:true,phrase:async p=>phrases.push(p.length)})
 const frame=n=>audio.frame(new Int16Array(800).fill(n))
 for(let i=0;i<2;i++){
  for(let k=0;k<32;k++)frame(0)
  for(let k=0;k<14;k++)frame(1700)
  for(let k=0;k<30;k++)frame(0)
  await Promise.resolve()
 }
 const expected=(12+14+17)*800
 assert.deepEqual(phrases,[expected,expected])
 assert.deepEqual(audio.final('cancel'),['cancel',null])
})
