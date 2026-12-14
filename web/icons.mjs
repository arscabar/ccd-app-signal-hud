const icons={
 logo:'M2 14 5 8l3 11L13 3l3 17 3-12 3 5',
 moon:'M21 14A9.5 9.5 0 0 1 10 3a9.5 9.5 0 1 0 11 11Z',
 mic:'M9 5a3 3 0 1 1 6 0v7a3 3 0 1 1-6 0zM5 10v2a7 7 0 1 0 14 0v-2 M12 19v3',
 cpu:'M5 5h14v14H5zM9 9h6v6H9zM9 2v3m6 0V2M9 22v-3m6 0v3M2 9h3m0 6H2M22 9h-3m0 6h3',
 question:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 5 2l-2 2v1m0 3v.2',
 voice:'M2 10v4m4-8v12m4-15v18m4-14v10m4-12v14m4-9v4',
 check:'M4 12l5 5L20 6',
 alert:'M10.3 4a2 2 0 0 1 3.4 0l8 14a2 2 0 0 1-1.7 3H4a2 2 0 0 1-1.7-3zM12 9v5m0 3v.2',
 bot:'M12 3v4m-1-4h2M5 7h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2m3 5v3m8-3v3',
 sign:'M12 2c1 6 4 9 10 10-6 1-9 4-10 10-1-6-4-9-10-10C8 11 11 8 12 2Z',
 play:'M6 4l14 8-14 8z',stop:'M5 5h14v14H5z',
 load:'M12 16V3M6 9l6-6 6 6M4 16v5h16v-5',
 export:'M12 3v13M6 10l6 6 6-6M4 16v5h16v-5',
 replay:'M3 4v6h6M3 10a9 9 0 1 1 1 7',
 link:'M9 8H7a5 5 0 1 0 0 10h3m5 0h2a5 5 0 1 0 0-10h-3M8 13h8',
 expand:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
 sound:'M3 9h4l6-5v16l-6-5H3zM16 8q4 4 0 8m3-11q6 7 0 14',
 mute:'M3 9h4l6-5v16l-6-5H3zM17 10l5 5m0-5-5 5',
 photo:'M3 4h18v16H3zM3 16l6-6 5 5 3-3 4 4M15 8h1',
 x:'M5 5l14 14M5 19 19 5',edit:'M4 16 17 3l4 4L8 20l-5 1zM14 6l4 4',
 mini:'M4 14h6v6M20 10h-6V4M14 10l7-7M10 14l-7 7',
 orb:'M12 12m-8 0a8 8 0 1 0 16 0a8 8 0 1 0 -16 0M12 12m-2.5 0a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0'
}
export const icon=name=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[name]+'"/></svg>'
export const $=id=>document.getElementById(id)
export function inform(text){
 clearTimeout(inform.timer)
 $('notice').textContent=text
 $('notice').hidden=false
 inform.timer=setTimeout(()=>$('notice').hidden=true,3400)
}
