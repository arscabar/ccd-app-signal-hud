import {$} from './icons.mjs'
const levels={low:'Low',medium:'Medium',high:'High',xhigh:'XHigh',max:'Max',ultra:'Ultra',auto:'허브 기본'}
const names={server:'허브 서버',api:'외부 API',cli:'등록한 CLI',codex:'Codex'}
export function option({id,type,name}){
 const match=/^ext-talk-[0-9a-f]{10}-([a-z]+)-([fs])$/.exec(id)
 if(match){
  const [cli,title]=name.split(' · ')
  return {id,cli,title,level:levels[match[1]],speed:match[2]==='f'?'Fast':'일반'}
 }
 return {id,cli:names[type]||type,title:name,level:'기본',speed:'기본'}
}
export function picker(room,act){
 const all=room.models.map(option)
 const enhanced=new Set(all.filter(m=>m.cli==='Codex'&&m.level!=='기본').map(m=>m.title))
 const models=all.filter(m=>m.cli!=='Codex'||m.level!=='기본'||m.id===room.model||!enhanced.has(m.title))
 const now=models.find(m=>m.id===room.model)
 const btn=$('applyModel')
 const note=$('cost')
 const locked=room.state==='work'||!!room.target
 const fields={cli:$('cli'),title:$('assistant'),level:$('effort'),speed:$('speed')}
 const first=now||models[0]
 let chosen=first
 function draw(change){
  let list=models
  for(const [key,box] of Object.entries(fields)){
   const values=[...new Set(list.map(m=>m[key]))]
   const want=change===key?box.value:chosen[key]
   box.replaceChildren(...values.map(v=>new Option(v,v)))
   box.value=values.includes(want)?want:values[0]
   box.disabled=locked||values.length<=1
   box.onchange=()=>draw(key)
   list=list.filter(m=>m[key]===box.value)
  }
  chosen=list[0]
  btn.disabled=locked||room.model===chosen.id
  note.textContent=chosen.speed==='Fast'?'모든 기기에 적용됩니다. Fast는 사용량이 더 들 수 있습니다.':
   'PC와 모바일이 같은 대화와 모델 설정을 사용합니다.'
 }
 draw()
 btn.onclick=async()=>{
  if(btn.disabled)return
  if((chosen.cli!==now?.cli||['외부 API','등록한 CLI','허브 서버'].includes(chosen.cli))&&!confirm(chosen.cli+'의 '+chosen.title+'에 대화와 요청 처리에 필요한 허브 조회 결과를 전달할까요?'))return
  btn.disabled=true
  if(await act('set',chosen.id))$('prefs').close()
  else btn.disabled=false
 }
 $('channel').textContent=now?.title||'기본 세션'
 const summary=now?[now.cli,now.level,now.speed].join(' · '):'모델 설정을 확인하세요.'
 $('channel').title=summary
 $('profile').textContent=summary
}
