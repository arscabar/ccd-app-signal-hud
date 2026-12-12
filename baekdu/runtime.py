import json, struct, subprocess, sys

child=None
family=None

def close():
    global child
    if child is not None:
        try:
            child.stdin.close()
        except BrokenPipeError:
            pass
        child.wait()
        child.stdout.close()
        child=None

def infer(profile, audio):
    global child, family
    if profile not in ('base','mix','univa','buzz','cohere'):
        return {'error':'profile'}
    kind='cohere' if profile=='cohere' else 'classic'
    if family!=kind or child is None or child.poll() is not None:
        close()
        family=kind
        child=subprocess.Popen([sys.executable,'-B','model_worker.py',kind],
                                stdin=subprocess.PIPE,stdout=subprocess.PIPE)
    head=struct.pack('<IB',len(audio),len(profile))
    child.stdin.write(head+profile.encode('ascii'))
    child.stdin.write(audio)
    child.stdin.flush()
    line=child.stdout.readline(32000)
    result=json.loads(line)
    if result.get('profile')!=profile:
        close()
        return {'error':'runtime'}
    return result
