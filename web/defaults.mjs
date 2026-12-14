import {$,inform} from './icons.mjs'
import {picker} from './dialog-picker.mjs'
import {capture} from './listener.mjs'
import {selected} from './inputs.mjs'
import {transcribe} from './listen-check.mjs'
import {calibrateWake} from './evidence.mjs'
import {loadShortcuts,saveShortcuts,validShortcut} from './shortcuts.mjs'
import {loadVocab,saveVocab,validVocab} from './vocab.mjs'
import {stopSpeaking,speechSupported} from './speak.mjs'
const section=document.createElement('section')
section.className='glass'
section.id='primary'
section.innerHTML=`<h3>HUD 전용 기본 세션</h3>
<fieldset id="replySettings" disabled>
 <label>CLI<select id="cli"></select></label>
 <label>모델<select id="assistant"></select></label>
 <label>추론 성능<select id="effort"></select></label>
 <label>모드<select id="speed"></select></label>
 <p id="cost" role="status"></p>
 <button type="button" id="applyModel" disabled>대화 설정 적용</button>
</fieldset>
<label class="row">말끝 자동 전송 <input type="checkbox" id="autoTalk"></label>
<p>인식한 말을 바로 대화 모델로 보냅니다. 끄면 입력창에서 확인합니다. 다른 세션에는 “작업 전송”, 앱 실행과 일정 변경에는 “실행 승인”으로 확인합니다.</p>
<label for="wake" class="row">호출어 (선택)</label>
<input id="wake" type="text" maxlength="80" placeholder="예) 아스트라, 시그널" autocomplete="off" aria-describedby="wakeHint">
<p id="wakeHint">쉼표(,)로 비슷한 호칭을 여러 개 넣을 수 있습니다. 비워 두면 바로 대화합니다.</p>
<label class="row">비슷한 발음도 호출 <input type="checkbox" id="wakeFuzzy"></label>
<div class="wakeTrainRow">
 <button type="button" id="wakeTrain">호출어 3회 말해서 등록</button>
 <p id="wakeTrainStatus" role="status"></p>
</div>
<label for="stopWake" class="row">종료어 (선택)</label>
<input id="stopWake" type="text" maxlength="80" placeholder="예) 그만, 바이바이" autocomplete="off" aria-describedby="stopHint">
<p id="stopHint">말하면 마이크를 끕니다. 기본(“듣기 종료”, “마이크 끄기”) 외에 추가할 수 있습니다.</p>
<div class="wakeTrainRow">
 <button type="button" id="stopTrain">종료어 3회 말해서 등록</button>
 <p id="stopTrainStatus" role="status"></p>
</div>
<label class="row">연속 음성 입력 <input type="checkbox" id="hands"></label>
<p>요청을 보내면 마이크가 꺼집니다. 연속 입력 중에는 답변이나 승인 요청이 오면 다시 듣습니다. “듣기 종료”로 끌 수 있습니다.</p>
<label class="row">답변 1줄 읽어주기 <input type="checkbox" id="readAloud"></label>
<p>화면 없이 쓸 때 답변 첫 문장이나 승인 요청을 기기 음성으로 짧게 읽어 줍니다.</p>
<details class="shortcutBox"><summary>고유명사 · 발음 교정 사전</summary>
 <div class="shortcutForm">
  <input id="vcWrong" type="text" maxlength="40" placeholder="잘못 들리는 말 (2글자 이상, 예: 고덱스)">
  <input id="vcRight" type="text" maxlength="40" placeholder="바꿀 말 (예: 코덱스)">
  <button type="button" id="vcAdd">추가</button>
 </div>
 <ul id="vcList"></ul>
</details>
<details class="shortcutBox"><summary>내 음성 단축 명령</summary>
 <div class="shortcutForm">
  <input id="scTrigger" type="text" maxlength="40" placeholder="말할 문구 (예: 음악 틀어)">
  <select id="scKind" aria-label="동작 종류"><option value="url">웹 열기 (https)</option><option value="prompt">허브에 요청</option></select>
  <input id="scTarget" type="text" maxlength="300" placeholder="https://suno.com 또는 요청 문구">
  <button type="button" id="scAdd">추가</button>
 </div>
 <ul id="scList"></ul>
</details>
<details><summary>외부 서버 · API · CLI · 설치본</summary><p>등록한 서버를 선택할 수 있습니다. 외부 API나 CLI는 허브 PC에서 providers.json에 등록하세요.</p><div class="clientDownloads"><a href="./clients/signal-hud-desktop.exe" target="_blank" rel="noopener noreferrer" download>Windows 투명 HUD (.exe)</a><a href="./clients/signal-hud-android.apk" target="_blank" rel="noopener noreferrer" download>Android 오버레이 (.apk)</a><button type="button" id="copyHudUrl">연결 주소 복사</button></div><div id="tauriHubRow" hidden><button type="button" id="tauriSwitchHub">연결된 허브 주소 변경</button></div></details>`
$('prefs').querySelector('h2').textContent='HUD 설정'
$('prefs').setAttribute('aria-label','HUD 설정')
$('prefs').insertBefore(section,$('mobileControls'))
$('room').onclick=()=>$('audioPrefs').click()
for(const [id,key] of [['hands','signalHands'],['autoTalk','signalAutoTalk'],['wakeFuzzy','signalWakeFuzzy']]){
 const box=$(id)
 box.checked=localStorage[key]!=='0'
 box.onchange=()=>{localStorage[key]=Number(box.checked)}
}
{
 const ra=$('readAloud'),rt=$('readToggle'),supported=speechSupported()
 function syncRead(){
  const on=supported&&ra.checked
  localStorage.signalReadAloud=Number(on)
  if(!on)stopSpeaking()
  if(rt){
   rt.disabled=!supported
   rt.setAttribute('aria-pressed',String(on))
   const label=!supported?'이 기기에서는 음성 읽기를 지원하지 않아요':on?'답변 읽어주기 끄기':'답변 읽어주기 켜기'
   rt.setAttribute('aria-label',label)
   rt.title=label
  }
 }
 ra.disabled=!supported
 ra.checked=supported&&localStorage.signalReadAloud==='1'
 syncRead()
 ra.onchange=syncRead
 if(rt)rt.onclick=()=>{if(!supported)return;ra.checked=!ra.checked;syncRead()}
}
const wake=$('wake'),stopWake=$('stopWake')
wake.value=localStorage.signalWake||''
wake.oninput=()=>{localStorage.signalWake=wake.value.trim()}
stopWake.value=localStorage.signalStopWake||''
stopWake.oninput=()=>{localStorage.signalStopWake=stopWake.value.trim()}

function bindTrainer(btn,status,input,storageKey,label){
 let abortTrain=null
 const idleText=label+' 3회 말해서 등록'
 btn.onclick=async()=>{
  if(abortTrain){abortTrain.abort();return}
  const model=selected()
  if(!model||model==='meter'){status.textContent='먼저 음성 인식 모델을 선택하세요.';return}
  const ac=new AbortController()
  abortTrain=ac
  btn.textContent='학습 중지'
  const samples=[]
  try{
   for(let i=1;i<=3;i++){
    if(ac.signal.aborted)break
    status.textContent=`${i}/3 · ${label}를 또렷하게 말씀하세요…`
    const pcm=await new Promise((resolve,reject)=>{
     let mic
     const onAbort=()=>mic?.cancel()
     ac.signal.addEventListener('abort',onAbort,{once:true})
     mic=capture({
      endOnQuiet:()=>true,
      level(){},
      ready(){},
      phrase(){},
      done(reason,buf){
       ac.signal.removeEventListener('abort',onAbort)
       if(reason==='cancel'||ac.signal.aborted)reject(Error('cancel'))
       else resolve(buf)
      }
     })
    })
    if(!pcm)continue
    status.textContent=`${i}/3 · 인식 확인 중…`
    const {text}=await transcribe(model,pcm,ac.signal)
    if(text)samples.push(text)
   }
   if(!ac.signal.aborted){
    const {words,accepted,rejected}=calibrateWake(samples,input.value)
    if(accepted.length){
     input.value=words.join(', ')
     localStorage[storageKey]=input.value
     status.textContent=`등록 완료 (${accepted.length}건 반영`+(rejected?`, 이상치 ${rejected}건 제외`:'')+')'
    }else{
     status.textContent=`유효한 ${label}를 찾지 못했어요. 다시 시도해 주세요.`
    }
   }
  }catch(e){
   status.textContent=ac.signal.aborted?`${label} 학습을 취소했어요.`:(e?.message||`${label} 학습을 완료하지 못했어요.`)
  }finally{
   abortTrain=null
   btn.textContent=idleText
  }
 }
}
bindTrainer($('wakeTrain'),$('wakeTrainStatus'),wake,'signalWake','호출어')
bindTrainer($('stopTrain'),$('stopTrainStatus'),stopWake,'signalStopWake','종료어')
{
 const listEl=$('scList'),trig=$('scTrigger'),kind=$('scKind'),targ=$('scTarget')
 let items=loadShortcuts()
 function drawList(){
  listEl.replaceChildren()
  items.forEach((item,idx)=>{
   const li=document.createElement('li')
   const span=document.createElement('span')
   span.textContent=`${item.trigger} → ${item.kind==='url'?'[웹] ':'[요청] '}${item.target}`
   const del=document.createElement('button')
   del.type='button';del.textContent='삭제'
   del.onclick=()=>{items=saveShortcuts(items.filter((_,i)=>i!==idx));drawList()}
   li.append(span,del)
   listEl.append(li)
  })
 }
 $('scAdd').onclick=()=>{
  let target=targ.value.trim()
  if(kind.value==='url'&&target&&!/^https?:\/\//i.test(target)&&target.includes('.'))target='https://'+target
  const next={trigger:trig.value.trim(),kind:kind.value,target}
  if(!validShortcut(next)){inform('문구와 올바른 https:// 주소(또는 요청)를 입력하세요.');return}
  items=saveShortcuts([...items,next])
  trig.value='';targ.value=''
  drawList()
  inform('단축 명령을 저장했습니다.')
 }
 drawList()
}
{
 const listEl=$('vcList'),wrong=$('vcWrong'),right=$('vcRight')
 let items=loadVocab()
 function drawVocab(){
  listEl.replaceChildren()
  items.forEach((item,idx)=>{
   const li=document.createElement('li')
   const span=document.createElement('span')
   span.textContent=`${item.wrong} → ${item.right}`
   const del=document.createElement('button')
   del.type='button';del.textContent='삭제'
   del.onclick=()=>{items=saveVocab(items.filter((_,i)=>i!==idx));drawVocab()}
   li.append(span,del)
   listEl.append(li)
  })
 }
 $('vcAdd').onclick=()=>{
  const next={wrong:wrong.value.trim(),right:right.value.trim()}
  if(!validVocab(next)){inform('잘못 들리는 말은 2글자 이상, 바꿀 말은 다르게 입력하세요.');return}
  items=saveVocab([...items,next])
  wrong.value='';right.value=''
  drawVocab()
  inform('교정 사전을 저장했습니다.')
 }
 drawVocab()
}
{
 const copyBtn=$('copyHudUrl')
 if(copyBtn){
  copyBtn.onclick=async()=>{
   const url=new URL('./home.html?orb=1',location.href).href
   try{
    await navigator.clipboard.writeText(url)
    inform('연결 주소를 복사했습니다: '+url)
   }catch{
    prompt('아래 주소를 복사해 앱에 붙여넣으세요.',url)
   }
  }
 }
 const tauriInvoke=window.__TAURI_INTERNALS__?.invoke||window.__TAURI__?.core?.invoke
 const row=$('tauriHubRow'),btn=$('tauriSwitchHub')
 if(tauriInvoke&&row&&btn){
  row.hidden=false
  btn.onclick=()=>tauriInvoke('open_connect_setup').catch(()=>{})
 }
}
export function defaults(room,act){
 $('replySettings').disabled=false
 picker(room,act)
}
