# Publishing OneA57 releases

Public builds are distributed through **GitHub Releases** on
[`SuXD-Dev/A57-Arch`](https://github.com/SuXD-Dev/A57-Arch/releases). The
OneA57 Android app reads `https://api.github.com/repos/SuXD-Dev/A57-Arch/releases`
directly, so once a release is published it appears in the app's **Download
image from Releases / URL** flow with no extra configuration.

Portuguese version: [RELEASES.pt-BR.md](RELEASES.pt-BR.md).

## What a release contains

| Asset | Example | Purpose |
| --- | --- | --- |
| APK | `onea57.apk` | OneA57 controller app (install on the phone). |
| Runtime stage | `onea57-a57-stage-v0.1.0.tar.gz` | Zero-PC runtime bundle for `a57` (scripts, binaries, display, GPU, hardware groups, ~20 MB). Installed automatically by the app. |
| Rootfs parts | `onea57-a57-plasma-mobile-v0.1.0.ext4.gz.part-001`, `...part-002`, ... | Gzipped ext4 image split below GitHub's 2 GiB per-asset limit (1 GiB parts by default). |
| Manifest | `onea57-a57-plasma-mobile-v0.1.0.manifest.json` | Part order, per-part SHA-256/size, and final uncompressed image SHA-256/size. |
| Checksums | `SHA256SUMS` | SHA-256 of every release file. |

Why split? The ext4 rootfs has an apparent size of 10,737,418,240 bytes
(~5.1 GiB on disk) and GitHub caps each release asset at 2 GiB. The app
downloads the parts in manifest order, verifies each part's SHA-256, streams
them through `GZIPInputStream`, verifies the final uncompressed image SHA-256,
and only then installs it into `/data/local/tmp/oneos/system.raw`. Single
`.ext4.gz` assets still work for releases that fit in one asset.

## 1. Prepare the three inputs

### APK

Build the app and use the debug APK (or your signed release APK):

```sh
cd app-linux
./gradlew testDebugUnitTest assembleDebug
```

On Windows, build from a path without non-ASCII characters (for example copy
`app-linux` to `%TEMP%\oneos-toolchain\buildsrc\app-linux`); the built APK is
`app/build/outputs/apk/debug/app-debug.apk`.

### Runtime stage for A57

On a Linux host with the OneOS build artifacts for `plasma-mobile`:

```sh
sh linux/common/pack-stage.sh \
  --device a57 \
  --distro plasma-mobile \
  --output out/onea57-a57-stage-v0.1.0.tar.gz
```

The filename must contain both `a57` and `stage` and end in `.tar.gz` (the
app uses those to recognise the bundle and pair it with the A57 image). The
packaging script renames the copied stage asset to that pattern anyway.

### Rootfs image (`system.raw`)

Use the verified Arch Linux ARM + KDE Plasma Mobile direct-RW ext4 image for
A57. If it is already on the phone (which is in One UI and idle), pull a copy
from `/data/local/tmp/oneos/system.raw`. Run this in a binary-safe shell
(Linux, WSL, Git Bash, or `cmd.exe`; avoid Windows PowerShell 5 `>` for binary
redirects):

```sh
adb exec-out su -c 'cat /data/local/tmp/oneos/system.raw' > system.raw
```

Then compare hashes:

```sh
sha256sum system.raw
adb shell su -c 'cat /data/local/tmp/oneos/rootfs.id'
```

The rootfs on disk at the time of writing is `10,737,418,240` bytes with
SHA-256 `628f16f6ee148922af91fe8fa09bbfe52323f5964c293b10b52834a4c7c32f0d`.
The packaging script checks the ext4 superblock magic, so a truncated or
non-ext4 file is rejected.

## 2. Build the release assets

```sh
python scripts/pack-onea57-release.py \
  --version 0.1.0 \
  --rootfs system.raw \
  --stage out/onea57-a57-stage-v0.1.0.tar.gz \
  --apk app-linux/app/build/outputs/apk/debug/app-debug.apk \
  --out dist/v0.1.0
```

The script streams `system.raw` through deterministic gzip (`mtime=0`, level 9)
into 1 GiB parts, cuts each part at the exact byte limit, computes every
SHA-256, copies the stage/APK, writes the manifest and `SHA256SUMS`, and
refuses to write into a non-empty output directory. `--part-size-mib` accepts
16 to 1900 (GitHub's hard limit is 2048 MiB per asset).

## 3. Verify locally

```sh
cd dist/v0.1.0
sha256sum -c SHA256SUMS
```

Optional manual reassembly check:

```sh
cat onea57-a57-plasma-mobile-v0.1.0.ext4.gz.part-* > /tmp/image.ext4.gz
gzip -dc /tmp/image.ext4.gz > /tmp/system.raw
sha256sum /tmp/system.raw
```

The final hash must match `sha256` in the manifest.

## 4. Publish on GitHub Releases

```sh
# Git Bash / Linux / macOS. In PowerShell set GH_CONFIG_DIR="$env:APPDATA\GitHub CLI" first.
export GH_CONFIG_DIR="$APPDATA/GitHub CLI"

gh release create v0.1.0 dist/v0.1.0/* \
  --repo SuXD-Dev/A57-Arch \
  --title "OneA57 v0.1.0" \
  --notes-file docs/releases/v0.1.0.md \
  --prerelease
```

Start as a pre-release so the app can be tested first (the app reads
`/releases`, which includes pre-releases). Once a real install/launch/download
passes, promote it:

```sh
gh release edit v0.1.0 --repo SuXD-Dev/A57-Arch --prerelease=false
```

On Windows PowerShell the equivalent invocation is:

```powershell
$env:GH_CONFIG_DIR = "$env:APPDATA\GitHub CLI"
gh release create v0.1.0 dist/v0.1.0/* --repo SuXD-Dev/A57-Arch --title "OneA57 v0.1.0" --notes-file docs/releases/v0.1.0.md --prerelease
```

Upload all files from `dist/v0.1.0/`: the APK, the stage tarball, every
`.part-NNN`, the `.manifest.json`, and `SHA256SUMS`. Do not rename parts or the
manifest after running the script; the manifest references exact part names.

## 5. Test on the Galaxy A57

1. Install `onea57.apk` on the A57 (KernelSU root available).
2. Open **OneA57** and allow root when KernelSU asks.
3. Tap **Download image from Releases / URL** -> **Browse GitHub Releases**.
4. Pick `onea57-a57-plasma-mobile-v0.1.0.ext4.gz` (the list shows the
   decompressed size and the runtime note). The app installs the A57 stage,
   downloads every part, verifies all hashes, and installs `system.raw`.
5. Tap **Launch**. Return to One UI with **Volume Up + Volume Down** held for
   3 seconds, or **Back to One UI**.

Nothing is flashed; every device write stays under `/data/local/tmp/oneos`.

## Manual fallback (no in-app release download)

If the app cannot read the release API, download the release assets on a PC,
verify `SHA256SUMS`, reassemble the parts into one gzipped image, and push that
single file to the phone:

```sh
cat onea57-a57-plasma-mobile-v0.1.0.ext4.gz.part-* > onea57-a57-plasma-mobile-v0.1.0.ext4.gz
adb push onea57-a57-plasma-mobile-v0.1.0.ext4.gz /sdcard/Download/
```

In the app use **Import local image** (choose the `plasma-mobile` type and the
pushed file), then **Install / update runtime without PC** to fetch the A57
stage from Releases. A single full `.ext4.gz` release asset can also be
downloaded directly by the app's **Enter direct HTTPS URL** option.

## Naming contract (keep the app compatible)

- Stage: `onea57-a57-stage-v<version>.tar.gz` (contains `a57` and `stage`,
  ends in `.tar.gz`).
- Image base: `onea57-a57-plasma-mobile-v<version>` (contains `a57` and
  `plasma-mobile`).
- Parts: `<base>.ext4.gz.part-NNN` with three or more digits (`001`, `002`, ...).
- Manifest: `<base>.manifest.json`.
- Manifest fields used by the app: `format` (`1`), `image`, `compression`
  (`gzip`), `size_bytes`, `sha256`, and `parts[]` entries with `name`,
  `size_bytes`, `sha256`. Optional `compressed_size_bytes` and
  `compressed_sha256` are checked when present.

If the repository is renamed on GitHub, update `ImageCatalog.DEFAULT_RELEASES_API`
and the `choice_github_releases` strings in all app locales.
