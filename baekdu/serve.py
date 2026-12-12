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

def run(conn):
    with conn.makefile('rb') as fp:
        audio = fp.read(960009)
    if not audio:
        return {'ready':True}
    name, _, audio = audio.partition(b'\x00')
    profile = name.decode('ascii')
    if not 6400 <= len(audio) <= 960000 or len(audio)%2:
        return {'error':'length'}
    t=time.monotonic()
    result=runtime.infer(profile,audio)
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
    finally:
        path.unlink(missing_ok=True)
        runtime.close()
