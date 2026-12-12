const {spawn}=require('node:child_process')
const path=require('node:path')
const fs=require('node:fs')
const {port,control}=require('./local.cjs')
const app=require('./app.json')
const base='http://127.0.0.1:'+port
async function healthy(){
 const res=await fetch(base+'/health',{redirect:'error',signal:AbortSignal.timeout(1200)})
 const data=await res.json()
 if(!res.ok||data.app!==app.id||data.version!==app.version)throw Error('포트 사용 중')
 return true
}
async function run(){
 let ready=false
 try{ready=await healthy()}catch(e){
  if(e.cause?.code!=='ECONNREFUSED')throw Error('포트에 연결된 앱을 확인하세요.')
 }
 if(process.argv[2]==='stop'){
  if(!ready)return
  const res=await fetch(base+'/stop',{method:'POST',redirect:'error',
   headers:{'x-control':fs.readFileSync(control,'utf8')}})
  if(!res.ok)throw Error('앱의 실행 정보를 확인하세요.')
  return
 }
 if(ready)return
 const p=spawn(process.execPath,[path.join(__dirname,'server.mjs')],{
   cwd:__dirname,windowsHide:true,detached:true,stdio:'ignore'})
 p.unref()
 for(let i=0;i<30;i++){
  await new Promise(resolve=>setTimeout(resolve,150))
  if(await healthy().catch(()=>false))return
  if(p.exitCode!==null)break
 }
 throw Error('Signal HUD를 시작하지 못했습니다.')
}
run().then(()=>console.log('Signal HUD 요청 처리 완료')).catch(e=>{
 console.error(e.message)
 process.exitCode=1
})
