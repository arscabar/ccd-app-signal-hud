"""One CPU model. No microphone access, files, shell or network at inference."""
from pathlib import Path
import os, sys, json, struct

home = Path.home()/'.signal-hud'/'voice'
key, engine = sys.argv[1:]
lock = (home/'worker.lock').open('a+b')
lock.seek(0)
try:
    if os.name == 'nt':
        import msvcrt
        msvcrt.locking(lock.fileno(), msvcrt.LK_NBLCK, 1)
    else:
        import fcntl
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
except OSError:
    sys.exit(75)

sys.path.insert(0, str(home/'runtime-2.0.4'))
import numpy as np
import sherpa_onnx as so

def path(name):
    return str(home/key/name)

opts = dict(num_threads=2,provider='cpu',tokens=path('tokens.txt'))
if engine == 'sense':
    model = so.OfflineRecognizer.from_sense_voice(
        **opts,model=path('model.onnx'),language='ko',use_itn=True)
elif engine == 'whisper':
    model = so.OfflineRecognizer.from_whisper(
        **opts,encoder=path('encoder.onnx'),decoder=path('decoder.onnx'),
        language='ko',task='transcribe')
elif engine == 'zipformer':
    model = so.OnlineRecognizer.from_transducer(
        **opts,encoder=path('encoder.onnx'),decoder=path('decoder.onnx'),
        joiner=path('joiner.onnx'),decoding_method='modified_beam_search',max_active_paths=6)
else:
    raise ValueError('Unknown engine')

def transcribe(pcm):
    stream = model.create_stream()
    samples = np.frombuffer(pcm,dtype='<i2').astype('float32')/32768
    stream.accept_waveform(16000,samples)
    if engine == 'zipformer':
        stream.accept_waveform(16000,np.zeros(10560,dtype='float32'))
        stream.input_finished()
        while model.is_ready(stream):
            model.decode_stream(stream)
        return model.get_result(stream)
    model.decode_streams([stream])
    return stream.result.text

def run():
    src = sys.stdin.buffer
    while header := src.read(4):
        size, = struct.unpack('<I',header)
        if size>960000 or size%2:
            return
        buf = src.read(size)
        if len(buf)!=size:
            return
        result = transcribe(buf).strip() if size else ''
        del buf
        print(json.dumps({'text':result}),flush=True)
        del result

run()
