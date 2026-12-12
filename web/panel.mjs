import {icon,$} from './icons.mjs'
export const sliders={y:'세로',x:'가로',size:'크기',opacity:'불투명도',speed:'속도',height:'높이'}
function slide(slot,key,min=0,max=100){
 return '<label class="slider">'+sliders[key]+'<input type="range" data-part="'+slot+'" data-prop="'+key+'" min="'+min+'" max="'+max+'"><output></output></label>'
}
function layer(slot,name){
 return '<section class="media"><div class="row"><b>'+name+'</b><button id="'+slot+'Add">'+icon('load')+'파일 선택</button><button title="'+name+' 삭제" aria-label="'+name+' 삭제" id="'+slot+'Del">'+icon('x')+'</button></div>'+
 '<div id="'+slot+'Fields">'+slide(slot,'x')+slide(slot,'y')+slide(slot,'size',10,180)+slide(slot,'opacity')+'</div></section>'
}
$('layers').innerHTML=[
 '<div class="row title"><h1>내 효과</h1><button id="back">'+icon('check')+'편집 완료</button></div>',
 '<section class="waveBox">',
 '<div class="row subhead"><b>파형 그리기</b><label>파형 표시 <input type="checkbox" id="showWave"></label></div>',
 '<svg id="pad" role="slider" tabindex="0" aria-label="파형 그리기, 좌우로 점 선택, 위아래로 높이 조절" aria-valuemin="-100" aria-valuemax="100" viewBox="0 0 480 160" preserveAspectRatio="none">',
 '<path stroke="#8c939b" stroke-dasharray="6" d="M0 80H480"/><polyline id="trace" stroke="currentColor" fill="none" stroke-width="3"/>',
 '<circle id="handle" r="7" fill="currentColor"/></svg>',
 '<div class="row padHelp"><span>드래그해서 그리기</span><button id="flat">지우기</button><button id="origin">원래 파형</button></div>',
 '<button id="fromAudio" title="1MB 이하, 10초 이하의 오디오 파일">'+icon('voice')+'소리 파일에서 파형 가져오기</button>',
 '<div class="row waveStyles"><button data-style="line">선</button><button data-style="bars">막대</button><button data-style="fill">채우기</button><button data-style="ring">원형</button></div>',
 slide('wave','height',5),slide('wave','speed'),slide('wave','y'),'</section>',
 layer('under','배경 효과'),layer('over','전경 효과'),
 '<small>PNG · JPG · GIF · WebP · WebM · MP4<br>효과당 최대 3MB, 영상은 무음으로 반복합니다.</small>'
].join('')
