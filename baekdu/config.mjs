import fs from 'node:fs'
import path from 'node:path'
import local from '../local.cjs'

const file=path.join(local.dir,'gpu.json')
const names={buzz:'BuzzASR 한국어',cohere:'Cohere 2 한국어',qwen:'Qwen3-ASR 한국어',univa:'UNIVA 한국어',mix:'Qwen 한영 자동'}
export function validate({key,dir,models}){
 const host=/^([a-zA-Z0-9][a-zA-Z0-9_-]{0,47}):([0-9]{1,3})$/.exec(key)
 if(!host||host[1]==='local')throw Error('원격 GPU 키를 서버ID:번호 형식으로 입력하세요.')
 if(typeof dir!=='string'||dir.length>225||!/^\/[A-Za-z0-9_.-]+(?:\/[A-Za-z0-9_.-]+)+$/.test(dir)||
  dir.split('/').some(x=>x==='.'||x==='..'))throw Error('서버 전용 폴더의 절대 경로를 입력하세요. 공백은 제외하세요.')
 if(!Array.isArray(models)||!models.length||models.some(id=>!['buzz','cohere','qwen','univa'].includes(id)))
  throw Error('모델 목록을 확인하세요. buzz, cohere, qwen, univa 중 선택하세요.')
 return {key,dir,models:[...new Set(models)],host:host[1]}
}
export function configured(){
 if(fs.existsSync(file))return validate(JSON.parse(fs.readFileSync(file,'utf8')))
}
export function saveGpu(options){
 fs.mkdirSync(local.dir,{recursive:true,mode:0o700})
 const tmp=file+'.'+process.pid
 fs.writeFileSync(tmp,JSON.stringify(validate(options)),{flag:'wx',mode:0o600})
 fs.renameSync(tmp,file)
}
export function choices(config){
 if(!config)return []
 const {key,models}=config
 const items=models.includes('qwen')?[...models,'mix']:models
 return items.map(model=>({
  id:model==='qwen'?'baekdu':'ext-baekdu-'+model,
  profile:model==='qwen'?'base':model,name:key+' · '+names[model],type:'gpu',ready:true}))
}
