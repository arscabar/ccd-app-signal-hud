import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {validate} from '../baekdu/config.mjs'
import {gpuModels} from '../baekdu/profiles.mjs'
const gpu={key:'gpu-lab:0',dir:'/srv/signal-hud',models:['buzz','cohere','qwen','univa']}

test('dedicated GPU directory, key and model inputs are validated before connecting',()=>{
 for(const dir of ['.', '/', '/srv', '/srv/a b','/srv/../x','/srv/a;echo','/srv/x\n','/srv/$(echo)'])
  assert.throws(()=>validate({...gpu,dir}))
 for(const key of ['local:0','host','--help:1','host:0&','host:0\n'])
  assert.throws(()=>validate({...gpu,key}))
 for(const models of [[],['none'],['buzz','mix'],null])
  assert.throws(()=>validate({...gpu,models}))
 assert.equal(validate(gpu).host,'gpu-lab')
})
test('automatic selection follows the first installed model, language variants share weights',()=>{
 const all=gpuModels(validate(gpu))
 assert.equal(all[0].fallback,all[1].id)
 assert.deepEqual(all.slice(1).map(m=>m.profile),['buzz','cohere','base','univa','mix'])
 const one=gpuModels(validate({...gpu,models:['cohere','cohere']}))
 assert.equal(one.length,2)
 assert.equal(one[1].profile,'cohere')
 assert.deepEqual(gpuModels(null),[])
})
test('all downloads pin a repository revision and hash every model shard',()=>{
 const spec=JSON.parse(readFileSync(new URL('../baekdu/models.json',import.meta.url)))
 assert.deepEqual(Object.keys(spec).sort(),[...gpu.models].sort())
 for(const m of Object.values(spec)){
  assert.match(m.revision,/^[a-f0-9]{40}$/)
  const weights=m.files.filter(x=>x.endsWith('.safetensors'))
  assert.ok(weights.length)
  for(const f of weights)assert.match(m.sha256[f],/^[a-f0-9]{64}$/)
  for(const f of m.files)assert.match(f,/^(alignment_tokenizer\/)?[\w.-]+\.(txt|json|safetensors|jinja)$/)
 }
})
