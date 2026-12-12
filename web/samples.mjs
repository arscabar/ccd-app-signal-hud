import {pick} from './files.mjs'
import {inform} from './icons.mjs'
export function envelope(raw){
 const peaks=Array.from({length:64},(_,i)=>{
  const end=Math.floor(raw.length*(i+1)/64)
  let peak=0
  for(let j=Math.floor(raw.length*i/64);j<end;j++){
   if(Math.abs(raw[j])>Math.abs(peak))peak=raw[j]
  }
  return peak
 })
 const scale=Math.max(.00001,...peaks.map(Math.abs))
 return peaks.map(n=>Math.round(n/scale*95))
}
export function importShape(app,patch){
 const id=app.id
 pick('audio',async data=>{
  try{
   const bin=atob(data.split(',')[1])
   const raw=Uint8Array.from(bin,c=>c.charCodeAt(0))
   const ctx=new OfflineAudioContext(1,1,22050)
   const audio=await ctx.decodeAudioData(raw.buffer)
   const shape=envelope(audio.getChannelData(0))
   patch({wave:{...app.theme[id].wave,shape,on:true}},id)
   inform('소리에서 파형만 가져왔어요. 효과음은 유지됩니다.')
  }catch{inform('파형을 가져오지 못했어요. 다른 오디오 파일을 사용해 주세요.')}
 })
}
