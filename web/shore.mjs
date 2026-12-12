export function shore(c,w,h,y,r){
 const sin=Math.sin
 for(const [j,color] of ['#65558a','#423f73','#26345f','#121f41'].entries()){
  let delta=0
  for(let x=0;x<w;x+=2){
   const t=x/w*9+j*2
   delta=delta*.95+(r()-.5)*.008
   const m=(sin(t*1.6)*.041+sin(t*3.6)*.02+sin(t*6.6)*.013+delta)
   const edge=Math.abs(x/w-.5)*2
   const top=Math.round(y-h*Math.max(.005,(.103-.031*j)+m+edge**3*.25))
   c.fillStyle=color
   c.fillRect(x,top,2,y-top)
   if(j===3&&r()>.93){
    c.fillStyle='#ffcd8f'
    c.fillRect(x,top+1,2,2)
   }
  }
 }
 const glow=['#ffdf90','#ffb586','#ff9482']
 for(let i=0;i<w/6;i++){
  const x=r()*w,height=Math.round(h*(.003+r()**3*.042))
  c.fillStyle='#15233b';c.fillRect(x,y-height,6,height)
  c.fillStyle=glow[i%3]
  if(r()<.48)c.fillRect(x+1,y-height+2,2,2)
 }
 c.save()
 c.beginPath()
 c.rect(0,y,w,h-y)
 c.clip()
 c.translate(0,y*2)
 c.scale(1,-1)
 c.drawImage(c.canvas,0,0)
 c.restore()
 const water=c.createLinearGradient(0,y,0,h)
 water.addColorStop(0,'#10224c70');water.addColorStop(1,'#020b1afc')
 c.fillStyle=water;c.fillRect(0,y,w,h-y)
 for(let i=0;i<w*1.3;i++){
  const py=y+r()*(h-y),x=r()*w
  const light=Math.abs(x/w-.66)<r()*.065
  c.fillStyle=light?'#ffbca459':r()>.5?'#7badff29':'#06152666'
  c.fillRect(x,py,r()*48,1)
 }
 for(const dir of [-1,1]){
  for(let i=0;i<95;i++){
   const x=(dir===1?w:0)-dir*r()**2*w*.27
   const size=h*(1-Math.min(1,Math.abs(x-(dir===1?w:0))/(w*.29)))*(.09+r()*.31)
   for(let a=0;a<1;a+=.012){
    c.fillStyle='#060f20'
    const bw=size*(.005+a*(.04+.10*r()))
    c.fillRect(x-bw,h-size*(1-a),bw*2,size*.024)
   }
  }
 }
}
