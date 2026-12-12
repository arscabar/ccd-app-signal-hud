import {createHash} from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import {codex} from './codex-prefs.mjs'
import {callHub} from './chat.mjs'

export function choices(options,cache){
 const choices=new Map()
 function add(agent,model,title,effort,mode='standard'){
  if(!/^[a-z0-9][a-z0-9.-]{0,55}$/.test(model)||!['low','medium','high','xhigh','max','ultra','auto'].includes(effort))return
  const key=createHash('sha256').update(agent+' '+model).digest('hex').slice(0,10)
  const id='ext-talk-'+key+'-'+effort+'-'+mode[0]
  const cli={codex:'Codex',claude:'Claude Code',agy:'Antigravity'}[agent]
  choices.set(id,{name:cli+' · '+title,params:[agent,model,effort,mode]})
 }
 for(const {id} of options.codex.models){
  const m=cache.find(x=>x.slug===id&&x.visibility==='list')
  if(!m||!/^gpt-[0-9.]+-[a-z]+$/.test(id))continue
  const name=id.replace(/^gpt-/,'GPT-').replace(/-([a-z])/,(_,c)=>' '+c.toUpperCase())
  for(const {effort} of m.supported_reasoning_levels){
   if(!options.codex.efforts.some(e=>e.id===effort))continue
   add('codex',id,name,effort)
   if(m.service_tiers?.some(t=>t.id==='priority'))add('codex',id,name,effort,'fast')
  }
 }
 for(const {id} of options.claude?.models||[]){
  if(!['opus','sonnet','haiku'].includes(id))continue
  for(const effort of id==='haiku'?['auto']:['low','medium','high']){
   add('claude',id,'Claude '+id[0].toUpperCase()+id.slice(1),effort)
  }
 }
 if(!options.agyDisabled)for(const {id} of options.agy?.models||[]){
  const m=id.match(/^(gemini-4-[a-z]+|claude-[a-z]+-\d+-\d+)-(low|medium|high|xhigh)$/)
  if(m)add('agy',m[1],m[1].replaceAll('-',' '),m[2])
 }
 return choices
}

export async function available(){
 const {options}=await callHub('projects/cli-options')
 const cache=path.join(codex().env.CODEX_HOME,'models_cache.json')
 return choices(options,JSON.parse(fs.readFileSync(cache,'utf8')).models)
}
