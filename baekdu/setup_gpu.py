"""Run in a dedicated directory on the Linux GPU host. Does not start inference."""
from pathlib import Path
import json
import os
import subprocess
import sys
from bootstrap import prepare, PYTHON

os.umask(0o077)
root = Path(__file__).resolve().parent
os.chdir(root)
spec = json.loads(Path("models.json").read_text())
models = list(dict.fromkeys(sys.argv[1:] or ["buzz"]))
if not set(models) <= spec.keys() or sys.version_info[:2] not in [(3, 11), (3, 12)]:
    raise SystemExit("Use Python 3.11/3.12 and select buzz cohere qwen univa")
for folder in ["tmp", "cache", "cache/hf"]:
    Path(folder).mkdir(mode=0o700, exist_ok=True)
os.environ.update(HF_HOME=str(root / "cache/hf"), XDG_CACHE_HOME=str(root / "cache"),
                  TMPDIR=str(root / "tmp"), CUDA_VISIBLE_DEVICES="",
                  HF_HUB_DISABLE_TELEMETRY="1", PIP_DISABLE_PIP_VERSION_CHECK="1")
prepare()


def install(*args):
    subprocess.run([PYTHON, "-I", "-m", "pip", "install", "--no-input", *args], check=True)


install("torch==2.8.0", "torchaudio==2.8.0", "torchvision==0.23.0",
        "--index-url", "https://download.pytorch.org/whl/cu128")
deps = ["numpy==2.3.5", "transformers==4.57.6", "huggingface-hub==0.36.2",
        "soundfile==0.14.0", "librosa==1.0.1"]
if {"univa", "qwen"}.intersection(models):
    deps.append("qwen-asr==0.0.6")
install(*deps)
if "cohere" in models:
    install("--target", "cohere-lib", "--upgrade", "transformers==5.27.1", "numpy==2.3.5")
subprocess.run([PYTHON, "-B", "weights.py", *models], check=True)
print("Ready. Start serve.py through the Hub GPU queue.")
