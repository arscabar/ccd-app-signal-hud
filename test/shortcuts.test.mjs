import test from 'node:test'
import assert from 'node:assert/strict'
import {validShortcut,matchShortcut} from '../web/shortcuts.mjs'

test('custom voice shortcuts validate https URLs and match normalized phrases',()=>{
 assert.equal(validShortcut({trigger:'음악 틀어',kind:'url',target:'https://suno.com'}),true)
 assert.equal(validShortcut({trigger:'나쁜 링크',kind:'url',target:'javascript:alert(1)'}),false)
 assert.equal(validShortcut({trigger:'일정 브리핑',kind:'prompt',target:'오늘 일정 정리해줘'}),true)

 const list=[
  {trigger:'음악 틀어',kind:'url',target:'https://suno.com'},
  {trigger:'일정 브리핑',kind:'prompt',target:'오늘 일정 정리해줘'}
 ]
 assert.equal(matchShortcut('음악 틀어!',list)?.target,'https://suno.com')
 assert.equal(matchShortcut('일정브리핑',list)?.kind,'prompt')
 assert.equal(matchShortcut('음악 트러',list,true)?.target,'https://suno.com')
 assert.equal(matchShortcut('음악 트러',list,false),null)
 assert.equal(matchShortcut('다른 말',list),null)
})
