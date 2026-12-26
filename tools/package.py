"""Create a reproducible source ZIP. Generated media and dependencies stay out."""
import hashlib
import sys
import zipfile
from pathlib import Path

root = Path(__file__).resolve().parents[1]
target = Path(sys.argv[1]) if len(sys.argv) > 1 else root / "release" / "Below-the-Floodline-Source.zip"
target.parent.mkdir(parents=True, exist_ok=True)
prefix = "Below-the-Floodline/"
items = [".gitattributes", ".gitignore", "vercel.json", "README.md", "package.json", "package-lock.json", "dist/index.html"]
for folder in ("art", "docs", "src", "tests", "tools"):
    for path in (root / folder).rglob("*"):
        if path.is_file() and not path.is_symlink() and not any(
            part.startswith(".") or part in {"__pycache__", "node_modules"} for part in path.relative_to(root).parts
        ):
            items.append(path.relative_to(root).as_posix())
checks = []
def write(archive, name, data):
    entry = zipfile.ZipInfo(prefix + name, date_time=(2026, 12, 26, 0, 0, 0))
    entry.create_system = 3
    entry.external_attr = (0o100755 if name.endswith(".sh") else 0o100644) << 16
    archive.writestr(entry, data, compress_type=zipfile.ZIP_DEFLATED, compresslevel=9)
with zipfile.ZipFile(target, "w") as out:
    for name in sorted(items):
        data = (root / name).read_bytes()
        write(out, name, data)
        checks.append(hashlib.sha256(data).hexdigest() + "  " + name)
    write(out, "SHA256SUMS.txt", ("\n".join(checks) + "\n").encode())
with zipfile.ZipFile(target) as verify:
    assert verify.testzip() is None
    assert not any("node_modules" in name for name in verify.namelist())
    assert verify.read(prefix + "dist/index.html") == (root / "dist/index.html").read_bytes()
print(target, target.stat().st_size, "bytes,", len(items), "files and checksums")
