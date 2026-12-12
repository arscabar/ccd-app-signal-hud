import {formats,totalLimit} from './layer-data.mjs'
import {$,inform} from './icons.mjs'
import {validate} from './theme.mjs'
const accept={asset:formats,image:'image/png,image/jpeg,image/webp,image/gif',audio:'audio/mpeg,audio/wav,audio/x-wav,audio/ogg,audio/mp4',theme:'.json'}
function asData(file){
 return new Promise((resolve,reject)=>{
  const reader=new FileReader()
  reader.onload=()=>resolve(reader.result)
  reader.onerror=()=>reject(Error('파일을 열지 못했어요.'))
  reader.readAsDataURL(file)
 })
}
async function check(kind,data){
 if(kind==='asset'&&data.startsWith('data:video')){
  const video=document.createElement('video')
  video.muted=true
  await new Promise((ok,bad)=>{
   video.onloadeddata=ok;video.onerror=()=>bad(Error('재생할 수 없는 영상입니다.'))
   video.src=data
  })
 }else if(kind==='image'||kind==='asset'){
  const img=new Image()
  img.src=data
  await img.decode().catch(()=>{throw Error('이미지를 읽을 수 없어요.')})
  if(img.width*img.height>16777216)throw Error('이미지 해상도를 줄여 주세요.')
 }else{
  const sound=new Audio()
  await new Promise((resolve,reject)=>{
   sound.onloadedmetadata=resolve
   sound.onerror=()=>reject(Error('재생할 수 없는 소리 파일입니다.'))
   sound.src=data
  })
  if(!(sound.duration<=10))throw Error('효과음은 10초 이하로 선택하세요.')
 }
}
export function pick(kind,done){
 const f=$('file')
 f.accept=accept[kind]
 f.value=''
 f.onchange=async()=>{
  const item=f.files[0]
  if(!item)return
  try{
   if(kind==='theme'){
    if(item.size>totalLimit)throw Error('40MB 이하의 테마를 선택하세요.')
    const theme=validate(JSON.parse(await item.text()))
    for(const s of Object.values(theme)){
     if(s.image)await check('image',s.image)
     if(s.audio)await check('audio',s.audio)
     for(const slot of [s.under,s.over])if(slot)await check('asset',slot.src)
    }
    done(theme)
    return
   }
   if(kind==='asset'){
    if(!formats.split(',').includes(item.type)||item.size>3145728)throw Error('3MB 이하 이미지나 MP4, WebM 파일을 선택하세요.')
   }else if(!accept[kind].split(',').includes(item.type)||item.size>1048576)
    throw Error(kind==='audio'?'1MB 이하 MP3, WAV, OGG, M4A를 선택하세요.':'1MB 이하 PNG, JPG, GIF, WebP를 선택하세요.')
   const data=await asData(item)
   await check(kind,data)
   done(data)
  }catch(e){inform(e instanceof SyntaxError?'테마 JSON을 확인하세요.':e.message)}
 }
 f.click()
}
export function download(states){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify({version:1,states})],{type:'application/json'}))
 a.download='signal-hud.json'
 a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
