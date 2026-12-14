import {randomUUID} from 'node:crypto'
import {clean} from './safe-text.mjs'

const aliases=new Map([
 ['suno',{url:'https://suno.com/',label:'Suno AI'}],
 ['suno ai',{url:'https://suno.com/',label:'Suno AI'}],
 ['수노',{url:'https://suno.com/',label:'Suno AI'}],
 ['수노 ai',{url:'https://suno.com/',label:'Suno AI'}],
 ['youtube',{url:'https://www.youtube.com/',label:'YouTube'}],
 ['유튜브',{url:'https://www.youtube.com/',label:'YouTube'}],
 ['chatgpt',{url:'https://chatgpt.com/',label:'ChatGPT'}],
 ['github',{url:'https://github.com/',label:'GitHub'}],
 ['naver',{url:'https://www.naver.com/',label:'네이버'}],
 ['네이버',{url:'https://www.naver.com/',label:'네이버'}],
 ['google',{url:'https://www.google.com/',label:'Google'}],
 ['구글',{url:'https://www.google.com/',label:'Google'}]
])

export function resolveClientAction(op,target){
 const raw=clean(String(target||'')).trim()
 if(op==='hud'){
  if(raw!=='orb'&&raw!=='full')throw Error('invalid')
  return {id:randomUUID(),type:'orb',value:raw==='orb'}
 }
 if(op==='open'){
  const hit=aliases.get(raw.toLowerCase())
  if(hit)return {id:randomUUID(),type:'open_url',url:hit.url,label:hit.label}
  let parsed
  try{parsed=new URL(raw)}catch{throw Error('invalid')}
  if(parsed.protocol!=='https:')throw Error('invalid')
  return {id:randomUUID(),type:'open_url',url:parsed.href,label:parsed.hostname}
 }
 throw Error('invalid')
}

export function shortcutClientAction(text){
 const s=String(text||'').trim().replace(/[.?!。]+$/,'')
 if(/^(?:동그라미(?:로)?|작게|미니(?:\s*모드)?|접어|접기)(?:\s*(?:해|해줘|해 줘|줘|줄여|줄여줘|만들어|만들어줘))?$/.test(s))
  return resolveClientAction('hud','orb')
 if(/^(?:크게|큰\s*화면(?:으로)?|전체(?:\s*화면)?|펼쳐|펼치기)(?:\s*(?:와|와줘|해|해줘|해 줘|열어|열어줘|보여줘))?$/.test(s))
  return resolveClientAction('hud','full')
 const suno=s.match(/^(?:suno(?:\s*ai)?|수노(?:\s*ai)?)\s*(?:를|을)?\s*(?:켜|열어|띄워|실행)(?:줘| 줘|해줘| 주세요)?$/i)
 if(suno)return resolveClientAction('open','suno')
 return null
}
