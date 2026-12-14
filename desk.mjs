import {randomUUID} from 'node:crypto'
import {models} from './replies.mjs'
import {clear,selection,dispatch} from './dispatch.mjs'
import {controls} from './controls.mjs'
import {append,profile,save,failure} from './profile.mjs'
import {follow,ticket} from './follow.mjs'
const waiting=new Set()
let rev=randomUUID(),state='idle',run,lastClientActions=[]
const snapshot=()=>({rev,state,model:profile.model,messages:profile.messages,
 ...selection(),...run?.view(),tracking:profile.pending.length,models:models(),
 clientActions:lastClientActions})
function update(){
 rev=randomUUID()
 for(const wake of waiting)wake()
}
function finish(job,answer,waiting=false){
 if(!waiting)profile.pending=profile.pending.filter(v=>v!==job)
 append('assistant',answer,job.model)
 if(!run)state='done'
 save()
 update()
}
for(const job of profile.pending)follow(job,finish)
function track(p){
 const job=ticket(p,profile.model)
 profile.lastSession={id:job.id,title:job.title,model:job.model}
 profile.pending.push(job)
 save()
 follow(job,finish)
}
async function handle(data){
 const control=run=controls(update,track)
 try{
  const answer=await dispatch(data,profile,control)
  if(control.clientActions?.length)lastClientActions=control.clientActions
  append('assistant',control.cancelled?failure(Error('cancel')):answer,profile.model,control.files)
  state=selection().target?'wait':'done'
 }catch(e){
  clear()
  append('assistant',failure(e),profile.model,control.files)
  state='error'
 }finally{
  control.close()
  run=null
  try{save()}catch{state='error'}
  update()
 }
}
export async function channel(data,res){
 const {op,text}=data
 if(op==='home')return snapshot()
 if(op==='watch'){
  if(data.rev===rev)await new Promise(resolve=>{
   const wake=()=>{clearTimeout(t);waiting.delete(wake);res.off('close',wake);resolve()}
   const t=setTimeout(wake,19000)
   waiting.add(wake)
   res.once('close',wake)
  })
  return data.rev===rev?{unchanged:true}:snapshot()
 }
 if(data.rev!==rev)throw Error('conflict')
 if(run?.waiting&&['confirm','cancel'].includes(op)){
  run.decide(op==='confirm')
  update()
  return snapshot()
 }
 if(run)throw Error('conflict')
 if(op==='set'&&models().some(m=>m.id===data.model)){
  profile.model=data.model
  clear();save();state='idle'
 }else if(op==='cancel'){
  clear();state='idle'
 }else{
  const confirm=op==='confirm'&&selection().target
  if(!confirm&&(op!=='ask'||typeof text!=='string'||!text.trim()||text.length>3000||selection().target))throw Error('body')
  append('user',confirm?'작업 전송':text,profile.model)
  state='work'
  handle(data)
 }
 update()
 return snapshot()
}
