const {spawn,execFileSync}=require('node:child_process')
const path=require('node:path')
const fs=require('node:fs')
const {port}=require('./local.cjs')
const app=require('./app.json')
const base='http://127.0.0.1:'+port

async function ensureRunning(){
 try{
  const res=await fetch(base+'/health',{redirect:'error',signal:AbortSignal.timeout(1200)})
  const data=await res.json()
  if(res.ok&&data.app===app.id&&data.version===app.version)return
 }catch{}
 execFileSync(process.execPath,[path.join(__dirname,'launch.cjs')],{cwd:__dirname,stdio:'inherit'})
}

function findBrowser(){
 const roots=[process.env['ProgramFiles(x86)'],process.env.ProgramFiles,process.env.LOCALAPPDATA].filter(Boolean)
 const rels=[
  'Microsoft\\Edge\\Application\\msedge.exe',
  'Google\\Chrome\\Application\\chrome.exe'
 ]
 for(const rel of rels){
  for(const root of roots){
   const candidate=path.join(root,rel)
   if(fs.existsSync(candidate))return candidate
  }
 }
 return null
}

async function run(){
 await ensureRunning()
 const orb=process.argv.includes('--orb')
 const url=base+'/home.html'+(orb?'?orb=1':'')
 if(process.platform==='win32'){
  const tauriExe=path.join(__dirname,'desktop','target','release','signal-hud-desktop.exe')
  if(fs.existsSync(tauriExe)){
   const p=spawn(tauriExe,[],{detached:true,stdio:'ignore',env:{...process.env,SIGNAL_PORT:String(port)}})
   p.unref()
   return
  }
  const browser=findBrowser()
  if(browser){
   const p=spawn(browser,['--app='+url,orb?'--window-size=220,220':'--window-size=980,720'],{
    detached:true,stdio:'ignore',windowsHide:false
   })
   p.unref()
   return
  }
  const p=spawn('rundll32',['url.dll,FileProtocolHandler',url],{detached:true,stdio:'ignore'})
  p.unref()
  return
 }
 console.log('Signal HUD URL:',url)
}

run().then(()=>console.log('Signal HUD 독립 창 실행 완료')).catch(e=>{
 console.error(e.message)
 process.exitCode=1
})
