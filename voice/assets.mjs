import path from 'node:path'
import os from 'node:os'
import fs from 'node:fs'

const dir=path.join(os.homedir(),'.signal-hud','voice','turn-v1')
const files=['silero.onnx','ort.wasm.min.mjs','ort-wasm-simd-threaded.mjs','ort-wasm-simd-threaded.wasm']
export function installed(){
 return [...files,'turn.onnx'].every(name=>fs.existsSync(path.join(dir,name)))
}
export function serveAsset(name,req,res){
 if(!files.includes(name)||req.method!=='GET')return false
 const mime=name.endsWith('.wasm')?'application/wasm':name.endsWith('.mjs')?'text/javascript':'application/octet-stream'
 const stream=fs.createReadStream(path.join(dir,name))
 stream.once('error',()=>{res.statusCode=404;res.end()})
 stream.once('open',()=>{
  res.writeHead(200,{'Content-Type':mime,'Cache-Control':'private, max-age=86400'})
  stream.pipe(res)
 })
 return true
}
