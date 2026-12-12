import {totalLimit} from './layer-data.mjs'
import {initial,validate} from './theme.mjs'
import {inform,$} from './icons.mjs'
import {download,pick} from './files.mjs'
export const app={id:'work',theme:initial(),dirty:false}
export async function api(path,put){
 const options={headers:{'x-signal':'1'}}
 if(put){
  options.method='PUT'
  options.headers['content-type']='application/json'
  options.body=JSON.stringify(put)
  if(new Blob([options.body]).size>totalLimit)throw Error('테마가 40MB를 초과했어요. 파일 크기를 줄여 주세요.')
 }
 const res=await fetch('./'+path,options)
 if(!res.ok)throw Error(res.status===409?'다른 기기에서 설정이 변경됐어요. 내보낸 뒤 새로고침하세요.':'서버에 연결할 수 없어요.')
 return res.json()
}
let rev,edits=0,busy=false
function dirty(flag){
 app.dirty=flag
 $('save').disabled=!flag||busy||!rev
 $('record').textContent=flag?'저장 전 변경 사항이 있어요.':'저장된 테마 사용 중'
 $('record').classList.toggle('dirty',flag)
}
export function changed(){
 edits++
 dirty(true)
}
export function bindStorage(render,prepare){
 async function load(){
  if(app.dirty&&rev||busy)return
  try{
   const before=edits
   if(rev&&(await api('rev')).rev===rev)return
   const data=await api('theme')
   if(!rev&&app.dirty){rev=data.rev;dirty(true);return}
   if(app.dirty||busy||before!==edits)return
   app.theme=validate(data)
   rev=data.rev
   render()
   dirty(false)
  }catch{
   if(!app.dirty)$('record').textContent='설정을 읽지 못했어요. 연결을 다시 확인합니다.'
  }
 }
 $('save').onclick=async()=>{
  const seq=edits
  busy=true
  $('save').disabled=true
  try{
   const result=await api('theme',{version:1,states:app.theme,rev})
   rev=result.rev
   app.dirty=edits!==seq
   inform('테마를 이 서버에 저장했습니다.')
  }catch(e){inform(e.message)}
  finally{busy=false;dirty(app.dirty)}
 }
 $('load').onclick=()=>pick('theme',data=>{
  if(app.dirty&&!confirm('저장 전 변경 사항을 불러온 테마로 바꿀까요?'))return
  prepare()
  app.theme=data
  changed();render();inform('테마를 불러왔어요. 저장하면 다른 기기에도 적용됩니다.')
 })
 $('export').onclick=()=>download(app.theme)
 addEventListener('beforeunload',e=>{
  if(app.dirty){e.preventDefault();e.returnValue=true}
 })
 $('save').disabled=true
 setInterval(()=>{if(!document.hidden)load()},6000)
 return load()
}
