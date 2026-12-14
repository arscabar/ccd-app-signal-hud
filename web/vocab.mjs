const KEY='signalVocab'

export function validVocab(item){
 if(!item||typeof item.wrong!=='string'||typeof item.right!=='string')return false
 const wrong=item.wrong.trim(),right=item.right.trim()
 return wrong.length>=2&&right.length>=1&&wrong!==right
}

export function loadVocab(){
 if(typeof localStorage==='undefined')return []
 try{
  const list=JSON.parse(localStorage[KEY]||'[]')
  return Array.isArray(list)?list.filter(validVocab):[]
 }catch{return []}
}

export function saveVocab(list){
 const clean=list.filter(validVocab).map(x=>({wrong:x.wrong.trim(),right:x.right.trim()}))
 if(typeof localStorage!=='undefined')try{localStorage[KEY]=JSON.stringify(clean)}catch{}
 return clean
}

export function applyVocab(text,list=loadVocab()){
 let out=String(text||'')
 if(!out||!list.length)return out
 const sorted=[...list].filter(validVocab).sort((a,b)=>b.wrong.length-a.wrong.length)
 for(const {wrong,right} of sorted){
  const esc=wrong.trim().replace(/[.*+?^${}()|[\]\\]/g,'\\$&')
  out=out.replace(new RegExp(esc,'g'),right.trim())
 }
 return out
}
