"""Install CPU wheels and checksum-pinned files once per Windows user."""
from pathlib import Path
import sys, subprocess, tempfile, json, hashlib, os
from urllib.request import urlopen

here = Path(__file__).resolve().parent
home = Path.home()/'.signal-hud'/'voice'
models = json.loads((here/'catalog.json').read_text(encoding='utf8'))
home.mkdir(parents=True, exist_ok=True)
runtime = home/'runtime-2.0.4'
if not runtime.exists():
    with tempfile.TemporaryDirectory(dir=home) as temp:
        target = Path(temp)/'runtime'
        subprocess.run([sys.executable,'-m','pip','--disable-pip-version-check',
            'install','--target',str(target),'--only-binary=:all:','--no-cache-dir',
            '--index-url','https://pypi.org/simple','sherpa-onnx==2.0.4',
            'numpy==2.4.6'],check=True)
        subprocess.run([sys.executable,'-I','-c',
            'import sys;sys.path.insert(0,sys.argv[1]);import numpy,sherpa_onnx',
            str(target)],check=True)
        target.rename(runtime)

def digest(file):
    with file.open('rb') as f:
        return hashlib.file_digest(f,'sha256').hexdigest()

def install(key):
    item = models[key]
    folder = home/key
    folder.mkdir(exist_ok=True)
    for local,(remote,expected) in item['files'].items():
        dest = folder/local
        if dest.is_file() and digest(dest)==expected:
            continue
        url = f"https://huggingface.co/{item['repo']}/resolve/{item['rev']}/{remote}"
        with tempfile.TemporaryDirectory(dir=folder) as temp:
            part = Path(temp)/local
            with urlopen(url,timeout=90) as response, part.open('wb') as fp:
                if not response.url.startswith('https://'):
                    raise ValueError('https required')
                while buf := response.read(1024*512):
                    fp.write(buf)
                    if fp.tell()>300_000_000:
                        raise ValueError('file size')
            if digest(part)!=expected:
                raise ValueError('checksum')
            os.replace(part,dest)
    (folder/'.ready').write_text(item['rev'],encoding='utf8')
    print(key, 'ready')

for key in sys.argv[1:] or ['sense']:
    install(key)
