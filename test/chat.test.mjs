import test from 'node:test'
import assert from 'node:assert/strict'
import {channel} from '../chat.mjs'
import {view} from '../view.mjs'

const id='chat-12345678-abcd-abcd-1234-123412341234'
const room={id,title:'demo',agent:'codex',status:'working',revision:2,
 messages:[{role:'user',text:'hello'},{role:'assistant',text:'hello',extra:'private'}],
 partial:'안녕',cwd:'private',account:'private'}

test('only permitted fields are returned',async()=>{
 const list=await channel({op:'list'},()=>({chats:[room]}))
 assert.equal(list.chats.length,1)
 const read=await channel({id,op:'read'},()=>room)
 assert.equal(read.cursor.offset,2)
 assert.equal(read.messages.length,2)
 const v=view({...room,prompt:{id:'p1',title:'private',secret:true,buttons:[{value:'private'}]}})
 assert.ok(!JSON.stringify([list,read,v]).includes('private'))
 assert.deepEqual(v.prompt.buttons,[])
})
test('streaming changes, no spurious send, strict delivery',async()=>{
 const cursor=view(room).cursor
 const read=await channel({op:'watch',id,cursor},query=>{
  assert.equal(query.offset,2)
  return {...room,changed:true,partialFrom:2,partial:'하세요',messages:[]}
 })
 assert.equal(read.cursor.offset,5)
 assert.equal(read.messages,undefined)
 let sent
 const post={id,op:'send',text:'check',revision:2,settingsRevision:0,deliveryId:'12345678-abcd-abcd-1234-123412341234'}
 await channel({...post,cwd:'private',account:'private',action:'stop'},(_,body)=>{
  sent=body
  return room
 })
 assert.equal(sent.action,'send')
 assert.ok(!JSON.stringify(sent).includes('private'))
 for(const wrong of [{id:'../x'},{op:'stop'},{deliveryId:'bad'},{text:''},{revision:-0.3}]){
  await assert.rejects(channel({...post,...wrong},()=>assert.fail()),/body/)
 }
})
