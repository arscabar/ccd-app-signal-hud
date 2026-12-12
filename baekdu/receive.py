"""Receive the app's fixed set of worker files through an authenticated SSH pipe."""
import fcntl
import json
import os
from pathlib import Path
import subprocess
import sys

os.umask(0o077)
root = Path(sys.argv[1])
data = json.load(sys.stdin)
spec, models = data["spec"], data["models"]
scripts = {"relay.py", "serve.py", "speech_models.py", "cohere_hud.py",
           "model_worker.py", "runtime.py"}
files = scripts | {"setup_gpu.py", "weights.py", "bootstrap.py", "models.json"}


def fail(reason):
    print("HUD_ERROR", reason, flush=True)
    raise SystemExit(1)


if not root.is_absolute() or root.resolve() != root or len(root.parts) < 3:
    fail("path")
if data["files"] is not None:
    if set(data["files"]) != files:
        fail("package")
    root.mkdir(mode=0o700, parents=True, exist_ok=True)
    marker = root / ".signal-asr"
    if any(root.iterdir()) and not marker.is_file():
        fail("occupied")
    if root.stat().st_uid != os.getuid() or root.stat().st_mode & 0o022:
        fail("owner")
    lock = (root / "server.lock").open("a")
    try:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except BlockingIOError:
        fail("busy")
    marker.touch()
    for name, content in data["files"].items():
        temp = root / (name + "." + str(os.getpid()))
        with temp.open("x", encoding="utf8") as out:
            out.write(content)
        temp.replace(root / name)
    code = subprocess.call([sys.executable, "-B", "setup_gpu.py", *models],
                           cwd=root, stdout=sys.stderr)
    if code:
        fail("setup")
if not all((root / f).is_file() for f in scripts | {".venv/bin/python"}):
    fail("runtime")
for key in models:
    model = spec[key]
    directory = root / model["folder"]
    if not all((directory / f).is_file() and (directory / f).stat().st_size
               for f in model["files"]):
        fail("model")
if "cohere" in models and not (root / "cohere-lib/transformers").is_dir():
    fail("cohere")
print("HUD_READY")
