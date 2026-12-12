const tidy=s=>s.toLowerCase().replace(/[^a-z가-힣0-9]/g,'')
const num=words=>({일:1,한:1,첫:1,이:2,두:2,삼:3,세:3,사:4,네:4,오:5,다섯:5})[words]||Number(words)
export function shortcut(text,choices=[]){
 const key=text.trim().replace(/[.?!。]+$/,'')
 if(/^(?:허브\s*)?(세션 목록|진행 중인 작업|작업 목록)$/.test(key)||
  choices.length&&(/^(다음 목록|다음|다음 세션|더 보기)$/.test(key)||
  /^(?:[1-5일한첫이두삼세사네오]|다섯)\s*번(?:째)?(?:\s*세션)?(?:(?:에|으로|한테)\s*.+(?:전달|전송|보내)(?:해|해줘|해 줘|줘| 줘|주세요|해 주세요)?)?$/.test(key)))
  return intent(key,choices)
}
export function intent(text,choices=[]){
 const s=text.trim().replace(/[.?!。]+$/,'')
 if(/^(다음|더 보기|다음 목록|다음 세션)$/.test(s)&&choices.length)return {more:true}
 const pick=s.match(/^(\d+|[일한첫이두삼세사네오]|다섯)\s*번(?:째)?(?:\s*세션)?(?:에|으로|한테|에서)?\s*(.*)$/)
 if(pick&&choices.length){
  const match=choices[num(pick[1])-1]
  return {id:match?.id||'missing',task:clean(pick[2])}
 }
 const command=s.match(/^(?:허브\s*)?(.{0,72}?)(?:세션|쎄션|세숀|터미널|작업창|작업 창)\s*(에서|에게|에다?가?|한테|으로)?\s*(.*)$/)
 if(!command&&!/(진행 중인 작업|작업 목록|작업 현황|작업 중인 항목)/.test(s))return
 const [,before='',to,after='']=command||[]
 const query=tidy((before+' '+(to?'':after)).replace(/(검색|찾아|알려|목록|진행|상태|현황|작업|보여|조회|해주세요|해줘|현재|지금|허브|띄워|열어|가져와|하는|하고|전체|중인|최근|있는|주세요|활성|줘)/g,''))
 return {query:query.length<2&&!/\d/.test(query)?'':query,
  work:/진행|작업\s*중|실행\s*중/.test(s),task:to?clean(after):''}
}
function clean(text){
 return text.replace(/\s*(?:라고|이라고)?\s*(?:전달|전송|보내)(?:해|해줘|해 줘|줘| 줘|주세요|해 주세요)?$/,'').trim()
}
export function match(items,action){
 if(action.id)return items.filter(c=>c.id===action.id)
 return items.filter(c=>{
  const q=action.query
  if(action.work&&c.status!=='work')return false
  if(!q)return true
  if(/^t?\d+$/.test(q))return c.id==='t:'+q.replace(/^t/,'')
  const name=tidy(c.title+' '+c.agent+' '+(c.folder||''))
  return name.includes(q)||q.split(/세션/).some(w=>w.length>2&&name.includes(w))
 })
}
