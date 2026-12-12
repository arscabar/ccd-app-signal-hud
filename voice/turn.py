"""Smart Turn v3.2, one CPU thread. Input: uint32 byte length + 16 kHz mono PCM."""
import os, sys, struct
from pathlib import Path

os.environ.update(CUDA_VISIBLE_DEVICES='-1',OPENBLAS_NUM_THREADS='1',OMP_NUM_THREADS='1')
import numpy as np
import onnxruntime as ort

def make_bank():
    # Slaney mel scale, 80 triangular filters from 0 Hz to Nyquist.
    step=np.log(6.4)/27
    mel=np.linspace(0,15+np.log(8)/step,82)
    hz=np.where(mel<=15,mel*200/3,1000*np.exp((mel-15)*step))
    bins=np.arange(201)*40
    rise=(bins-hz[:-2,None])/np.diff(hz)[:-1,None]
    fall=(hz[2:,None]-bins)/np.diff(hz)[1:,None]
    return np.minimum(rise,fall).clip(min=0)*2/(hz[2:]-hz[:-2])[:,None]

bank=make_bank()
window=np.hanning(401)[:-1]
def features(pcm):
    x=np.zeros(128000,dtype=np.float32)
    samples=np.frombuffer(pcm,dtype='<i2')
    x[-len(samples):]=samples/32768
    x=(x-x.mean())/np.sqrt(x.var()+1e-7)
    frames=np.lib.stride_tricks.sliding_window_view(np.pad(x,200,mode='reflect'),400)
    power=np.abs(np.fft.rfft(frames[:-1:160]*window))**2
    log=np.log10((bank@power.T).clip(min=1e-10))
    return (1+np.maximum(log,log.max()-8)/4)[None].astype('float32')

def main():
    cfg=ort.SessionOptions()
    cfg.intra_op_num_threads=cfg.inter_op_num_threads=1
    model=Path.home()/'.signal-hud/voice/turn-v1/turn.onnx'
    engine=ort.InferenceSession(str(model),cfg,providers=['CPUExecutionProvider'])
    stdin=sys.stdin.buffer
    while header:=stdin.read(4):
        length,=struct.unpack('<I',header)
        if not 6400<=length<=256000 or length%2:
            return
        buf=stdin.read(length)
        if len(buf)!=length:
            return
        feat=features(buf)
        del buf
        score=engine.run(None,{'input_features':feat})[0].item()
        feat.fill(0)
        print(float(score),flush=True)

if __name__=='__main__':
    main()
