import {createRequire} from 'node:module'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
const require=createRequire(import.meta.url)
export function accountId(agent){
 const file=path.join(process.env.HUB_DIR,'data','ai-delegation.json')
 if(!fs.existsSync(file))return
 const id=JSON.parse(fs.readFileSync(file,'utf8')).accounts?.[agent]
 if(id&&id!=='default'&&id!=='__cli__:'+agent)return id
}
export function codex(){
 const hub=process.env.HUB_DIR
 const {codexExe,accounts,MAIN}=require(path.join(hub,'codex-accounts.js'))
 const cfg=require(path.join(hub,'config.json'))
 const id=accountId('codex')
 const exe=codexExe(cfg.codex)
 if(!path.isAbsolute(exe)||/\.cmd$/i.test(exe))throw Error('cli')
 const local=path.resolve(hub,'../ai-usage')
 const usage=process.env.CCD_USAGE_DIR||(cfg.usageDir&&path.resolve(hub,cfg.usageDir))||
  (fs.existsSync(local)?local:path.join(os.homedir(),'ai-usage-dashboard'))
 const account=id&&accounts(usage).find(a=>a.id===id)
 if(id&&!account)throw Error('account')
 const env={...process.env,CODEX_HOME:account?.home||MAIN}
 delete env.OPENAI_API_KEY
 delete env.CODEX_THREAD_ID
 return {exe,env}
}
export function argumentsFor(model,effort,mode){
 if(!/^gpt-[0-9.]+-[a-z]+$/.test(model)||!['standard','fast'].includes(mode)||
  !['low','medium','high','xhigh','max','ultra'].includes(effort))throw Error('options')
 const args=['--no-daemon','app-server','--stdio','--disable','apps','--disable','plugins',
  '--disable','multi_agent','--disable','computer_use','-c','project_doc_max_bytes=0',
  '-c','web_search="live"','-c','shell_environment_policy.inherit="core"']
 const serviceTier=mode==='fast'?'priority':null
 return {args,thread:{model,ephemeral:true,serviceTier,sandbox:'workspace-write',
  approvalPolicy:'untrusted'},turn:{effort,serviceTier}}
}
