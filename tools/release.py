"""Create the browser manifest and the download without publishing either."""
import argparse
import gzip
import hashlib
import json
from pathlib import Path
import re
import sys
import zipfile
import zlib

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "campaign"))
import rebuild


def scenery_groups(sizes):
    """Bound cold-start requests without making a cache per release."""
    # The large scenery, template, model and murals still stream individually.
    # Only include stable, independent files, in a repeatable order. Keep
    # every original available for updates, retries or insufficient storage.
    selected = [
        name for name, size in sizes.items()
        if (name.startswith("garden/assets/") and 224_000 < size <= 1_000_000)
        or (name.startswith("campaign/typography/") and size <= 1_000_000)
    ]
    groups = []
    limit = 4_420_000
    for name in sorted(selected, key=lambda path: (-sizes[path], path)):
        for batch in groups:
            if sum(sizes[item] for item in batch) + sizes[name] <= limit:
                batch.append(name)
                break
        else:
            groups.append([name])
    for index, batch in enumerate(groups):
        # Older loaders recognise only lower-case, alphabetic filenames.
        # Keep groups beyond this fixed set on their original paths.
        if index >= 26:
            break
        yield f"web/garden{chr(97 + index)}.bin", batch, "identity"


def shards(sizes, refresh):
    """Group small downloads. The paths and digests of the originals stay valid."""
    scripts = [name for name in sizes if name.endswith(".js") and sizes[name] <= 1_000_000]
    scenery = sorted(name for name in sizes
                     if name.startswith("garden/assets/") and sizes[name] <= 224_000)
    records = []
    for path, members, encoding in [
        ("web/chapters.bin", scripts, "gzip"),
        ("web/ornaments.bin", scenery, "identity"),
        *scenery_groups(sizes),
    ]:
        if len(members) < 2:
            continue
        raw = b"".join((ROOT / name).read_bytes() for name in members)
        target = ROOT / path
        # A valid existing stream can be retained across operating systems
        # and zlib versions even when their encoders make different choices.
        data = target.read_bytes() if target.is_file() else b""
        try:
            restored = gzip.decompress(data) if encoding == "gzip" else data
        except (OSError, EOFError, zlib.error):
            restored = None
        if restored != raw:
            if not refresh:
                raise SystemExit(f"Run python3 tools/release.py to rebuild {path}")
            data = gzip.compress(raw, compresslevel=7, mtime=0) if encoding == "gzip" else raw
            target.write_bytes(data)
        records.append({
            "path": path, "encoding": encoding, "size": len(data),
            "sha256": hashlib.sha256(data).hexdigest(), "members": members,
        })
    return records


def manifest(game, refresh=False):
    # The website reuses the same files as the offline build, so no second
    # copy of the models, maps or entire game binary needs to be committed.
    template = "garden/garden.html.in"
    sources = ["campaign/" + name + ".js" for name in rebuild.parts]
    files = [template, *sources]
    assets = re.findall(r'@@ASSET:([\w.-]+)@@', (ROOT / template).read_text("utf-8"))
    files.extend("garden/assets/" + name for name in assets)

    def marker(name):
        files.append("campaign/" + name)
        return "@@FILE:campaign/" + name + "@@"

    head = rebuild.opening("</head>", marker)
    episode = rebuild.format_episode("@@SOURCES@@")
    sizes = {name: (ROOT / name).stat().st_size for name in files}
    # The release hash protects the assembled HTML. Per-file hashes let a
    # later release reuse identical static assets, even across snapshots.
    digests = {name: hashlib.sha256((ROOT / name).read_bytes()).hexdigest() for name in sizes}
    return json.dumps({
        "sha256": hashlib.sha256(game).hexdigest(),
        "template": template, "head": head, "episode": episode,
        "sources": sources, "sizes": sizes, "digests": digests,
        "bundles": shards(sizes, refresh),
    }, ensure_ascii=False, indent=2) + "\n"


def check_loader(sha256):
    loader = (ROOT / "web/play.js").read_text("utf-8")
    versions = re.findall(r"""^\s*const\s+version\s*=\s*['"]([0-9a-f]{64})['"]\s*;""", loader, re.M)
    if versions != [sha256]:
        raise SystemExit(
            f"web/play.js version must match web/manifest.json sha256 ({sha256}). "
            "Update snapshot to the commit containing the matching game files."
        )


def package(game):
    out = ROOT / "dist"
    out.mkdir(exist_ok=True)
    archive = out / "Yuanmingyuan-1860.zip"
    with zipfile.ZipFile(archive, "w", zipfile.ZIP_DEFLATED, compresslevel=5) as z:
        z.writestr("game.html", game)
        for name in ["NOTICE.txt", "LICENSE-mediapipe.txt", "typography/OFL.txt"]:
            z.write(ROOT / "campaign" / name, "licenses/" + name)
        z.write(ROOT / "docs/PLAY.md", "PLAY.md")
    with zipfile.ZipFile(archive) as z:
        if z.read("game.html") != game or z.testzip() is not None:
            raise RuntimeError("Invalid game archive")
    checksum = hashlib.sha256(archive.read_bytes()).hexdigest()
    (out / "SHA256SUMS").write_text(checksum + "  " + archive.name + "\n", "ascii")
    print(archive.name, archive.stat().st_size, checksum)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Verify the web manifest and download version")
    args = parser.parse_args()
    game = rebuild.assemble()
    f = ROOT / "web/manifest.json"
    plan = manifest(game, refresh=not args.check).encode("utf-8")
    if args.check:
        if not f.is_file() or f.read_bytes() != plan:
            raise SystemExit("Run python3 tools/release.py to refresh web/manifest.json")
        sha256 = json.loads(plan)["sha256"]
        check_loader(sha256)
        print("OK", sha256)
    else:
        package(game)
        f.write_bytes(plan)
