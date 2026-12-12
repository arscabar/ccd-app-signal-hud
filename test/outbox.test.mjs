import test from 'node:test'
import assert from 'node:assert/strict'
import {outbox} from '../web/outbox.mjs'

function mock(){
 const sent=[],saved=[]
 const room={state:'idle',model:'first'}
 const q=outbox({current:()=>room,busy:()=>false,send:t=>{
  sent.push(t)
  room.state='work'
 },save:t=>saved.push(t),notice(){}})
 return {q,sent,saved,room}
}
test('normal speech sends once, waits for a reply and preserves order',()=>{
 const {q,sent,saved,room}=mock()
 for(const t of ['지금','다음','마지막','초과'])q.voice(t,room.model)
 assert.deepEqual(sent,['지금'])
 assert.deepEqual(saved,['초과'])
 for(let i=0;i<3;i++){
  room.state='done'
  q.resume()
  q.resume()
 }
 assert.deepEqual(sent,['지금','다음','마지막'])
})
test('no replay to a new provider, pending target or after cancel',()=>{
 for(const action of ['target','error','switch','cancel']){
  const {q,sent,saved,room}=mock()
  q.voice('첫 문장',room.model)
  q.voice('두 번째',room.model)
  room.state='done'
  if(action==='switch')room.model='second'
  if(action==='target')room.target='another'
  if(action==='error')room.state='error'
  if(action==='cancel')q.clear()
  q.resume()
  q.resume()
  assert.deepEqual(sent,['첫 문장'])
  assert.deepEqual(saved,action==='cancel'?[]:['두 번째'])
 }
})
test('voice dispatch leaves typed text untouched and protects confirmation',async t=>{
 const draft={value:'키보드 초안',maxLength:3000,dispatchEvent(){}}
 const nodes={conversation:{},draft,autoTalk:{checked:true}}
 globalThis.document={getElementById:id=>nodes[id]}
 t.after(()=>delete globalThis.document)
 const {dictate}=await import('../web/dictate.mjs')
 const actions=[],room={model:'m',choices:[]}
 const desk={current:()=>room,voice:t=>actions.push(t),act:o=>actions.push(o)}
 dictate('내일은?',desk)
 dictate('이어서',desk,()=>{},true)
 dictate('작업 전송',desk)
 assert.equal(draft.value,'키보드 초안')
 room.target='다른 작업'
 dictate('작업 전송',desk,()=>{},true)
 assert.deepEqual(actions,['내일은?','이어서'])
 dictate('작업 전송',desk)
 assert.deepEqual(actions,['내일은?','이어서','confirm'])
})
