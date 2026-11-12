#!/usr/bin/env python3
# SPDX-License-Identifier: Apache-2.0
"""Builds the public OneA57 GitHub Release assets.

The rootfs is a 10 GiB ext4 image, so it is gzipped and split into parts below
GitHub's 2 GiB per-asset limit. The generated manifest lists every part (in
order) with its size and SHA-256, plus the SHA-256 and size of the final
uncompressed image. The OneA57 Android app reads this manifest to download,
reassemble, decompress and verify the image on the phone without a PC.

Usage:
    python scripts/pack-onea57-release.py \
        --version 0.1.0 \
        --rootfs /path/to/system.raw \
        --stage out/onea57-a57-stage-v0.1.0.tar.gz \
        --apk out/onea57.apk \
        --out dist/v0.1.0

Outputs in --out:
    onea57.apk
    onea57-a57-stage-v0.1.0.tar.gz
    onea57-a57-plasma-mobile-v0.1.0.ext4.gz.part-001 ...
    onea57-a57-plasma-mobile-v0.1.0.manifest.json
    SHA256SUMS
"""
import argparse
import gzip
import hashlib
import json
import os
import re
import shutil
import sys
import time
import zipfile
from pathlib import Path

READ_BLOCK = 4 * 1024 * 1024
MIB = 1024 * 1024


def log(message):
    print(message, file=sys.stderr, flush=True)


def sha256_file(path):
    digest = hashlib.sha256()
    with open(path, "rb") as handle:
        while True:
            block = handle.read(READ_BLOCK)
            if not block:
                break
            digest.update(block)
    return digest.hexdigest()


def is_ext4_image(path):
    with open(path, "rb") as handle:
        handle.seek(1080)
        return handle.read(2) == b"\x53\xef"


def is_gzip_file(path):
    with open(path, "rb") as handle:
        return handle.read(2) == b"\x1f\x8b"


class SplitWriter:
    """Writes one byte stream across .part-NNN files of at most part_size bytes."""

    def __init__(self, out_dir, base_name, part_size):
        self.out_dir = out_dir
        self.base_name = base_name
        self.part_size = part_size
        self.parts = []
        self.full_hash = hashlib.sha256()
        self._handle = None
        self._hash = None
        self._size = 0
        self._index = 0
        self._current_name = ""

    def _open_part(self):
        self._index += 1
        self._current_name = f"{self.base_name}.part-{self._index:03d}"
        self._handle = open(self.out_dir / self._current_name, "wb")
        self._hash = hashlib.sha256()
        self._size = 0

    def _close_part(self):
        if self._handle is None:
            return
        self._handle.close()
        self.parts.append(
            {
                "name": self._current_name,
                "size_bytes": self._size,
                "sha256": self._hash.hexdigest(),
            }
        )
        self._handle = None
        self._hash = None

    def write(self, data):
        view = memoryview(data)
        total = len(view)
        while len(view):
            if self._handle is None:
                self._open_part()
            room = self.part_size - self._size
            piece = view[:room]
            self._handle.write(piece)
            self._hash.update(piece)
            self.full_hash.update(piece)
            self._size += len(piece)
            view = view[len(piece):]
            if self._size >= self.part_size:
                self._close_part()
        return total

    def flush(self):
        if self._handle is not None:
            self._handle.flush()

    def finish(self):
        self._close_part()
        if not self.parts:
            raise RuntimeError("gzip produced no output")


def build_parser():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--version", required=True, help="release version, e.g. 0.1.0 (a leading v is accepted)")
    parser.add_argument("--rootfs", required=True, type=Path, help="ext4 image to compress and split (system.raw)")
    parser.add_argument("--stage", required=True, type=Path, help="stage bundle tar.gz for A57")
    parser.add_argument("--apk", required=True, type=Path, help="OneA57 APK")
    parser.add_argument("--out", required=True, type=Path, help="new/empty directory for the release assets")
    parser.add_argument(
        "--part-size-mib",
        type=int,
        default=1024,
        help="maximum size of each .part file in MiB (default 1024; GitHub allows up to 2048)",
    )
    parser.add_argument("--level", type=int, default=9, help="gzip level 1-9 (default 9)")
    return parser


def main():
    args = build_parser().parse_args()

    version = args.version.strip()
    if version[:1] in ("v", "V"):
        version = version[1:]
    if not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9._-]*", version):
        raise SystemExit("ERROR: invalid --version (use e.g. 0.1.0)")
    if not 16 <= args.part_size_mib <= 1900:
        raise SystemExit("ERROR: --part-size-mib must be between 16 and 1900")
    if not 1 <= args.level <= 9:
        raise SystemExit("ERROR: --level must be between 1 and 9")

    rootfs = args.rootfs.expanduser().resolve()
    stage = args.stage.expanduser().resolve()
    apk = args.apk.expanduser().resolve()
    out_dir = args.out.expanduser().resolve()

    for label, path in (("rootfs", rootfs), ("stage", stage), ("apk", apk)):
        if not path.is_file():
            raise SystemExit(f"ERROR: {label} not found: {path}")
    if not is_ext4_image(rootfs):
        raise SystemExit(f"ERROR: {rootfs} is not an ext4 image (bad superblock magic at offset 1080)")
    if not is_gzip_file(stage):
        raise SystemExit(f"ERROR: {stage} is not a gzip file")
    if not zipfile.is_zipfile(apk):
        raise SystemExit(f"ERROR: {apk} is not a valid APK/ZIP file")

    if out_dir.exists():
        if not out_dir.is_dir():
            raise SystemExit(f"ERROR: --out exists and is not a directory: {out_dir}")
        if any(out_dir.iterdir()):
            raise SystemExit(f"ERROR: --out must be empty: {out_dir}")
    else:
        out_dir.mkdir(parents=True)

    prefix = f"onea57-a57-plasma-mobile-v{version}"
    stage_name = f"onea57-a57-stage-v{version}.tar.gz"
    apk_name = "onea57.apk"
    manifest_name = f"{prefix}.manifest.json"
    part_size = args.part_size_mib * MIB

    log(f"OneA57 release v{version}")
    log(f"  rootfs: {rootfs} ({rootfs.stat().st_size / 1024**3:.2f} GiB apparent)")
    log(f"  gzip level {args.level}, max part size {args.part_size_mib} MiB")

    split = SplitWriter(out_dir, f"{prefix}.ext4.gz", part_size)
    raw_hash = hashlib.sha256()
    raw_size = 0
    total_hint = rootfs.stat().st_size
    started = time.monotonic()
    last_progress = started
    with open(rootfs, "rb") as source:
        with gzip.GzipFile(filename="", mode="wb", compresslevel=args.level, fileobj=split, mtime=0) as gz:
            while True:
                block = source.read(READ_BLOCK)
                if not block:
                    break
                raw_hash.update(block)
                raw_size += len(block)
                gz.write(block)
                now = time.monotonic()
                if now - last_progress >= 15.0:
                    elapsed = now - started
                    pct = (raw_size * 100.0 / total_hint) if total_hint else 100.0
                    log(
                        f"  compressing: {pct:5.1f}% raw, "
                        f"{sum(p['size_bytes'] for p in split.parts) / 1024**2:.0f} MiB written, "
                        f"{elapsed:.0f}s"
                    )
                    last_progress = now
    split.finish()
    if raw_size == 0:
        raise SystemExit("ERROR: rootfs is empty")

    compressed_size = sum(part["size_bytes"] for part in split.parts)
    compressed_sha = split.full_hash.hexdigest()
    raw_sha = raw_hash.hexdigest()

    manifest = {
        "format": 1,
        "device": "a57",
        "distro": "plasma-mobile",
        "version": version,
        "image": f"{prefix}.ext4",
        "compression": "gzip",
        "size_bytes": raw_size,
        "sha256": raw_sha,
        "compressed_size_bytes": compressed_size,
        "compressed_sha256": compressed_sha,
        "parts": split.parts,
        "generated_by": "scripts/pack-onea57-release.py",
    }
    manifest_path = out_dir / manifest_name
    manifest_path.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8", newline="\n")

    shutil.copyfile(stage, out_dir / stage_name)
    shutil.copyfile(apk, out_dir / apk_name)

    release_files = sorted(p.name for p in out_dir.iterdir() if p.is_file())
    sums = []
    for name in release_files:
        sums.append(f"{sha256_file(out_dir / name)}  {name}")
    sums_path = out_dir / "SHA256SUMS"
    sums_path.write_text("\n".join(sums) + "\n", encoding="utf-8", newline="\n")

    log("")
    log(f"  raw image:  {raw_size} bytes, sha256 {raw_sha}")
    log(f"  gzip total: {compressed_size} bytes in {len(split.parts)} part(s), sha256 {compressed_sha}")
    log(f"  ratio:      {raw_size / max(1, compressed_size):.2f}x")
    log(f"  elapsed:    {time.monotonic() - started:.0f}s")
    log(f"  outputs:    {out_dir}")
    for path in sorted(out_dir.iterdir()):
        log(f"    {path.name}  ({path.stat().st_size} bytes)")
    log("")
    log("Next: test locally, then publish with e.g.")
    log(f"  gh release create v{version} \"{out_dir}\"/* --title \"OneA57 v{version}\" --notes-file docs/releases/v{version}.md")


if __name__ == "__main__":
    main()
