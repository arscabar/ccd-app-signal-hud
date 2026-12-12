import test from 'node:test'
import assert from 'node:assert/strict'
import {transcribe} from '../baekdu/ssh.mjs'

test('earlier audio cannot confirm a task or send a draft',async t=>{
 const actions=[]
 const draft={value:'회의',maxLength:3000,dispatchEvent(){}}
 const nodes={conversation:{},draft,send:{},write:{requestSubmit(){actions.push('send')}}}
 globalThis.document={getElementById:id=>nodes[id]}
 t.after(()=>{delete globalThis.document})
 const {dictate}=await import('../web/dictate.mjs')
 const room={target:'t:8',choices:[{}]}
 const desk={act:op=>actions.push(op),current:()=>room}
 const speak=(text,overlap=true)=>dictate(text,desk,()=>actions.push('stop'),overlap)
 speak('작업 전송.')
 assert.deepEqual(actions,[])
 speak('작업 전송',false)
 room.target=null
 speak('보내기')
 speak('기록해 줘')
 assert.equal(draft.value,'회의 기록해 줘')
 assert.deepEqual(actions,['confirm'])
 speak('보내기',false)
 speak('취소')
 assert.equal(draft.value,'')
 speak('듣기 종료')
 assert.deepEqual(actions,['confirm','send','cancel','stop'])
})
test('worker arguments are restricted before contacting the Hub',async()=>{
 await assert.rejects(transcribe(Buffer.alloc(0),0,'bad-profile'),/profile/)
 await assert.rejects(transcribe(Buffer.alloc(0),'extra','buzz'),/profile/)
})
