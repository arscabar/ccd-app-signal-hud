import {callHub} from './chat.mjs'
import {lookup} from './workspace.mjs'

export async function apps(){
 return (await callHub('apps')).apps.map(({id,name,status,actions})=>({id,name,status,
  actions:actions.map(({id,label})=>({id,label}))}))
}
export async function schedules(){
 return (await callHub('schedules')).items.map(({id,name,state,nextRunAt,revision})=>({id,name,state,nextRunAt,revision}))
}
export async function query(args){
 const [op,id,est]=args
 switch(op){
 case 'apps':{
  const items=await apps()
  return {count:items.length,apps:items}
 }
 case 'app-data':case 'app-runs':{
  if(!(await apps()).some(a=>a.id===id))throw Error('target')
  const url='apps/'+encodeURIComponent(id)
  if(op==='app-data')return callHub(url+'/data?file=latest&limit=15')
  return (await callHub(url+'/runs')).runs.slice(0,6).map(({runId,status,actionId,endedAt})=>({runId,status,actionId,endedAt}))
 }
 case 'gpu':{
  const {gpus,active,waiting}=await callHub('gpu')
  return {count:gpus.length,active:active.length,waiting:waiting.length,
   gpus:gpus.map(({key,name,usedMB,totalMB,util,enabled})=>({key,name,totalMB,usedMB,util,enabled}))}
 }
 case 'gpu-plan':
  return callHub('gpu/plan?'+new URLSearchParams({mem:id,est}))
 case 'notices':return (await callHub('notices?n=10')).notices
 case 'schedules':return schedules()
 case 'runs':
  if(!(await schedules()).some(s=>s.id===id))throw Error('target')
  return (await callHub('schedules/'+encodeURIComponent(id)+'/runs?limit=6')).runs
 case 'calendar':{
  const today=new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Seoul'})
  return (await callHub('calendar')).items.filter(x=>id?x.date===id:x.date>=today)
   .sort((a,b)=>a.date.localeCompare(b.date)).slice(0,80)
   .map(({date,time,title,done,kind})=>({date,time,title,done,kind}))
 }
 case 'research':return (await callHub('research')).projects.map(({slug,status,phase,next_action})=>({slug,status,phase,next_action}))
 default:return lookup(args)
 }
}
