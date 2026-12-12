"""Accept PCM on stdin over the Hub SSH connection. Never write audio to disk."""
import socket,sys,time
profile=sys.argv[2] if len(sys.argv)>2 else 'base'
if profile not in ('base','mix','univa','buzz','cohere'):
    sys.exit(2)
data=sys.stdin.buffer.read(960001)
if len(data)>960000:
    sys.exit(2)
end=time.monotonic()+min(45,max(0,int(sys.argv[1])))
with socket.socket(socket.AF_UNIX) as client:
    client.settimeout(35)
    while True:
        try:
            client.connect('speech.sock')
            break
        except (FileNotFoundError,ConnectionRefusedError):
            if time.monotonic()>=end:
                sys.exit(3)
            time.sleep(.4)
    if data:
        client.sendall(profile.encode('ascii')+b'\x00'+data)
    client.shutdown(socket.SHUT_WR)
    with client.makefile('rb') as source:
        sys.stdout.buffer.write(source.read(32000))
