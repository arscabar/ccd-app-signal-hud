import {createRequire} from 'node:module'
import path from 'node:path'
import {codex,argumentsFor} from './codex-prefs.mjs'
import {tool,instructions} from './operator.mjs'
import {work} from './workspace.mjs'
import {clean} from './safe-text.mjs'
import {respond} from './codex-events.mjs'

export async function askCodex(prompt,params,control){
 const {exe,env}=codex()
 const {openStdio}=createRequire(import.meta.url)(path.join(process.env.HUB_DIR,'structured-stdio.js'))
 const {args,thread,turn}=argumentsFor(...params)
 const cwd=work()
 const {promise,resolve,reject}=Promise.withResolvers()
 let answer='',timer
 const client=openStdio({cmd:exe,cwd,env,args},({id,method,params:p},reply)=>{
  if(id!=null)return respond(method,p,control,cwd).then(result=>reply({id,result}))
  if(method==='item/started'){
   const label={webSearch:'웹 검색 중',commandExecution:'작업 실행 중',fileChange:'파일 수정 중',
    agentMessage:'답변 작성 중'}[p.item.type]
   if(label)control.progress(label)
  }
  if(method==='item/completed'&&p.item.type==='agentMessage'){
   if(p.item.phase==='commentary')control.progress(clean(p.item.text).slice(0,120))
   else answer=p.item.text
  }
  if(method==='turn/completed'){
   if(p.turn.status==='completed'&&answer.trim())resolve(clean(answer))
   else reject(Error('turn'))
  }
 })
 promise.catch(()=>{})
 try{
  await client.request('initialize',{clientInfo:{name:'signal_hud',version:'0.6.0'},capabilities:{experimentalApi:true}})
  client.notify('initialized',{})
  const r=await client.request('thread/start',{...thread,cwd,dynamicTools:[tool],developerInstructions:instructions()})
  if(r.model!==thread.model)throw Error('config')
  await client.request('turn/start',{...turn,threadId:r.thread.id,
   input:[{type:'text',text:clean(prompt),text_elements:[]}]})
  timer=setTimeout(()=>reject(Error('timeout')),600000)
  return await Promise.race([promise,client.disconnected])
 }finally{clearTimeout(timer);client.close()}
}
