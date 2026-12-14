import {write} from './outputs.mjs'
import {handoff} from './handoff.mjs'
import {change} from './hub-actions.mjs'
import {query} from './hub-queries.mjs'
import {resolveClientAction} from './client-actions.mjs'
import {buildBriefing} from './briefing.mjs'
import {clean} from './safe-text.mjs'
const size={save:3,ls:1,read:2,search:2,log:2,projects:1,files:3,artifacts:2,gpu:1,
 'gpu-plan':3,apps:1,'app-runs':2,'app-data':2,calendar:2,schedules:1,runs:2,notices:1,
 research:1,briefing:1,answer:3,send:3,new:4,run:3,schedule:3,event:4,todo:3,open:2,hud:2}
const labels={save:'결과 파일 저장 중',ls:'허브 세션 조회',search:'이전 대화 검색',read:'세션 확인',log:'기록 확인',
 apps:'설치된 앱 조회',gpu:'GPU 상태 확인',calendar:'일정 조회',projects:'프로젝트 확인',
 files:'파일 검색',send:'작업 대상 확인',new:'새 작업 준비',open:'웹 열기 준비',hud:'HUD 화면 전환',briefing:'오늘 브리핑 정리 중'}
export function valid(args){
 if(!Array.isArray(args)||args.some((x,i)=>typeof x!=='string'||!x.trim()||clean(x)!==x||
  (args[0]==='save'&&i===2?x.length>40000:x.length>2400||/[\x00-\x1f]/.test(x))))return false
 const op=args[0]
 return Object.hasOwn(size,op)&&(args.length===size[op]||
  ['event','calendar'].includes(op)&&args.length===size[op]-1)
}
export async function execute(args,control){
 try{
  if(control.cancelled||control.closed)throw Error('cancel')
  if(!valid(args))throw Error('invalid')
  const op=args[0]
  control.progress(labels[op]||'허브 요청 처리 중')
  if(op==='save'){
   const file=write(args[1],args[2])
   control.files?.push(file)
   return {success:true,text:'저장됨: '+file.name}
  }
  if(op==='briefing'){
   return {success:true,text:await buildBriefing()}
  }
  if(op==='open'||op==='hud'){
   const action=resolveClientAction(op,args[1])
   control.clientActions?.push(action)
   return {success:true,text:op==='open'?'호출한 기기에서 열기 요청: '+action.label:
    'HUD 화면 전환 요청: '+(action.value?'동그라미 모드':'전체 화면')}
  }
  const result=['send','new','answer'].includes(op)?await handoff(args,control):
   ['run','schedule','event','todo'].includes(op)?await change(args,control):await query(args)
  if(result==null)throw Error('target')
  const text=clean(JSON.stringify(result))
  return {success:true,text:text.length>14000?text.slice(0,14000)+'… (일부만 표시됨)':text}
 }catch(e){
  const messages={occupied:'상대방이 작업 중이거나 대상이 바뀌었습니다. 전송하지 않았습니다.',
   invalid:'도구의 인자 또는 형식을 확인하세요.',target:'대상을 찾지 못했거나 허용되지 않는 작업입니다.',
   account:'실행 계정 없음',conflict:'상태 충돌. 다시 조회하세요.',cancel:'사용자가 취소했거나 승인 시간이 지났습니다. 재시도 금지.'}
  return {success:false,text:messages[e.message]||'허브 응답을 확인하지 못했습니다. 변경은 재시도하지 마세요.'}
 }
}
