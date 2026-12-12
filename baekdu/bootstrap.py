"""Bootstrap pip inside the isolated worker venv on minimal Linux distributions."""
import hashlib
import os
from pathlib import Path
import subprocess
import sys
import urllib.request

PYTHON = ".venv/bin/python"
WHEEL = "pip-25.3-py3-none-any.whl"
URL = "https://files.pythonhosted.org/packages/44/3c/d717024885424591d5376220b5e836c2d5293ce2011523c9de23ff7bf068/"
DIGEST = "9655943313a94722b7774661c21049070f6bbb0a1516bf02f7c8d5d9201514cd"


def prepare():
    if not Path(PYTHON).is_file():
        subprocess.run([sys.executable, "-m", "venv", "--without-pip", ".venv"], check=True)
    if not Path(".venv/pyvenv.cfg").is_file():
        raise SystemExit("Invalid Python environment")
    if subprocess.call([PYTHON, "-I", "-c", "import pip"], stderr=subprocess.DEVNULL) == 0:
        return
    with urllib.request.urlopen(URL + WHEEL, timeout=90) as source:
        data = source.read(3000000)
    if hashlib.sha256(data).hexdigest() != DIGEST:
        raise SystemExit("pip wheel checksum mismatch")
    wheel = Path("tmp") / WHEEL
    wheel.write_bytes(data)
    subprocess.run([PYTHON, "-m", "pip", "install", "--no-index", "--ignore-installed", str(wheel)],
                   env={**os.environ, "PYTHONPATH": str(wheel.resolve())}, check=True)
    subprocess.run([PYTHON, "-I", "-m", "pip", "--version"], check=True)
