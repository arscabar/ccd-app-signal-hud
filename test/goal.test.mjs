import test from 'node:test'
import assert from 'node:assert/strict'
import {shortcut} from '../lookup.mjs'
import {controls} from '../controls.mjs'
import {result} from '../follow.mjs'
import {valid,execute} from '../hub-tool.mjs'
import {respond} from '../codex-events.mjs'
import {plan} from '../planner.mjs'

test('ordinary goals reach the agent even with an open list',()=>{
 const list=[{id:'t:3'}]
 assert.equal(shortcut('제품 문서 정리 세션에 누락된 항목을 찾아 달라고 해',list),undefined)
 assert.equal(shortcut('1번은 지금 뭐해?',list),undefined)
 assert.equal(shortcut('세션 목록',list).query,'')
 assert.equal(shortcut('1번',list).id,'t:3')
})
test('approval matches one operation and is consumed once',async()=>{
 const run=controls(()=>{})
 const first=run.approve({target:'demo',task:'report'})
 assert.equal(run.view().target,'demo')
 assert.throws(()=>run.approve({}),/cancel/)
 run.decide(true)
 await first
 assert.throws(()=>run.decide(true),/conflict/)
 const second=run.approve({target:'demo'})
 run.decide(false)
 await assert.rejects(second,/cancel/)
 assert.ok(run.cancelled)
 assert.equal((await execute(['save','no.md','no'],run)).success,false)
})
test('terminal results must follow the exact new task, never a previous or later one',()=>{
 const a={role:'assistant',text:'yesterday'}
 const task={role:'user',text:'check',ts:1000}
 const later={...task,ts:9000}
 const job={start:8000,task:'check'}
 assert.equal(result([task,a],job),undefined)
 assert.equal(result([later,{...task,text:'unrelated'},a],job),undefined)
 assert.equal(result([task,a,later,{...a,text:'done'}],job),'done')
})
test('reject malformed commands, unexpected options and elevated shell requests',async()=>{
 for(const args of [['close','t:8'],['send','t:8','x','--force'],['read'],['todo','x','a\nb']])
  assert.equal(valid(args),false)
 const p={command:'Get-Date',additionalPermissions:{network:true}}
 const r=await respond('item/commandExecution/requestApproval',p,{approve:assert.fail})
 assert.equal(r.decision,'decline')
})
test('other providers can request a tool and use the result to recover',async()=>{
 let n=0
 const answer=await plan('demo',controls(()=>{}),async text=>{
  if(!n++)return '{"hub":["unknown"]}'
  assert.match(text,/인자/)
  return '확인'
 })
 assert.equal(answer,'확인')
})
