import {remote} from './remote.mjs'
import {saveGpu,validate} from './config.mjs'
import {callHub} from '../chat.mjs'
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
import path from 'node:path'

const read=name=>fs.readFileSync(fileURLToPath(new URL(name,import.meta.url)),'utf8')
const files=['cohere_hud.py','model_worker.py','relay.py','runtime.py','serve.py',
 'speech_models.py','setup_gpu.py','weights.py','bootstrap.py','models.json']
async function apply(){
 const cfg=validate({key:process.env.SIGNAL_GPU,dir:process.env.SIGNAL_GPU_DIR,
  models:(process.env.SIGNAL_GPU_MODELS||'buzz').split(',').map(x=>x.trim())})
 const state=await callHub('gpu')
 const card=state.gpus.find(g=>g.key===cfg.key)
 if(!card||!card.enabled||!state.servers.some(s=>s.id===cfg.host&&s.enabled&&s.reachable))
  throw Error('허브에서 대상 GPU 상태와 원격 실행 설정을 확인하세요.')
 const install=process.argv[2]==='install'
 const payload={models:cfg.models,spec:JSON.parse(read('models.json')),
  files:install?Object.fromEntries(files.map(name=>[name,read(name)])):null}
 console.log(install?'원격 전용 폴더에 서버를 설치합니다.':'서버 파일과 모델을 확인합니다.')
 const code=read('receive.py').replaceAll("'","'\\''")
 const cmd="python3 -B -c '"+code+"' "+cfg.dir
 const out=await remote(cfg,cmd,Buffer.from(JSON.stringify(payload)),true)
 if(!out.trim().endsWith('HUD_READY'))throw Error('서버 설치 상태를 확인하세요.')
 saveGpu(cfg)
 console.log('GPU 연결 완료 · '+cfg.key+' · '+cfg.models.join(', '))
}
if(path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 apply().catch(e=>{console.error(e.message);process.exitCode=1})
}
