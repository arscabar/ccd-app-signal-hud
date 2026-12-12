import {readBody} from './body.mjs'
import {conversation} from './dialog-history.mjs'
import {askCodex} from './codex-agent.mjs'
import {plan,viaHub} from './planner.mjs'

async function answer(){
 const params=process.argv.slice(2)
 const prompt=conversation((await readBody(process.stdin,32000)).toString('utf8'),params)
 const control={progress(){},approve(){throw Error('cancel')}}
 if(params[0]==='codex')return askCodex(prompt,params.slice(1),control)
 return plan(prompt,control,q=>viaHub(params,q))
}
answer().then(text=>process.stdout.write(text.trim())).catch(()=>{process.exitCode=1})
