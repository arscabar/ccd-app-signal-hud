import fs from 'node:fs'
import path from 'node:path'
import local from './local.cjs'
import {view,watch,command} from './view.mjs'

const agents=['codex','claude','cursor','agy','local']
const valid=id=>typeof id==='string'&&/^chat-[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id)
const request=(query,body)=>callHub('structured-chat?'+new URLSearchParams(query),body)
export async function callHub(route,body,timeout=25500){
 const dir=process.env.HUB_DIR
 const port=Number(process.env.CCD_PORT||process.env.ACH_HOOK_PORT||7777)
 if(!dir||!Number.isInteger(port))throw Error('offline')
 const url='http://127.0.0.1:'+port+'/api/'+route
 const auth=fs.readFileSync(path.join(dir,'.token'),'utf8').trim()
 const response=await fetch(url,{
  method:body?'POST':'GET',redirect:'error',signal:AbortSignal.timeout(timeout),
  headers:{'x-token':auth,'content-type':'application/json'},body:JSON.stringify(body)
 })
 if(!response.ok)throw Error([400,409].includes(response.status)?'conflict':'offline')
 return response.json()
}

export async function channel(data,hub=request){
 const {op,id,agent}=data
 if(op==='list'){
  const {chats}=await hub({})
  return {chats:chats.filter(c=>valid(c.id)&&agents.includes(c.agent)).slice(0,150)
   .map(({agent,id,title,status})=>({agent,id,title:title?.slice(0,90),status}))}
 }
 if(['accounts','create'].includes(op)&&agents.includes(agent)){
  const {accounts}=await hub({agent})
  if(op==='accounts')return {items:accounts.map(a=>a.label||agent)}
  const a=accounts[data.index]
  if(!Number.isInteger(data.index)||!a||data.label!==(a.label||agent))throw Error('conflict')
  const cwd=path.join(local.dir,'work')
  fs.mkdirSync(cwd,{recursive:true})
  return view(await hub({},{action:'create',agent,cwd,account:a.id,group:'Signal HUD'}))
 }
 if(!valid(id))throw Error('body')
 if(op==='watch'&&data.cursor){
  const result=await hub({id,...watch(data.cursor)})
  if(!result.changed)return {unchanged:true}
  if(!result.messages?.length)return view(result,data.cursor)
 }
 if(op==='read'||op==='watch')return view(await hub({id}))
 return view(await hub({},command(data)))
}
