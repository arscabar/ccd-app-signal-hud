const keys=['after','offset','status','phase','prompt','toolSeq','settingsRevision','queue']
export function watch(cursor){
 const out={wait:1}
 for(const k of keys){
  const v=cursor[k]
  if(!['number','string'].includes(typeof v)||String(v).length>1800)throw Error('body')
  out[k]=v
 }
 return out
}
export function view(c,previous){
 const prompt=c.prompt
 const offset=(c.partialFrom||0)+(c.partial||'').length
 const cursor={after:c.revision,offset,status:c.status,phase:c.phase||'',
  prompt:prompt?.id||'',toolSeq:c.toolSeq||0,settingsRevision:c.settingsRevision||0,
  queue:c.queue?.map(x=>x.id).join(',')||''}
 if(previous&&c.prompt===undefined)cursor.prompt=previous.prompt
 const out={id:c.id,title:c.title?.slice(0,90),agent:c.agent,cursor,
  partial:c.partial||'',partialFrom:c.partialFrom||0,toolCount:c.toolCount||0}
 if(!previous)out.messages=(c.messages||[]).slice(-40)
  .filter(m=>['assistant','user'].includes(m.role))
  .map(m=>({role:m.role,text:m.text||''}))
 if(!previous||c.prompt!==undefined){
  out.prompt=prompt?{id:prompt.id,title:prompt.secret?'Hub에서 직접 확인해 주세요.':prompt.title,
   secret:!!prompt.secret,buttons:prompt.secret?[]:(prompt.buttons||[]).map(b=>({
    label:b.label||b.text||b.value,value:b.value
   }))}:null
 }
 return out
}
export function command({op,id,text,deliveryId,revision,settingsRevision,promptId}){
 if(typeof text!=='string'||!text.trim()||text.length>10000||
    !Number.isSafeInteger(settingsRevision)||!Number.isSafeInteger(revision))throw Error('body')
 if(op==='answer'&&typeof promptId==='string'&&promptId.length<256&&promptId){
  return {id,action:'answer',promptId,value:text,settingsRevision}
 }
 if(op!=='send'||typeof deliveryId!=='string'||!/^[a-z0-9-]{16,90}$/.test(deliveryId))throw Error('body')
 return {action:'send',id,text,revision,settingsRevision,deliveryId}
}
