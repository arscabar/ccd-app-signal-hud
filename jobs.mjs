import path from 'node:path'
import {randomUUID} from 'node:crypto'
import {promisify} from 'node:util'
import {execFile} from 'node:child_process'
import {callHub,channel} from './chat.mjs'
const exec=promisify(execFile)
export const caption={wait:'확인 필요',work:'작업 중',idle:'대기',error:'오류',done:'완료'}
export async function jobs(){
 const [o,c]=await Promise.all([callHub('overview'),channel({op:'list'})])
 const terminals=o.terms.filter(t=>t.exited===null&&!t.operator&&/^\d+$/.test(t.id)
  &&['codex','agy','claude','cursor'].includes(t.agent)&&![process.env.ACH_HUB_TERM_ID,process.env.ACH_TERM_ID].includes(String(t.id)))
 .sort((a,b)=>(b.lastActivityAt||0)-(a.lastActivityAt||0))
 .map(t=>({id:'t:'+t.id,agent:t.agent,folder:path.basename(t.cwd||''),
  title:(t.customTitle||t.liveTitle||t.sessionName||t.title||t.agent).slice(0,80),
  cwd:t.cwd,sessionId:t.sessionId,since:t.startedAt,lastInput:t.lastInputAt,status:t.needsInput||t.responseKind||t.startupBlock||t.queuedChatCount?'wait':
   t.status==='busy'||t.directBusy?'work':'idle'}))
 return terminals.concat(c.chats.map(x=>({...x,title:x.title||x.agent,
  status:({working:'work',waiting:'wait',done:'done',failed:'error'})[x.status]||'idle'})))
}
export async function prepare(target,task){
 if(!['idle','done'].includes(target.status))throw Error('occupied')
 if(!task||task.length>2400||/[\x00-\x1f]|^[-/!]/.test(task))throw Error('invalid')
 const current=target.id.startsWith('t:')?null:await channel({op:'read',id:target.id})
 if(current?.prompt)throw Error('occupied')
 return {target,task,revision:current?.cursor.after,settingsRevision:current?.cursor.settingsRevision,
  deadline:Date.now()+90000,deliveryId:randomUUID()}
}
export async function deliver(p){
 const {target,task,revision,settingsRevision,deliveryId}=p
 const c=(await jobs()).find(x=>x.id===target.id)
 if(!c||c.since!==target.since||c.lastInput!==target.lastInput||c.title!==target.title||Date.now()>p.deadline||
    !['idle','done'].includes(c.status))throw Error('occupied')
 p.started=Date.now()
 if(c.id.startsWith('t:')){
  const dir=process.env.HUB_DIR
  return exec(process.execPath,[path.join(dir,'ccd.js'),'send',c.id,task],
   {cwd:dir,windowsHide:true,maxBuffer:256000})
 }
 return channel({op:'send',id:c.id,revision,settingsRevision,deliveryId,text:task})
}
