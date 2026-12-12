import test from 'node:test'
import assert from 'node:assert/strict'
import {choices} from '../dialog-options.mjs'
import {option} from '../web/dialog-picker.mjs'
import {argumentsFor} from '../codex-prefs.mjs'
import {history} from '../dialog-history.mjs'

test('only advertise model-supported combinations',()=>{
 const id='gpt-6.3-astra'
 const options={codex:{models:[{id}],efforts:[{id:'low'},{id:'high'}]}}
 const cache=[{slug:id,visibility:'list',supported_reasoning_levels:[{effort:'low'}],service_tiers:[]}]
 const normal=choices(options,cache)
 assert.equal(normal.size,1)
 cache[0].service_tiers.push({id:'priority'})
 const items=choices(options,cache)
 assert.equal(items.size,2)
 const [key,fast]=[...items].find(([k])=>k.endsWith('-f'))
 assert.match(key,/^ext-[a-z0-9-]{1,25}$/)
 assert.deepEqual(option({id:key,name:fast.name+' · CLI',type:'cli'}),
  {id:key,cli:'Codex',title:'GPT-6.3 Astra',level:'Low',speed:'Fast'})
 const {args,thread,turn}=argumentsFor(...fast.params.slice(1))
 for(const flag of ['app-server','--no-daemon','web_search="live"'])assert.ok(args.includes(flag))
 assert.ok(thread.ephemeral)
 assert.equal(thread.sandbox,'workspace-write')
 assert.equal(thread.approvalPolicy,'untrusted')
 assert.deepEqual(turn,{effort:'low',serviceTier:'priority'})
 assert.equal(argumentsFor(id,'high','standard').turn.serviceTier,null)
 assert.throws(()=>argumentsFor('--anything','high','fast'))
 assert.throws(()=>argumentsFor(id,'low','bad'))
})
test('effort and speed changes preserve context only for the same CLI and model',()=>{
 const profile=(agent,model,mode)=>({args:['runner',agent,model,'low',mode]})
 const providers={a:profile('codex','astra','fast'),b:profile('codex','astra','standard'),
  c:profile('codex','sol','fast'),d:profile('other','astra','fast')}
 const room={model:'a',messages:['b','c','d'].map(model=>({role:'user',model,text:model}))}
 const input='test\n이전 대화\n\n현재 질문\n질문'
 assert.equal(history(input,room,providers,providers.a.args.slice(1)),
  'test\n이전 대화\nuser: b\n현재 질문\n질문')
})
