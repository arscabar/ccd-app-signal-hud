import {inform,$,icon} from './icons.mjs'
let context,player,nodes=[],muted=false,idle
const chords={none:[],ping:[930],tick:[349,523],bell:[784,659],rise:[523,659,784],down:[440,330,220]}
export function silence(){
 nodes.forEach(n=>n.disconnect())
 nodes=[]
 player?.pause()
 player=null
}
export function unlock(){
 if(!globalThis.AudioContext)return
 context??=new AudioContext()
 if(context.state==='suspended')context.resume().catch(()=>{})
 clearTimeout(idle)
 idle=setTimeout(()=>context.suspend().catch(()=>{}),1800)
}
export function play(s,force=false){
 silence()
 if((muted&&!force)||!s.level)return
 const level=s.level/100
 if(s.audio){
  const item=new Audio(s.audio)
  player=item
  item.volume=level
  item.play().catch(()=>{if(player===item)inform('소리를 재생할 수 없어요. 재생 버튼을 눌러 주세요.')})
  return
 }
 if(s.tone==='none')return
 if(!context&&!navigator.userActivation?.hasBeenActive)return
 unlock()
 if(!context)return
 chords[s.tone].forEach((freq,i)=>{
  const t=context.currentTime+i*.12
  const wave=context.createOscillator()
  wave.frequency.value=freq
  const gain=context.createGain()
  gain.gain.setValueAtTime(.0001,t)
  gain.gain.exponentialRampToValueAtTime(.18*level,t+.016)
  gain.gain.exponentialRampToValueAtTime(.0001,t+.42)
  wave.connect(gain).connect(context.destination)
  nodes.push(wave)
  wave.start(t);wave.stop(t+.44)
 })
}
function display(){
 const el=$('speaker')
 el.title=muted?'상태음 켜기':'상태음 끄기'
 el.setAttribute('aria-label',el.title)
 el.innerHTML=icon(muted?'mute':'sound')
}
display()
$('speaker').onclick=()=>{
 muted=!muted
 if(muted)silence()
 else unlock()
 display()
 inform(muted?'상태음을 껐습니다.':'상태음을 켰습니다.')
}
