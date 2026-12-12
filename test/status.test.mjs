import test from 'node:test'
import assert from 'node:assert/strict'
import {initial,validate} from '../web/theme.mjs'
import bridge from '../bridge.cjs'
import local from '../local.cjs'
import themes from '../themes.mjs'
import {Readable} from 'node:stream'

test('state overrides survive round trip without changing neighbors',()=>{
 const states=initial()
 states.work.wave.shape[13]=58
 states.work.under={src:'data:image/png;base64,AAAA',x:38,y:82,size:110,opacity:80}
 assert.notEqual(states.work.wave.shape[13],states.idle.wave.shape[13])
 assert.deepEqual(validate({version:1,states}),states)
 states.work.under.src='https://example.invalid/image'
 assert.throws(()=>validate({version:1,states}))
 states.work.under=null
 for(const v of [Infinity,-101,2.5,'10']){
  states.work.wave.shape[0]=v
  assert.throws(()=>validate({version:1,states}))
 }
})
test('session status only, no conversation metadata',()=>{
 const data={terms:[{id:6,agent:'codex',cwd:'private',status:'busy',needsInput:true,exited:null},
  {id:9,agent:'agy',status:'busy',exited:null}],
  activeApiChats:[{agent:'local',sessionId:'chat-1',title:'private',status:'failed'}]}
 const list=bridge.summarize(data)
 assert.deepEqual(list.map(t=>t.status),['wait','work','error'])
 assert.ok(!JSON.stringify(list).includes('private'))
})
test('refuse outdated writes and invalid themes',async t=>{
 t.mock.method(local,'read',()=>'')
 t.mock.method(local,'save',()=>{})
 const put=async data=>{
  const req=Readable.from([Buffer.from(JSON.stringify(data))])
  req.method='PUT'
  req.headers={'content-type':'application/json'}
  let code
  await themes(req,n=>{code=n},'theme')
  return code
 }
 const body={version:1,states:initial(),rev:'default'}
 assert.equal(await put(body),200)
 assert.equal(await put(body),409)
 body.states.work.image='javascript:void(0)'
 assert.equal(await put(body),400)
})
