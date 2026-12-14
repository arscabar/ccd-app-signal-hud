import test from 'node:test'
import assert from 'node:assert/strict'
import {isBriefingRequest,formatBriefing} from '../briefing.mjs'

test('briefing shortcut detects request and formats concise summary',()=>{
 assert.equal(isBriefingRequest('오늘 브리핑해 줘'),true)
 assert.equal(isBriefingRequest('브리핑'),true)
 assert.equal(isBriefingRequest('오늘 불이핑 해줘'),true)
 assert.equal(isBriefingRequest('부리핑'),true)
 assert.equal(isBriefingRequest('세션 목록'),false)

 const text=formatBriefing({
  sessions:[{status:'work'},{status:'idle'},{status:'wait'}],
  calendar:[{time:'10:00',title:'회의',done:false},{time:'14:00',title:'완료된 일',done:true}],
  gpu:{count:2,active:1,waiting:0}
 })
 assert.match(text,/전체 3개 · 작업 중 1개 · 입력 대기 1개/)
 assert.match(text,/오늘 일정·할 일: 1건 \(10:00 회의\)/)
 assert.match(text,/GPU: 전체 2개 · 실행 중 1건 · 대기 0건/)
})
