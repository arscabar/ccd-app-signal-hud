export function controls(change,track){
 let pending,closed=false,cancelled=false,activity='요청을 확인하고 있어요'
 function progress(label){
  if(!closed&&!pending&&activity!==label){activity=label;change()}
 }
 function decide(ok){
  if(!pending)throw Error('conflict')
  const {timer,resolve,reject,deadline}=pending
  clearTimeout(timer)
  pending=null
  if(!ok||Date.now()>deadline){cancelled=true;reject(Error('cancel'))}
  else resolve()
  progress(ok?'승인한 작업을 처리하고 있어요':'취소하고 있어요')
 }
 return {progress,track,decide,files:[],clientActions:[],
  get closed(){return closed},
  get waiting(){return !!pending},
  get cancelled(){return cancelled},
  view:()=>pending?{...pending.review,state:'wait',choices:[],more:false,activity:'승인 대기 중'}:{activity},
  approve(review){
   if(closed||pending||cancelled)throw Error('cancel')
   return new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>decide(false),90000)
    pending={review,resolve,reject,timer,deadline:Date.now()+90000}
    change()
   })
  },
  close(){closed=true;if(pending)decide(false)}
 }
}
