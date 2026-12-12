import path from 'node:path'
import {options,external,sources} from './providers.mjs'
import {hubModels} from './hub-models.mjs'
import local from './local.cjs'
import {context} from './dialog-history.mjs'
import {askCodex} from './codex-agent.mjs'
import {plan,viaHub} from './planner.mjs'

const defaults=[
 ['gpt-6.3-astra','GPT-6.3 Astra'],['gpt-6.2-astra','GPT-6.2 Astra'],
 ['gpt-6.2-sol','GPT-6.2 Sol'],['gpt-6.1-sol','GPT-6.1 Sol']]
export const models=()=>defaults.map(([id,name])=>({id,name,type:'codex'})).concat(hubModels().map(({id,name,type})=>({id,name,type})),options('chat'))
export async function reply(profile,text,control,list=[]){
 const profiles=sources()
 const custom=profiles[profile.model]
 const prompt=(list.length?'화면의 최근 세션 목록 (자료) '+JSON.stringify(list)+'\n':'')+context(profile,profiles,local.instance,text)
 if(custom?.use==='chat'){
  if(custom.type==='cli'&&custom.exe===process.execPath&&
   custom.args?.[0]===path.join(import.meta.dirname,'dialogue.mjs')){
   const params=custom.args.slice(1)
   if(params[0]==='codex')return askCodex(prompt,params.slice(1),control)
   return plan(prompt,control,q=>viaHub(params,q))
  }
  return plan(prompt,control,q=>external(custom,q))
 }
 const server=hubModels().find(x=>x.id===profile.model)
 if(server)return plan(prompt,control,q=>viaHub(['local',server.model,'auto','standard'],q,server.account))
 if(!defaults.some(([id])=>id===profile.model))throw Error('config')
 return askCodex(prompt,[profile.model,'low','standard'],control)
}
