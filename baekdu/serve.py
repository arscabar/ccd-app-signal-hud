"""Start via ccd gpu run. One private socket, one model."""
import fcntl, os, time, socket, pathlib, json

os.umask(0o077)
root = pathlib.Path(__file__).resolve().parent
os.chdir(root)
(root / 'tmp').mkdir(mode=0o700, exist_ok=True)
if not os.getenv('CCD_GPU_TICKET') or not os.getenv('CUDA_VISIBLE_DEVICES'):
    raise SystemExit('Use the Hub GPU queue')
os.environ.update(CUDA_DEVICE_ORDER='PCI_BUS_ID',HF_HOME=str(root/'cache/hf'), XDG_CACHE_HOME=str(root/'cache'),
                  TMPDIR=str(root/'tmp'), HF_HUB_OFFLINE='1', OMP_NUM_THREADS='2',
                  HF_HUB_DISABLE_TELEMETRY='1', TOKENIZERS_PARALLELISM='false')
lock = open('server.lock','a')
fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
import runtime
import re

leases = {}
normal_until = 0
loaded = None

def remaining():
    now = time.monotonic()
    for key in list(leases):
        if leases[key] <= now:
            del leases[key]
    return max([normal_until, *leases.values()]) - now


def run(conn):
    global normal_until, loaded
    with conn.makefile('rb') as fp:
        audio = fp.read(960009)
    if not audio:
        normal_until = time.monotonic() + 150
        return {'ready':True}
    name, _, audio = audio.partition(b'\x00')
    profile = name.decode('ascii')
    control = re.match(rb'^HUD1:([WDA])([a-f0-9]{32})', audio)
    now = time.monotonic()
    if control:
        op, key = control.groups()
        audio = audio[control.end():]
        if op in (b'W', b'D') and audio:
            return {'error':'length'}
        if op == b'D':
            leases.pop(key, None)
            return dict(profile=profile, text='')
        if op == b'W':
            if profile not in ('base','buzz','univa','cohere','mix'):
                return {'error':'profile'}
            if loaded is None or (not leases and normal_until <= now and loaded != profile):
                result = runtime.infer(profile, bytes(16000))
                if result.get('profile') != profile:
                    return {'error':'warm'}
                loaded = profile
            leases[key] = time.monotonic() + 80
            return dict(profile=profile, text='')
        leases[key] = now + 80
    else:
        normal_until = now + 150
    if not 6400 <= len(audio) <= 960000 or len(audio)%2:
        return {'error':'length'}
    t=time.monotonic()
    result=runtime.infer(profile,audio)
    loaded = result.get('profile')
    if not control:
        normal_until = time.monotonic() + 150
    result['seconds']=round(time.monotonic()-t,3)
    return result

with socket.socket(socket.AF_UNIX) as server:
    path=pathlib.Path('speech.sock')
    if path.is_socket():
        path.unlink()
    server.bind(str(path))
    server.listen(2)
    server.settimeout(150)
    print('ASR ready',flush=True)
    try:
        while True:
            try:
                channel,_=server.accept()
            except TimeoutError:
                break
            with channel:
                channel.settimeout(20)
                try:
                    out=run(channel)
                    channel.sendall(json.dumps(out).encode())
                except Exception as exc:
                    print(type(exc).__name__,flush=True)
            wait = remaining()
            if wait <= 0:
                break
            server.settimeout(wait)
    finally:
        path.unlink(missing_ok=True)
        runtime.close()
