import test from 'node:test'
import assert from 'node:assert/strict'
import {resolveClientAction,shortcutClientAction} from '../client-actions.mjs'
import {execute,valid} from '../hub-tool.mjs'

test('client actions resolve allowed URLs, aliases and HUD orb toggles',async()=>{
 assert.equal(valid(['open','suno']),true)
 assert.equal(valid(['hud','orb']),true)
 assert.equal(valid(['hud','full']),true)

 const suno=shortcutClientAction('Suno AI 켜줘')
 assert.equal(suno.type,'open_url')
 assert.equal(suno.url,'https://suno.com/')

 const orb=shortcutClientAction('동그라미로 줄여줘')
 assert.deepEqual({type:orb.type,value:orb.value},{type:'orb',value:true})

 const full=shortcutClientAction('큰 화면으로 와')
 assert.deepEqual({type:full.type,value:full.value},{type:'orb',value:false})

 assert.throws(()=>resolveClientAction('open','javascript:alert(1)'),/invalid/)
 assert.throws(()=>resolveClientAction('open','http://127.0.0.1:7777'),/invalid/)
 assert.throws(()=>resolveClientAction('hud','other'),/invalid/)

 const control={progress(){},clientActions:[],closed:false,cancelled:false}
 const res=await execute(['open','https://suno.com/'],control)
 assert.equal(res.success,true)
 assert.equal(control.clientActions.length,1)
 assert.equal(control.clientActions[0].url,'https://suno.com/')
})
