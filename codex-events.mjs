import {execute} from './hub-tool.mjs'
import {clean} from './safe-text.mjs'

export async function respond(method,p,control,cwd){
 if(method==='item/tool/call'&&p.tool==='agent_hub'){
  const {text,success}=await execute(p.arguments?.args,control)
  return {contentItems:[{type:'inputText',text}],success}
 }
 if(method==='item/permissions/requestApproval')return {permissions:{},scope:'turn'}
 if(method==='item/commandExecution/requestApproval'){
  const cmd=p.command
  if(!p.additionalPermissions&&!p.networkApprovalContext&&p.cwd===cwd&&typeof cmd==='string'&&cmd.trim()&&
   cmd.length<2000&&clean(cmd)===cmd&&!/\.token|\.env\b|credential|stop-process|taskkill|shutdown|kill\b|ccd\.js|encodedcommand/i.test(cmd)){
   try{
    await control.approve({target:'HUD 작업 폴더에서 명령 실행',task:cmd,confirm:'실행 승인'})
    return {decision:'accept'}
   }catch{}
  }
  return {decision:'decline'}
 }
 if(method==='item/fileChange/requestApproval')return {decision:'decline'}
 throw Error('unsupported')
}
