#!/bin/sh
# SPDX-License-Identifier: Apache-2.0
# Fetch and verify the pinned radv-xclipse glibc release, then stage its installable files
# in out/radv-xclipse/: libvulkan_radeon.so, radeon_xclipse_icd.aarch64.json, NOTICE.txt, README.txt.
# Usage: sh linux/distros/radv-xclipse/fetch.sh
set -eu

ROOT=$(cd "$(dirname "$0")/../../.." && pwd)
# shellcheck disable=SC1091
. "$ROOT/linux/distros/radv-xclipse/VERSIONS.env"

OUT="$ROOT/out/radv-xclipse"
ZIP="$OUT/$RADV_XCLIPSE_ASSET"
mkdir -p "$OUT"

if [ ! -f "$ZIP" ]; then
    echo "== Downloading $RADV_XCLIPSE_ASSET..."
    curl -fL --retry 3 -o "$ZIP.tmp" "$RADV_XCLIPSE_URL"
    mv -f "$ZIP.tmp" "$ZIP"
fi

printf '%s  %s\n' "$RADV_XCLIPSE_SHA256" "$ZIP" | sha256sum -c - >/dev/null

rm -rf "$OUT/extract"
mkdir -p "$OUT/extract"
if command -v unzip >/dev/null 2>&1; then
    unzip -q -o "$ZIP" -d "$OUT/extract"
elif command -v bsdtar >/dev/null 2>&1; then
    bsdtar -xf "$ZIP" -C "$OUT/extract"
else
    python3 -c 'import sys, zipfile; zipfile.ZipFile(sys.argv[1]).extractall(sys.argv[2])' "$ZIP" "$OUT/extract"
fi
SRC="$OUT/extract/$RADV_XCLIPSE_DIRNAME"
[ -f "$SRC/libvulkan_radeon.so" ] || { echo "ERROR: libvulkan_radeon.so missing in $ZIP" >&2; exit 1; }
[ -f "$SRC/radeon_xclipse_icd.aarch64.json" ] || { echo "ERROR: ICD json missing in $ZIP" >&2; exit 1; }
cp -f "$SRC/libvulkan_radeon.so" "$OUT/libvulkan_radeon.so"
cp -f "$SRC/radeon_xclipse_icd.aarch64.json" "$OUT/radeon_xclipse_icd.aarch64.json"
[ -f "$SRC/NOTICE.txt" ] && cp -f "$SRC/NOTICE.txt" "$OUT/NOTICE.txt"
[ -f "$SRC/README.txt" ] && cp -f "$SRC/README.txt" "$OUT/README.txt"
rm -rf "$OUT/extract"
echo "radv-xclipse $RADV_XCLIPSE_VERSION staged in $OUT"
