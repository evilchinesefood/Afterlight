"""Package the generated standalone game, armory guide and asset register for 1.10."""
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

root = Path(__file__).resolve().parents[1]
destination = root / "releases/1.10/Afterlight-1.10-Street-Level.zip"
sources = (root / "dist/Afterlight.html", root / "public/ASSETS.txt",
           root / "tools/actors/sources.json", root / "reports/arsenal/Afterlight-1.8-Arsenal.pdf")
if not all(file.is_file() for file in sources):
    raise SystemExit("Build the standalone game with npm run offline first.")

destination.parent.mkdir(exist_ok=True, parents=True)
with ZipFile(destination, "w") as archive:
    for file in sources:
        entry = ZipInfo(file.name, (2026, 12, 13, 0, 0, 0))
        entry.external_attr = 0o100644 << 16
        archive.writestr(entry, file.read_bytes(), compress_type=ZIP_DEFLATED, compresslevel=9)

with ZipFile(destination) as archive:
    if archive.testzip() is not None or any(archive.read(f.name) != f.read_bytes() for f in sources):
        raise SystemExit("Offline game verification failed.")
if destination.stat().st_size > 25 * 1024 * 1024:
    raise SystemExit("Offline game exceeds the public hosting file limit.")
print(f"Wrote {destination.name}  /  {destination.stat().st_size:,} bytes")
