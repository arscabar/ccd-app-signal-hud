import {inform} from './icons.mjs'

export function download(el,file){
 const button=document.createElement('button')
 button.type='button'
 button.textContent=file.name+' 받기'
 button.onclick=async()=>{
  button.disabled=true
  try{
   const r=await fetch('./output',{method:'POST',headers:{'x-signal':'1','content-type':'application/json'},
    body:JSON.stringify(file)})
   if(!r.ok)throw Error()
   const {name,text}=await r.json()
   const a=document.createElement('a')
   a.download=name
   a.href=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}))
   a.click()
   setTimeout(()=>URL.revokeObjectURL(a.href),30000)
  }catch{inform('파일이 바뀌었거나 다운로드할 수 없어요.')}
  finally{button.disabled=false}
 }
 el.append(document.createElement('br'),button)
}
