import {$} from './icons.mjs'
import {picker} from './dialog-picker.mjs'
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
<input id="wake" type="text" maxlength="20" placeholder="예) 아스트라" autocomplete="off" aria-describedby="wakeHint">
<p id="wakeHint">입력하면 이 말로 시작하는 문장만 대화에 보냅니다. 비워 두면 바로 대화합니다.</p>
<label class="row">연속 음성 입력 <input type="checkbox" id="hands"></label>
<p>“듣기 종료”로 마이크를 끈 뒤 음성 설정을 바꿀 수 있습니다.</p>
<details><summary>외부 서버 · API · CLI</summary><p>등록한 서버를 선택할 수 있습니다. 외부 API나 CLI는 허브 PC에서 providers.json에 등록하세요.</p></details>`
$('prefs').querySelector('h2').textContent='HUD 설정'
$('prefs').setAttribute('aria-label','HUD 설정')
$('prefs').insertBefore(section,$('mobileControls'))
$('room').onclick=()=>$('audioPrefs').click()
for(const [id,key] of [['hands','signalHands'],['autoTalk','signalAutoTalk']]){
 const box=$(id)
 box.checked=localStorage[key]!=='0'
 box.onchange=()=>{localStorage[key]=Number(box.checked)}
}
const wake=$('wake')
wake.value=localStorage.signalWake||''
wake.oninput=()=>{localStorage.signalWake=wake.value.trim()}
export function defaults(room,act){
 $('replySettings').disabled=false
 picker(room,act)
}
