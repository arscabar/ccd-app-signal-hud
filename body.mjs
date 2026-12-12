const types={html:'text/html',mjs:'text/javascript',css:'text/css',svg:'image/svg+xml'}
export const reqType=name=>types[name.split('.')[1]]
export async function readBody(req,limit){
 const data=[]
 let n=0
 for await(const chunk of req){
  n+=chunk.length
  if(n>limit)throw Error('limit')
  data.push(chunk)
 }
 return Buffer.concat(data)
}
export async function json(req,limit){
 if(req.method!=='POST'||req.headers['content-type']!=='application/json')throw Error('body')
 const buf=await readBody(req,limit)
 let data
 try{data=JSON.parse(buf)}catch{throw Error('body')}
 if(!data||typeof data!=='object'||Array.isArray(data))throw Error('body')
 return data
}
