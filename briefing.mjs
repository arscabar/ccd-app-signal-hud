import {jobs} from './jobs.mjs'
import {query} from './hub-queries.mjs'

const compact=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'')
function jamoDist(a,b){
 const x=a.normalize('NFD'),y=b.normalize('NFD')
 const m=x.length,n=y.length
 const dp=Array.from({length:n+1},(_,j)=>j)
 for(let i=1;i<=m;i++){
  let prev=dp[0];dp[0]=i
  for(let j=1;j<=n;j++){
   const tmp=dp[j]
   dp[j]=x[i-1]===y[j-1]?prev:1+Math.min(prev,dp[j],dp[j-1])
   prev=tmp
  }
 }
 return dp[n]
}

export function isBriefingRequest(text){
 const s=String(text||'').trim().replace(/[.?!。]+$/,'')
 if(/^(?:오늘\s*)?브리핑(?:\s*(?:해줘|해 줘|부탁해|부탁|알려줘|보여줘))?$/.test(s))return true
 const core=compact(s.replace(/(?:오늘|지금|해줘|부탁해|부탁|알려줘|보여줘)/g,''))
 return core.length>=2&&core.length<=5&&jamoDist(core,'브리핑')<=3
}

export function formatBriefing({sessions=[],calendar=[],gpu=null}){
 const lines=[]
 const working=sessions.filter(s=>s.status==='work')
 const waiting=sessions.filter(s=>s.status==='wait')
 lines.push(`세션: 전체 ${sessions.length}개 · 작업 중 ${working.length}개 · 입력 대기 ${waiting.length}개`)

 const pendingCal=calendar.filter(c=>!c.done)
 if(pendingCal.length){
  const top=pendingCal.slice(0,3).map(c=>(c.time?c.time+' ':'')+c.title).join(', ')
  lines.push(`오늘 일정·할 일: ${pendingCal.length}건 (${top}${pendingCal.length>3?' 외':''})`)
 }else{
  lines.push('오늘 일정·할 일: 남은 항목 없음')
 }

 if(gpu){
  lines.push(`GPU: 전체 ${gpu.count}개 · 실행 중 ${gpu.active}건 · 대기 ${gpu.waiting}건`)
 }
 return lines.join('\n')
}

export async function buildBriefing(){
 const today=new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Seoul'})
 const [sessRes,calRes,gpuRes]=await Promise.allSettled([
  jobs(),
  query(['calendar',today]),
  query(['gpu'])
 ])
 return formatBriefing({
  sessions:sessRes.status==='fulfilled'?sessRes.value:[],
  calendar:calRes.status==='fulfilled'?calRes.value:[],
  gpu:gpuRes.status==='fulfilled'?gpuRes.value:null
 })
}
