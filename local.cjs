const fs=require('node:fs')
const path=require('node:path')
const port=Number(process.env.SIGNAL_PORT||4796)
if(!Number.isInteger(port)||port<1024||port>65535)throw Error('앱 포트를 확인하세요.')
const home=path.join(require('node:os').homedir(),'.signal-hud')
const instance=path.join(home,String(port))
const filePort=path.join(instance,'previous-port')
const previous=fs.existsSync(filePort)?Number(fs.readFileSync(filePort,'utf8')):0
if(previous!==0&&(!Number.isInteger(previous)||previous<1024||previous>65535||previous===port))
 throw Error('이전 앱 포트를 확인하세요.')
const dir=path.join(home,String(previous||port))
const control=path.join(instance,'control')
const file=path.join(dir,'theme.json')
function read(){
 try{return fs.readFileSync(file,'utf8')}
 catch(error){if(error.code!=='ENOENT')throw error;return ''}
}
function save(data){
 const tmp=file+'.new'
 fs.writeFileSync(tmp,JSON.stringify(data),{mode:0o600})
 fs.renameSync(tmp,file)
}
module.exports={port,previous,instance,dir,control,save,read}
