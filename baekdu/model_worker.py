"""One model runtime per queue worker. The parent waits for exit before switching."""
import json, os, struct, sys

if sys.argv[1]=='cohere':
    sys.path.insert(0,os.path.abspath('cohere-lib'))

import torch
import numpy as np

if not os.getenv('CCD_GPU_TICKET') or not os.getenv('CUDA_VISIBLE_DEVICES') or torch.cuda.device_count()!=1:
    raise SystemExit('Unexpected GPU, check Hub mapping')
if sys.argv[1]=='cohere':
    from cohere_hud import load
    model=load()
    def recognize(profile,x):
        if profile!='cohere':
            raise ValueError('profile')
        return model(x)
else:
    from speech_models import transcribe as recognize

src=sys.stdin.buffer
while head:=src.read(5):
    size,n=struct.unpack('<IB',head)
    if not 6400<=size<=960000 or size%2 or not 1<=n<=8:
        break
    profile=src.read(n).decode('ascii')
    samples=np.frombuffer(src.read(size),dtype='<i2').astype(np.float32)/32768
    try:
        text=recognize(profile,samples)
        print(json.dumps(dict(text=text,profile=profile,
              vram=round(torch.cuda.max_memory_reserved()/1048576))),flush=True)
        del text
    except Exception as exc:
        print(type(exc).__name__,file=sys.stderr,flush=True)
        print('{"error":"model"}',flush=True)
    finally:
        samples.fill(0)
