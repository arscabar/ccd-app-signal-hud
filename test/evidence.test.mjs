import test from 'node:test'
import assert from 'node:assert/strict'
import {audible,supported,unusable,afterWake,calibrateWake,isStopWord} from '../web/evidence.mjs'
import {recognize} from '../web/listen-check.mjs'
import {history,pairId} from '../dialog-history.mjs'

test('reject silence, clicks, repeated subtitles, weak evidence and overlong text',()=>{
 const pcm=new Int16Array(32000)
 assert.ok(!audible(pcm))
 pcm.fill(2000,6400,7100)
 assert.ok(!audible(pcm))
 pcm.fill(360,6400,12500)
 assert.ok(audible(pcm))
 for(const s of ['.','---','자막 제공 및 '.repeat(4),'땡'.repeat(5)])assert.ok(unusable(s))
 const a={frames:6,peak:.018,strong:5,neural:true}
 assert.ok(supported(a,'네'))
 assert.ok(!supported({...a,strong:1},'네'))
 assert.ok(!supported(a,'너무 많은 글자가 짧은 말소리에서 나왔어요'))
})

test('wake word must start the transcript and never becomes a command itself',()=>{
 assert.equal(afterWake('아 스트라, 뭐 해?', '아스트라'),'뭐 해?')
 assert.equal(afterWake('아스트라.', '아스트라'),'')
 assert.equal(afterWake('다른 말 아스트라 뭐 해?', '아스트라'),null)
 assert.equal(afterWake('그냥 질문', ''),'그냥 질문')
 assert.equal(afterWake('시그널, 세션 목록 보여줘', '아스트라, 시그널'),'세션 목록 보여줘')
 assert.equal(afterWake('아스뜨라 오늘 일정 알려줘', '아스트라', true),'오늘 일정 알려줘')
 assert.equal(afterWake('로토모, 수노 켜줘', '로토무', true),'수노 켜줘')
 assert.equal(afterWake('다른 말 아스뜨라 뭐 해?', '아스트라', true),null)
 assert.equal(afterWake('아스뜨라 오늘 일정 알려줘', '아스트라', false),null)
 const cal=calibrateWake(['아스트라', '아스뜨라.', '시청해주셔서 감사합니다', '오늘 날씨 어때'], '아스트라')
 assert.deepEqual(cal.words,['아스트라','아스뜨라'])
 assert.equal(cal.rejected,2)
 const noSeed=calibrateWake(['로토무', '로토모', '완전 엉뚱한 문장입니다'])
 assert.deepEqual(noSeed.words,['로토무','로토모'])
 assert.equal(noSeed.rejected,1)
 assert.equal(isStopWord('듣기 종료.'),true)
 assert.equal(isStopWord('바이바이!', '그만, 바이바이'),true)
 assert.equal(isStopWord('빠이빠이', '바이바이', true),true)
 assert.equal(isStopWord('그만 얘기해', '그만', true),false)
})

test('a common closing phrase from Buzz requires local agreement',async t=>{
 const saved=globalThis.fetch
 const box={autoTalk:{checked:true},wake:{value:''},model:{options:[]},hint:{},engineName:{}}
 globalThis.document={getElementById:key=>box[key]}
 t.after(()=>{globalThis.fetch=saved;delete globalThis.document})
 const name='ext-baekdu-buzz'
 let alternate='다른 문장'
 globalThis.fetch=async(url,{headers})=>{
  const id=headers['x-model']
  return Response.json({id,text:id===name?'감사합니다.':alternate})
 }
 const read=()=>recognize(name,new Int16Array(8000),new AbortController().signal,
  {frames:10,peak:.03,strong:6,neural:true})
 await assert.rejects(read,/보내지/)
 alternate='감사 합니다'
 assert.equal(await read(),'감사합니다.')
})

test('a disowned exchange stays out of context without changing stored messages',()=>{
 const messages=['user','assistant'].map(role=>({role,model:'test',text:role}))
 const prompt='\n이전 대화\nuser: user\nassistant: assistant\n현재 질문\n다음'
 const params=['codex','astra','low','fast']
 const clean=history(prompt,{model:'test',messages},{test:{args:['run',...params]}},params,[pairId(...messages)])
 assert.equal(clean,'\n이전 대화\n\n현재 질문\n다음')
 assert.equal(messages.length,2)
})
