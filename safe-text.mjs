import {createRequire} from 'node:module'
import path from 'node:path'
const require=createRequire(import.meta.url)
export function clean(text){
 let out=String(text)
 if(process.env.HUB_DIR){
  const {redactSecrets}=require(path.join(process.env.HUB_DIR,'ai-delegation.js'))
  out=redactSecrets(out)
 }
 return out.replace(/(?:[?&#]|\b)(?:token|key|access_token|auth|signature)=[^\s&"']+/gi,'[비공개]')
 .replace(/(?:["']?(?:password|secret|token|x-token|api[_-]?key|authorization|cookie)["']?\s*[:=]\s*["']?)[^"'\s,}]+/gi,'[비공개]')
 .replace(/\b[a-f0-9]{48,}\b/gi,'[비공개]')
 .replace(/[\x00-\x08\x0b-\x1f\u202a-\u202e\u2066-\u2069]/g,'')
}
