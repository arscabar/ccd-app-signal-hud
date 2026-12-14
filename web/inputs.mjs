import {$,inform} from './icons.mjs'
import {api} from './storage.mjs'
const model=$('model'),install=$('install'),auto=$('auto')
let data,locked=false,timer,previous
let blocked=false
export function blockMic(value){
 blocked=value
 if(data&&!locked)refresh()
 else if(value)$('microphone').disabled=true
}
export const selected=()=>model.value
export const endOnQuiet=()=>auto.checked
auto.checked=localStorage.signalQuiet!=='0'
auto.onchange=()=>localStorage.signalQuiet=Number(auto.checked)
model.onchange=()=>{
 const item=data.models.find(x=>x.id===model.value)
 if(['api','cli','gpu','auto'].includes(item?.type)&&!confirm(item.name+'에 마이크 음성을 전달할까요?')){
  model.value=previous
  return
 }
 previous=localStorage.signalModel=model.value
 refresh()
}
function refresh(){
 const meter=selected()==='meter'
 const m=data.models.find(x=>x.id===selected())
 const ok=meter||m?.ready
 $('autoLabel').hidden=$('hands').checked||meter
 auto.disabled=locked||meter||$('hands').checked
 $('hands').disabled=locked||meter
 $('autoTalk').disabled=locked||meter
 $('wake').disabled=locked||meter
 model.disabled=locked
 install.hidden=!!ok||!m?.mb
 install.disabled=locked||!!data.installing
 install.textContent=data.installing?'설치 중…':'허브 PC에 설치 · '+m?.mb+' MB'
 const mode=m&&{
  'ext-baekdu-buzz':'한국어 추천','ext-baekdu-cohere':'빠른 한국어','ext-baekdu-mix':'한영 혼합 추천','ext-baekdu-univa':'한국어 특화'
 }[m.id]
 $('compute').textContent=meter?'기기 내':mode?'GPU':m?.type?.toUpperCase()||'CPU'
 const labels={auto:'GPU 우선 · 실패 시 설치된 로컬 모델',gpu:'원격 GPU · 한국어',api:'외부 API로 음성 전송',cli:'등록한 CLI로 음성 전달'}
 $('availability').textContent=meter?'이 기기에서 파형만 표시':mode?'원격 GPU · '+mode:ok?labels[m.type]||'로컬 인식 · 한국어':
  data.failed===selected()?'설치를 확인하세요.':'처음 한 번만 설치하세요.'
 if(!locked){
  $('microphone').disabled=blocked||!ok
  if(blocked){$('hint').textContent='마이크 꺼짐 · 대화 상태 확인 중';return}
  $('hint').textContent=meter?'음성을 전송하거나 저장하지 않아요.':
   !ok?'음성 설정에서 모델을 설치하세요.':m.name+($('autoTalk').checked?' · 바로 대화':' · 확인 후 전송')
 }
}
export function lock(value){
 locked=value
 refresh()
}
export async function devices(){
 clearTimeout(timer)
 try{data=await api('models')}
 catch{data={models:[]};inform('인식 서버에 연결할 수 없어요.')}
 const id=previous||localStorage.signalModel||'auto'
 model.replaceChildren(...data.models.map(m=>new Option(m.name,m.id)),new Option('파형만 표시','meter'))
 const has=id=>data.models.some(m=>m.id===id)
 previous=model.value=has(id)||id==='meter'?id:has('sense')?'sense':'meter'
 refresh()
 $('hands').addEventListener('change',refresh)
 $('autoTalk').addEventListener('change',refresh)
 if(data.installing)timer=setTimeout(devices,2500)
}
install.onclick=async()=>{
 install.disabled=true
 try{
  await fetch('./install',{method:'POST',headers:{'x-signal':'1','content-type':'application/json'},
   body:JSON.stringify({id:selected()})})
 }finally{await devices()}
}
