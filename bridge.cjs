const path=require('node:path')
const {execFile}=require('node:child_process')
const {promisify}=require('node:util')
const exec=promisify(execFile)
const label=v=>['codex','claude','agy','cursor','gemini','local'].includes(v)?v:'agent'
function summarize(snapshot){
 const list=[]
 for(const t of snapshot.terms||[]){
  if(t.exited!==null||!t.agent||!/^\d+$/.test(t.id))continue
  const waiting=t.needsInput||t.responseKind||t.startupBlock
  const status=waiting?'wait':t.turnAborted?'idle':t.status==='busy'||t.directBusy?'work':
    t.status==='failed'?'error':t.turnEndedAt&&Date.now()-t.turnEndedAt<30000?'done':'idle'
  list.push({key:'t:'+t.id,name:label(t.agent)+' · t:'+t.id,status})
 }
 for(const c of snapshot.activeApiChats||[]){
  if(!/^[\w-]{1,120}$/.test(c.sessionId))continue
  const status=({working:'work',waiting:'wait',failed:'error',done:'done'})[c.status]||'idle'
  list.push({key:'c:'+c.sessionId,name:label(c.agent)+' · '+c.sessionId.slice(-8),status})
 }
 return list
}
let recent
async function query(){
 const dir=process.env.HUB_DIR
 if(!dir)throw Error('no hub')
 const {stdout}=await exec(process.env.HUB_NODE||process.execPath,
   [path.join(dir,'ccd.js'),'ls','--json'],{cwd:dir,windowsHide:true,maxBuffer:8388608})
 return summarize(JSON.parse(stdout))
}
function sessions(){
 if(!recent)recent=query().finally(()=>setTimeout(()=>{recent=null},3000).unref())
 return recent
}
module.exports={sessions,summarize}
