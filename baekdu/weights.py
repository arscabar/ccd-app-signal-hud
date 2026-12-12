"""Fetch only ASR model data at immutable revisions. No repository code."""
import hashlib
import json
from pathlib import Path
import sys


def verified(folder, spec):
    if not all((folder / f).is_file() and (folder / f).stat().st_size
               for f in spec["files"]):
        return False
    for name, digest in spec["sha256"].items():
        with (folder / name).open("rb") as f:
            if hashlib.file_digest(f, "sha256").hexdigest() != digest:
                return False
    return True


def prepare(key, spec):
    folder = Path(spec["folder"])
    if verified(folder, spec):
        print("Already verified", key)
        return
    from huggingface_hub import snapshot_download
    snapshot_download(repo_id=spec["repo"], revision=spec["revision"],
                      local_dir=folder, allow_patterns=spec["files"], max_workers=2)
    if not verified(folder, spec):
        raise SystemExit("Checksum or file validation failed: " + key)
    print("Verified", key)


if __name__ == "__main__":
    specs = json.loads(Path("models.json").read_text())
    for name in sys.argv[1:]:
        prepare(name, specs[name])
