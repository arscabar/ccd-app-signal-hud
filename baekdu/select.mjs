// The existing CLI provider passes a 16 kHz mono WAV through stdin.
import {unusable,audible} from '../web/evidence.mjs'
import {gpuSpeech} from './client.mjs'
import {readBody} from '../body.mjs'

const profile=process.argv[2]
if(!['mix','univa','buzz','cohere'].includes(profile))throw Error('profile')
const input=await readBody(process.stdin,960044)
try{
 if(input.length<6444||input.length%2||input.toString('ascii',0,4)!=='RIFF'||
    input.toString('ascii',8,16)!=='WAVEfmt '||input.readUInt32LE(16)!==16||
    input.readUInt16LE(20)!==1||input.readUInt16LE(22)!==1||
    input.readUInt32LE(24)!==16000||input.readUInt16LE(34)!==16||
    input.toString('ascii',36,40)!=='data'||input.readUInt32LE(40)!==input.length-44)
  throw Error('wav')
 const pcm=new Int16Array(input.buffer,input.byteOffset+44,(input.length-44)/2)
 if(profile!=='buzz'||audible(pcm)){
  const {text}=await gpuSpeech(input.subarray(44),profile)
  if(profile!=='buzz'||!unusable(text))process.stdout.write(text)
 }
}finally{input.fill(0)}
