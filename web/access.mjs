const media=()=>navigator.mediaDevices
const embedded=window.top!==window
function blocked(){
 const policy=document.permissionsPolicy||document.featurePolicy
 return policy?.allowsFeature?.('microphone')===false
}
export async function input(){
 if(!isSecureContext)throw Error('https')
 if(blocked())throw Error('policy')
 if(!media()?.getUserMedia)throw Error('unsupported')
 if(window.SignalAndroid){
  try{return await media().getUserMedia({audio:true})}
  catch(e){
   if(e.name!=='NotReadableError')throw e
   await new Promise(resolve=>setTimeout(resolve,450))
   if(document.hidden)throw e
   return media().getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}})
  }
 }
 try{
  return await media().getUserMedia({audio:{
   channelCount:1,echoCancellation:true,noiseSuppression:true
  }})
 }catch(e){
  if(['OverconstrainedError','NotSupportedError'].includes(e.name)){
   return media().getUserMedia({audio:true})
  }
  throw e
 }
}
const device=navigator.userAgent
const system=/Android/.test(device)?'Android 설정에서 사용 중인 브라우저의 마이크 권한과 기기의 마이크 액세스를 확인하세요.':
 /Windows/.test(device)?'Windows 개인정보 설정에서 마이크와 데스크톱 앱의 마이크 액세스를 확인하세요.':
 '기기 설정에서 이 브라우저의 마이크 접근을 확인하세요.'
const errors={
 https:'보안 연결이 아닙니다. HTTPS로 Hub를 열어 주세요.',
 policy:'현재 화면에서 마이크가 차단됐습니다. HUD를 별도 탭으로 여세요.',
 unsupported:'이 화면에서 마이크 입력을 지원하지 않아요. Chrome 또는 Edge로 열어 주세요.',
 NotFoundError:'마이크를 찾을 수 없습니다. 입력 장치를 확인하세요.',
 NotReadableError:'마이크를 열 수 없습니다. 통화 중이거나 다른 앱이 점유하고 있는지 확인하세요.',
 AbortError:'장치를 여는 도중 연결이 끊어졌어요. 다시 시도하세요.',
 device:'마이크 연결이 끊어졌습니다. 입력 장치를 확인하세요.',
 context:'오디오 입력을 시작할 수 없습니다. 화면을 새로 연 뒤 다시 마이크를 눌러 주세요.',
 worklet:'파형 처리기를 불러오지 못했어요. 새로고침한 뒤 다시 시도하세요.',
 locks:'이 화면에서 마이크 중복 사용을 확인할 수 없어요.',
 nodata:'마이크가 열렸지만 입력이 들어오지 않아요. 입력 장치를 확인하세요.'
}
export async function explain(reason,hint){
 if(window.SignalAndroid&&['NotReadableError','NotAllowedError','SecurityError'].includes(reason)){
  hint.textContent=reason==='NotReadableError'?
   '마이크를 시작하지 못했어요. 휴대폰의 마이크 액세스가 켜져 있는지 확인하고, 통화나 녹음을 마친 뒤 다시 눌러 주세요.':
   '설정 → 앱 → Signal HUD → 권한에서 마이크를 허용해 주세요.'
  return
 }
 let state
 try{state=(await navigator.permissions.query({name:'microphone'})).state}catch{}
 const denied=reason==='NotAllowedError'||reason==='SecurityError'
 const note=state==='granted'?'허용됨':state==='denied'?'차단됨':state==='prompt'?'확인 필요':'확인 불가'
 const message=errors[reason]||(denied?
  state==='granted'?system:'현재 Hub 주소의 사이트 권한을 확인하세요. '+system:
  '이 브라우저에서 마이크를 열 수 없어요.')
 if(!hint.isConnected)return
 const code=document.createElement('small')
 code.textContent='사이트 권한 '+note+' · '+reason
 hint.replaceChildren(message,code)
 if(embedded&&isSecureContext){
  const a=document.createElement('a')
  a.href='./'
  a.target='_blank'
  a.rel='noopener noreferrer'
  a.textContent='HUD 별도 탭에서 열기 ↗'
  hint.append(a)
 }
}
