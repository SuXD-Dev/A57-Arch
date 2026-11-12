# OneA57 Android App (`app-linux/`)

Standalone One UI (OneUIProject SESL, Maven Central — zero private tokens required) Android controller app for **OneA57** on the Samsung Galaxy A57 5G (`applicationId = "com.oneos.linux"`). Designed to coexist cleanly beside the original OneOS Android-guest app (`com.fahadali.oneos`) with zero merge conflicts against upstream `app-android/`.

## OneA57 defaults

- **Device profile**: `a57` (SM-A576B, Exynos s5e8865), `DISPLAY_BACKEND=wlhost` (`1080x2340@120 Hz`), `GPU_BACKEND=radv-xclipse` + Mesa Zink, no libhybris.
- **Session**: **KDE Plasma Mobile** (`KDE Plasma Mobile`, no Phosh, no DeX/Docked convergence), default refresh `120 Hz`, default thermal cap `80 °C`.
- **Image**: Arch Linux uses `arch` (releases API `SuXD-Dev/A57-Arch`) and launches `kde` + `ONEOS_PLASMA_MOBILE=1` on `radv-xclipse` with `ONEOS_VULKAN_ICD` from `device.env`. ext4 `arch` images are marked `direct-rw` on `radv-xclipse` devices.
- **Zero-PC runtime install**: the root helper replaces the `xclipse/` runtime directory too and cleans stale `direct-rw` markers when an image/distro does not support it.

## Features

- **Device & staging inspection:** Reads active `device.env`, `distro.env`, `BUILD.stamp`, `system.raw` format (`ext4`/`erofs`) & SHA-256, and free storage via a strictly allowlisted root helper (`assets/root/oneos_linux_root.sh`).
- **Session options (`user.env`):** Controls `/mnt/oneui` access (`ro` default, `rw` behind an explicit warning dialog, or `0`), Desktop Environment (`KDE Plasma Mobile`, `KDE Plasma Desktop`, `Omarchy A`, `COSMIC`), refresh rate (`120`/`90`/`60 Hz`), GPU backend (`auto`, `radv-xclipse`, `turnip`, `hybris`, `zink`, `sw`), CPU thermal cap (`0/70/75/78/80/82/85 °C`), and Linux lockscreen.
- **Image import & remote download:**
  - Import local `.ext4` / `.erofs` / `.gz` images via Android SAF with streaming decompression and SHA-256 verification.
  - Browse GitHub Releases (`SuXD-Dev/A57-Arch`) or enter a direct HTTPS URL to download and install images into `/data/local/tmp/oneos/system.raw`.
  - **Split images for public releases:** release assets named `<base>.ext4.gz.part-NNN` are grouped with `<base>.manifest.json`. The app downloads the manifest and every part in order, verifies each part's size and SHA-256, streams the parts through `GZIPInputStream`, and verifies the final uncompressed `system.raw` size and SHA-256 before installing. Single `.ext4.gz` assets remain supported. Release packaging lives in [`scripts/pack-onea57-release.py`](../scripts/pack-onea57-release.py); see [`docs/RELEASES.md`](../docs/RELEASES.md).
- **Logs & maintenance:** Built-in One UI log viewer (`takeover.log`, `session-inner.log`, `kwin.log`, `oneos-dex-session.log`, `gpu-choice.txt`, `system.fsck.log`) and safe persistence reset (`persist-reset.sh`).

## Brand assets

The launcher icon is the **exact OneOS icon**, not a redraw:

- Adaptive icon (API 26+, and the only icon used since `minSdk 31`): vector XML copied verbatim from the OneOS `app-android` full flavor — `res/drawable/ic_launcher_background.xml` (#5288E8 → #1C5FD6 gradient), `res/drawable/ic_launcher_foreground.xml` (two overlapping rounded panels, white + 60% white), `res/drawable/ic_launcher_foreground_layer.xml` (16.67% inset), referenced by `res/mipmap-anydpi-v26/ic_launcher*.xml` including `<monochrome>`.
- Legacy PNGs (`res/mipmap-{m,h,xh,xxh,xxxh}dpi/ic_launcher{,_round}.png`, 48–192 px) are resized directly from the official OneOS icon artwork (`art/oneos-icon-source.png`, 500×500, identical to `docs/images/redesign/oneos-icon.png`).
- `art/generate-icon-assets.ps1` regenerates those mipmap PNGs from `art/oneos-icon-source.png`.
- `art/generate-brand-assets.py` (Python 3 + Pillow) generates the OneA57 hero banners and social preview in the exact OneOS visual style using the **real official Samsung Galaxy A57 5G (Awesome Navy) renders** in `art/a57/`:
  - `a57-front.jpg` — Galaxy A57 front view (the One UI phone).
  - `a57-front-back.jpg` — Galaxy A57 front + back combo (the OneA57 phone; its screen is replaced with a OneOS-blue OneA57 screen showing the exact OneOS icon, the OneA57 wordmark and the ROM family pills: Arch Linux, AxionAOSP, + more).
  - `a57-back-right-30.jpg` — spare official back render.
  - Outputs: `images/onea57-banner-{light,dark}-2x.png` (2400×720 README hero) and `images/onea57-social-preview.png` (1280×640 GitHub social preview).
- The original `images/banner-{light,dark}-2x.png` and `images/social-preview.png` remain untouched for the archived upstream README (`docs/UPSTREAM_ANDROID_README.md`).

```powershell
powershell -ExecutionPolicy Bypass -File art\generate-icon-assets.ps1
python art\generate-brand-assets.py
```

## Build & Test

```sh
cd app-linux
./gradlew testDebugUnitTest assembleDebug
```

Output APK: `app-linux/app/build/outputs/apk/debug/app-debug.apk`.
