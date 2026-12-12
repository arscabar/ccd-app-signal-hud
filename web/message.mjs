export function message(el,text,role){
 if(role!=='assistant'){el.textContent=text;return}
 const pattern=/\[([^\]\n]{1,150})\]\((https:\/\/[^\s()]+)\)|\*\*([^*\n]+)\*\*/g
 let start=0
 for(const match of text.matchAll(pattern)){
  const [,label,url,bold]=match
  el.append(text.slice(start,match.index))
  const part=document.createElement(bold?'strong':'a')
  if(url){
   try{
    const link=new URL(url)
    if(link.protocol!=='https:'||link.username||link.password)throw Error()
    part.href=link.href
    part.title=link.hostname
    part.target='_blank'
    part.rel='noopener noreferrer'
   }catch{part.removeAttribute('href')}
  }
  part.textContent=bold||label
  el.append(part)
  start=match.index+match[0].length
 }
 el.append(text.slice(start))
}
