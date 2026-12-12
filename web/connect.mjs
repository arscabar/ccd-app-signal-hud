import {$,icon,inform} from './icons.mjs'
import {states} from './theme.mjs'
import {api} from './storage.mjs'
import {unlock} from './sound.mjs'
export function connection(select,focus,stop){
 const btn=$('link'),dialog=$('sessions'),list=$('choices')
 let key,job
 function disconnect(){
  key=''
  clearTimeout(job)
  $('mode').textContent='미리보기'
  btn.innerHTML=icon('link')+'허브 연결'
 }
 async function follow(current,prev){
  let item
  try{item=(await api('sessions')).find(x=>x.key===current)}catch{}
  if(key!==current)return
  if(item){
   $('mode').textContent='연결됨 · '+item.name
   if(item.status!==prev)select(item.status,true)
  }else{
   $('mode').textContent='상태 확인 중 · 마지막 화면'
  }
  job=setTimeout(()=>follow(current,item?.status||prev),4500)
 }
 $('dismiss').onclick=()=>dialog.close()
 btn.onclick=async()=>{
  if(key){disconnect();return}
  stop()
  dialog.showModal()
  list.textContent='세션 목록을 불러오고 있어요.'
  try{
   const rows=await api('sessions')
   list.textContent=rows.length?'':'표시할 세션이 없습니다.'
   for(const item of rows){
    const entry=document.createElement('button')
    entry.textContent=item.name
    const status=document.createElement('span')
    status.textContent=states[item.status][0]
    entry.append(status)
    entry.onclick=()=>{
     unlock()
     dialog.close()
     focus(true)
     key=item.key
     btn.innerHTML=icon('x')+'연결 해제'
     $('mode').textContent='연결됨 · '+item.name
     select(item.status,false)
     follow(key,item.status)
     inform('허브 상태를 읽고 있어요. 대화 내용은 가져오지 않습니다.')
    }
    list.append(entry)
   }
  }catch{list.textContent='허브에 연결할 수 없어요. 허브 실행 상태와 앱의 HUB_DIR 설정을 확인하세요.'}
 }
 return disconnect
}
