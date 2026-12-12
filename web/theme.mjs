import {defaults,checkLayers} from './layer-data.mjs'
export const colors=['#c2f578','#67e4e3','#83adff','#ba9aff','#ff90b6','#ff826b','#ffca6c']
export const states={
 idle:['대기','moon',2,'breathe','none','무엇을 도와드릴까요?'],
 listen:['듣는 중','mic',1,'wave','ping','듣고 있어요. 말씀해 주세요.'],
 work:['작업 중','cpu',0,'orbit','tick','요청하신 작업을 진행하고 있어요.'],
 wait:['확인 필요','question',6,'wave','bell','확인할 내용이 있어요.'],
 talk:['응답 중','voice',3,'breathe','none','답변을 전하고 있어요.'],
 done:['완료','check',1,'star','rise','작업을 마쳤어요.'],
 error:['오류','alert',5,'scan','down','작업 중 문제가 생겼어요.']
}
export const effects={orbit:'궤도 회전',wave:'파동',breathe:'숨쉬기',star:'별빛',scan:'스캔',none:'없음'}
export const tones={none:'없음',ping:'물방울',tick:'시동음',bell:'벨',rise:'상승음',down:'하강음'}
export function initial(){
 const theme=Object.fromEntries(Object.entries(states).map(([id,[,,c,fx,tone,text]])=>
  [id,{color:colors[c],layout:'bot',fx,tone,text,level:45,image:'',audio:'',...defaults()}]))
 Object.assign(theme.listen.wave,{on:true,height:22,y:85,style:'bars'})
 Object.assign(theme.talk.wave,{on:true,height:19,y:86})
 return theme
}
const image=/^data:image\/(png|jpeg|gif|webp);base64,[A-Za-z0-9+/]+={0,2}$/
const audio=/^data:audio\/(mpeg|wav|x-wav|ogg|mp4);base64,[A-Za-z0-9+/]+={0,2}$/
const media=(str,re)=>str===''||typeof str==='string'&&str.length<=1400000&&re.test(str)
export function validate(data){
 if(data?.version!==1)throw Error('지원하지 않는 테마 버전입니다.')
 const theme=initial()
 for(const key of Object.keys(states)){
  const s=data.states?.[key]
  if(!s||typeof s.color!=='string'||!/^#[\da-f]{6}$/i.test(s.color)
    ||!['bot','bars','sign'].includes(s.layout)
    ||!Object.keys(effects).includes(s.fx)||!Object.keys(tones).includes(s.tone)
    ||typeof s.text!=='string'||s.text.length>60||!Number.isInteger(s.level)||s.level<0||s.level>100
    ||!media(s.image,image)||!media(s.audio,audio))throw Error(states[key][0]+' 설정을 확인하세요.')
  Object.assign(theme[key],{color:s.color,layout:s.layout,fx:s.fx,tone:s.tone,text:s.text,level:s.level,image:s.image,audio:s.audio},checkLayers(s))
 }
 return theme
}
