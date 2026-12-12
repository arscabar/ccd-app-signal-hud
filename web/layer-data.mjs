export const points=()=>Array.from({length:64},(_,i)=>Math.round(
 60*Math.sin(i*Math.PI/8)*(1+Math.cos(i*Math.PI/16)*.5)))
export const defaults=()=>({
 wave:{on:false,style:'line',shape:points(),height:46,speed:55,y:50},
 under:null,over:null
})
export const formats='image/png,image/jpeg,image/gif,image/webp,video/webm,video/mp4'
export const totalLimit=40000000
function valid(pass){if(!pass)throw Error('직접 만든 효과의 형식을 확인해 주세요.')}
const range=(n,min=0,max=100)=>Number.isInteger(n)&&n>=min&&n<=max
function asset(value){
 if(value==null)return null
 const {src,x,y,size,opacity}=value
 valid(range(x)&&range(y)&&range(size,10,180)&&range(opacity))
 valid(typeof src==='string'&&src.length<=4194400&&
  /^data:(?:image\/(?:png|jpeg|webp|gif)|video\/(?:webm|mp4));base64,[A-Za-z0-9+/]+={0,2}$/.test(src))
 return {src,x,y,size,opacity}
}
export function checkLayers(s){
 const {on,style,shape,height,speed,y}=s.wave??defaults().wave
 valid(typeof on==='boolean'&&['line','bars','fill','ring'].includes(style))
 valid(Array.isArray(shape)&&shape.length===64&&shape.every(x=>range(x,-100,100)))
 valid(range(height,5)&&range(speed)&&range(y))
 return {wave:{on,style,shape,height,speed,y},under:asset(s.under),over:asset(s.over)}
}
