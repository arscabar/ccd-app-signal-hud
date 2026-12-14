// Input: https://raw.githubusercontent.com/cmusphinx/cmudict/74790861f652b15e4ac49015a90074ad62a27690/cmudict.dict
// Usage: node android/pronounce.mjs path/to/cmudict.dict
import fs from 'node:fs'
const vowel={AA:'아',AE:'애',AH:'어',AO:'오',AW:'아우',AY:'아이',EH:'에',ER:'어',EY:'에이',IH:'이',IY:'이',OW:'오',OY:'오이',UH:'우',UW:'우'}
const lead={B:7,CH:14,D:3,DH:3,F:17,G:0,HH:18,JH:12,K:15,L:5,M:6,N:2,P:17,R:5,S:9,SH:9,T:16,TH:9,V:7,W:11,Y:11,Z:12,ZH:12}
const tail={L:8,M:16,N:4,NG:21,K:1,P:17,T:19}
function sound(seq){
 let out='',onset=11
 for(let i=0;i<seq.length;i++){
  const c=seq[i],next=seq[i+1]
  if(vowel[c]){
   let v=c==='AH'&&!next?'아':vowel[c]
   if(seq[i-1]==='Y')v=({아:'야',어:'여',우:'유',오:'요'})[v]||v
   if(seq[i-1]==='W')v=({아:'와',어:'워',이:'위',에:'웨'})[v]||v
   out+=String.fromCharCode(v.charCodeAt(0)+(onset-11)*588)+v.slice(1)
   onset=11
  }else if(c==='R'&&!vowel[next]&&out)continue
  else if(vowel[next]||next==='Y'||next==='W'){
   if(c!=='Y'&&c!=='W')onset=lead[c]
  }else if(out&&tail[c]&&(vowel[seq[i-1]])&&(!next||!['K','P','T'].includes(c))){
   out=out.slice(0,-1)+String.fromCharCode(out.charCodeAt(out.length-1)+tail[c])
  }else if(c in lead)out+=String.fromCharCode('으'.charCodeAt(0)+(lead[c]-11)*588)
 }
 return out
}
const map=Object.create(null)
for(const line of fs.readFileSync(process.argv[2],'utf8').split(/\r?\n/)){
 const [key,...phones]=line.split('#')[0].trim().replace(/[012]/g,'').split(/\s+/)
 if(/^[a-z]{2,}$/.test(key)&&phones.length)map[key]=sound(phones)
}
Object.assign(map,{goodbye:'굿바이',hello:'헬로',alexa:'알렉사',byebye:'바이바이',jarvis:'자비스',stop:'스톱',computer:'컴퓨터',signal:'시그널'})
fs.writeFileSync(new URL('./app/src/main/assets/pronounce.mjs',import.meta.url),'// CMUdict derived. See CMUdict-LICENSE.txt\nexport default '+JSON.stringify(map)+'\n')
