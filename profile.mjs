import fs from 'node:fs'
import path from 'node:path'
import local from './local.cjs'
const dir=local.instance
fs.mkdirSync(dir,{recursive:true,mode:0o700})
if(local.previous)for(const name of ['assistant.json','excluded-pairs.json']){
 const src=path.join(local.dir,name),dst=path.join(dir,name)
 if(fs.existsSync(src)&&!fs.existsSync(dst))fs.copyFileSync(src,dst,fs.constants.COPYFILE_EXCL)
}
const file=path.join(dir,'assistant.json')
export const profile=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):
 {model:'gpt-6.3-astra',messages:[]}
profile.pending??=[]
export function save(){
 fs.writeFileSync(file+'.new',JSON.stringify(profile),{mode:0o600})
 fs.renameSync(file+'.new',file)
}
export function append(role,text,model,files){
 if(files?.length)text=text.replace(/\[([^\]]+)\]\(sandbox:[^)]+\)/g,'$1')
 profile.messages.push({role,text:text.slice(0,8000),model,files:files?.length?files:undefined})
 profile.messages=profile.messages.slice(-32)
}
export function failure(e){
 return ({occupied:'대상이 작업 중이거나 상태가 바뀌어 전송하지 않았어요.',
 invalid:'한 줄로 작업을 요청하세요.',timeout:'작업 응답 시간이 초과됐어요. 변경 사항은 다시 시도하기 전에 상태를 확인하세요.',
 account:'선택한 CLI 계정을 찾을 수 없어요.',offline:'허브 연결을 확인하지 못했어요.',
 config:'선택한 모델을 사용할 수 없어요. 대화 설정을 확인하세요.',turn:'선택한 CLI에서 답변을 완료하지 못했어요.',
 cancel:'취소했거나 승인 시간이 지났어요. 요청한 동작을 실행하지 않았어요.'})[e.message]||
 '처리 결과를 확인하지 못했어요. 모델과 허브 연결 상태를 확인하세요.'
}
