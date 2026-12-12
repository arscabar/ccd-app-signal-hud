import {$,icon} from './icons.mjs'
$('instruments').innerHTML=`
<div class="glass clock">
 <span class="eyebrow">LOCAL TIME</span>
 <time id="clock">--:--:--</time><span id="today"></span>
</div>
<div id="controls" class="glass">
 <div class="sectionTitle">${icon('cpu')} 음성 인식 <small id="compute">CPU</small></div>
 <label for="model">인식 모델</label>
 <select id="model" disabled><option>확인 중</option></select>
 <p id="availability" role="status"></p>
 <button id="install" hidden></button>
 <label id="autoLabel" class="row">말이 끝나면 인식<input id="auto" type="checkbox" checked></label>
</div>
<div id="signal" class="glass">
 <div class="sectionTitle">${icon('voice')} 입력 신호 <small id="level">꺼짐</small></div>
 <canvas width="460" height="108" id="meter" aria-label="마이크 입력 레벨"></canvas>
 <p id="meterHint">마이크 대기 중</p>
</div>`
const now=()=>{
 const d=new Date()
 $('clock').textContent=d.toTimeString().slice(0,8)
 $('today').textContent=d.toLocaleDateString('ko-KR',{year:'numeric',month:'long',day:'numeric',weekday:'short'})
}
now()
setInterval(()=>{if(!document.hidden)now()},1000)
const dialog=$('prefs')
const panel=$('instruments')
$('audioPrefs').onclick=()=>{
 $('mobileControls').append($('controls'),$('signal'))
 dialog.showModal()
}
dialog.onclose=()=>panel.append($('controls'),$('signal'))
