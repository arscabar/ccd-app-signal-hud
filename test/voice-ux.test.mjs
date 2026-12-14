import test from 'node:test'
import assert from 'node:assert/strict'
import {validVocab,applyVocab} from '../web/vocab.mjs'
import {firstLine} from '../web/speak.mjs'

test('vocab dictionary validates 2+ char keys and applies longest-first replacement',()=>{
 assert.equal(validVocab({wrong:'수',right:'Suno'}),false)
 assert.equal(validVocab({wrong:'고덱스',right:'코덱스'}),true)
 const list=[
  {wrong:'고덱스',right:'코덱스'},
  {wrong:'고덱스 앱',right:'Codex 앱'}
 ]
 assert.equal(applyVocab('고덱스 앱에서 고덱스 실행해줘',list),'Codex 앱에서 코덱스 실행해줘')
})

test('speech summary extracts clean first sentence within limit',()=>{
 assert.equal(firstLine('**완료**: 첫 문장입니다. 두 번째 문장은 생략됩니다.'),'완료: 첫 문장입니다.')
 assert.equal(firstLine('[Suno AI](https://suno.com)와 https://example.com/a 확인'),'Suno AI와 링크 확인')
 assert.equal(firstLine('결과:\n```js\nconsole.log(1)\n```\n완료.'),'결과: 코드 완료.')
 assert.equal(firstLine('가'.repeat(120),20),'가'.repeat(19)+'…')
})
