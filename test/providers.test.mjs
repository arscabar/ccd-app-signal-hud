import test from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import {external} from '../providers.mjs'

test('chat CLI only receives message content as stdin',async()=>{
 const c={type:'cli',exe:process.execPath,args:['-e','process.stdin.pipe(process.stdout)']}
 assert.equal(await external(c,'example --test 한글'),'example --test 한글')
 await assert.rejects(external({...c,exe:'relative.exe'},'hello'),/config/)
})
test('custom server and API accept expected requests',async t=>{
 let multipart,json
 const app=http.createServer(async(req,res)=>{
  let body=''
  for await(const b of req)body+=b
  if(req.url==='/stt')multipart=body
  else json=JSON.parse(body)
  res.end(JSON.stringify({text:'안녕하세요',choices:[{message:{content:'대답'}}]}))
 })
 await new Promise(resolve=>app.listen(0,'127.0.0.1',resolve))
 t.after(()=>app.close())
 const url='http://127.0.0.1:'+app.address().port
 const c={type:'api',use:'speech',url:url+'/stt',model:'custom'}
 assert.equal(await external(c,Buffer.from('test-audio')),'안녕하세요')
 assert.match(multipart,/name="language"\s+ko/)
 assert.ok(multipart.includes('test-audio')&&multipart.includes('voice.wav'))
 assert.equal(await external({...c,use:'chat',url:url+'/chat'},'질문'),'대답')
 assert.equal(json.messages[0].content,'질문')
 await assert.rejects(external({...c,url:'http://example.invalid'},'a'),/url/)
})
