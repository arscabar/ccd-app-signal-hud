import {remote} from './remote.mjs'
import {configured} from './config.mjs'

export async function ssh(command,input,config=configured()){
 if(!config)throw Error('offline')
 return remote(config,'cd '+config.dir+' && '+command,input)
}
export async function transcribe(pcm,wait,profile='base',config=configured()){
 if(!['base','mix','univa','buzz','cohere'].includes(profile)||![0,35].includes(wait))throw Error('profile')
 if(!config?.models.includes(['base','mix'].includes(profile)?'qwen':profile))throw Error('offline')
 const response=await ssh('python3 -B relay.py '+wait+' '+profile,pcm,config)
 const data=JSON.parse(response)
 if(data.profile!==profile||typeof data.text!=='string')throw Error('engine')
 return data
}
