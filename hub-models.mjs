import fs from 'node:fs'
import path from 'node:path'
import {createHash} from 'node:crypto'
export function hubModels(){
 if(!process.env.HUB_DIR)return []
 try{
  const file=path.join(process.env.HUB_DIR,'data','local-llm-servers.json')
  const servers=JSON.parse(fs.readFileSync(file,'utf8'))
  return servers.flatMap(s=>s.models.map(model=>({
    id:'hub-'+createHash('sha256').update(s.id+'|'+model).digest('hex').slice(0,20),
    name:(s.label||'Hub')+' · '+model,type:'server',account:s.id,model
  })))
 }catch{return []}
}
