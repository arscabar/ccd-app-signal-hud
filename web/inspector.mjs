import {icon,$} from './icons.mjs'
import {colors,effects,tones} from './theme.mjs'
const options=list=>Object.entries(list).map(([value,label])=>'<option value="'+value+'">'+label+'</option>').join('')
const tile=(id,label,svg)=>'<button data-layout="'+id+'">'+icon(svg)+label+'</button>'
const swatch=color=>'<button class="swatch" data-color="'+color+'" title="'+color+'" aria-label="색상 '+color+'" style="--swatch:'+color+'">'+icon('check')+'</button>'
$('settings').innerHTML=[
 '<div class="row title"><h1 id="selected"></h1><button id="reset">'+icon('replay')+'초기화</button></div>',
 '<div class="field"><div class="label">화면 스타일</div><div class="row tiles">',
 tile('bot','캐릭터','bot'),tile('bars','파형','voice'),tile('sign','심볼','sign'),'</div>',
 '<div class="row upload"><button id="image">'+icon('photo')+'<span>내 이미지 사용</span></button>',
 '<button id="clearImage" title="내 이미지 제거" aria-label="내 이미지 제거" hidden>'+icon('x')+'</button></div></div>',
 '<div class="field"><label for="text">표시 문구</label><input id="text" maxlength="60" placeholder="표시할 문구를 입력하세요"></div>',
 '<div class="field"><div class="label">강조색 <span id="hex"></span></div><div class="row colors">',
 colors.map(swatch).join(''),'<input type="color" id="custom" title="직접 선택" aria-label="강조색 직접 선택"></div></div>',
 '<div class="field"><label for="fx">화면 효과</label><div class="row"><select id="fx">'+options(effects)+'</select><button id="customize">'+icon('voice')+'내 효과</button></div></div>',
 '<div class="field"><label for="tone">효과음</label><div class="row sound"><select id="tone">'+options(tones)+'<option id="customAudio" value="file" hidden>내 소리</option></select>',
 '<button id="listen" title="효과음 듣기" aria-label="효과음 듣기">'+icon('play')+'</button>',
 '<button id="audio" title="내 소리 추가" aria-label="내 소리 추가">'+icon('load')+'</button></div>',
 '<div class="row volume">'+icon('sound')+'<input type="range" id="level" aria-label="효과음 크기" min="0" max="100"><output id="percent" for="level"></output></div></div>'
].join('')
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon))
