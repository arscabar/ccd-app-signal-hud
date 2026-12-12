"""Fetch runtime files outside the application. Run with Python 3.12."""
import hashlib, base64, io, tarfile
from pathlib import Path
from urllib.request import urlopen

dst=Path.home()/'.signal-hud/voice/turn-v1'
dst.mkdir(exist_ok=True, parents=True)
silero='https://raw.githubusercontent.com/snakers4/silero-vad/446da2ad95fc90d67a3b12e12ea3f5410b9b3ec4/'
pipecat='https://huggingface.co/pipecat-ai/smart-turn-v3/resolve/f766f81d3cfdf7737ac64aad813d91bbfd56bf93/'
def download(path, url, digest):
    f=dst/path
    if f.exists() and hashlib.sha256(f.read_bytes()).hexdigest()==digest:
        return
    with urlopen(url,timeout=120) as stream:
        buf=stream.read()
    if hashlib.sha256(buf).hexdigest()!=digest:
        raise ValueError(path)
    f.write_bytes(buf)

download('turn.onnx',pipecat+'smart-turn-v3.2-cpu.onnx',
         '2bb026316b14a660486a75b1733cd3fbab8c2fd0314dc9af7be49f8cca967e4f')
download('silero.onnx',silero+'src/silero_vad/data/silero_vad_16k_op15.onnx',
         '59892301a48e373121ff29ef512598b4e5ff7ebba1a461e05d490fb3c21b354b')
download('Silero-LICENSE',silero+'LICENSE',
         '2e63e9a38b6e8fc0c7bc37ce174caca1862870856c6daf5697cfb785e925520b')
ort='https://raw.githubusercontent.com/microsoft/onnxruntime/v1.31.1/'
smart='https://raw.githubusercontent.com/pipecat-ai/smart-turn/4e12f2bbef04e47c348836f57100885f6973a5ae/'
download('Smart-Turn-LICENSE',smart+'LICENSE',
         '0d66364067f678c08586ebb60a16a2aed4fa081ec11057df35585759ce0e774f')
download('ORT-LICENSE',ort+'LICENSE',
         '2f07c72751aed99790b8a4869cf2311df85a860b22ded05fa22803587a48922c')
download('ThirdPartyNotices.txt',ort+'ThirdPartyNotices.txt',
         '143764b952fdb1a7c69ce653bfba74a7744d6a8a573bfb73e235fba356c83de3')
url='https://registry.npmjs.org/onnxruntime-web/-/onnxruntime-web-1.31.1.tgz'
digest='5GeH+bWQ+HxM10z7erGlsWqryrwMbSvm/1tkIsKTT48g0fI19VXVVC435t4t7VsPdSQeS7NmuZPXrQ73k82URw=='
with urlopen(url, timeout=120) as stream:
    buf=stream.read()
if hashlib.sha512(buf).digest()!=base64.b64decode(digest):
    raise ValueError('runtime')
with tarfile.open(fileobj=io.BytesIO(buf),mode='r:gz') as archive:
    for n in archive.getnames():
        if n in ('package/dist/ort.wasm.min.mjs','package/dist/ort-wasm-simd-threaded.wasm',
                 'package/dist/ort-wasm-simd-threaded.mjs'):
            (dst/Path(n).name).write_bytes(archive.extractfile(n).read())
            print(Path(n).name,archive.getmember(n).size)
