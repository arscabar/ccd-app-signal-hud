import {compact,editDistance} from './evidence.mjs'

const KEY='signalShortcuts'
export function validShortcut(item){
 if(!item||typeof item.trigger!=='string'||typeof item.target!=='string')return false
 const trigger=item.trigger.trim(),target=item.target.trim()
 if(!trigger||!target)return false
 if(item.kind==='url'){
  try{return new URL(target).protocol==='https:'}catch{return false}
 }
 return item.kind==='prompt'
}

export function loadShortcuts(){
 if(typeof localStorage==='undefined')return []
 try{
  const list=JSON.parse(localStorage[KEY]||'[]')
  return Array.isArray(list)?list.filter(validShortcut):[]
 }catch{return []}
}

export function saveShortcuts(list){
 const clean=list.filter(validShortcut).map(x=>({
  trigger:x.trigger.trim(),kind:x.kind,target:x.target.trim()
 }))
 if(typeof localStorage!=='undefined')try{localStorage[KEY]=JSON.stringify(clean)}catch{}
 return clean
}

export function matchShortcut(text,list=loadShortcuts(),fuzzy=false){
 const key=compact(text)
 if(!key)return null
 const exact=list.find(item=>compact(item.trigger)===key)
 if(exact||!fuzzy)return exact||null
 const keyJamo=key.normalize('NFD')
 for(const item of list){
  const trig=compact(item.trigger)
  if(trig.length<2)continue
  if(editDistance(key,trig)<=1||(trig.length>=3&&editDistance(keyJamo,trig.normalize('NFD'))<=2))return item
 }
 return null
}
