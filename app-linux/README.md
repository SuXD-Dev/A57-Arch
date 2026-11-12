# OneOS Linux Android App (`app-linux/`)

Standalone One UI (OneUIProject SESL, Maven Central — zero private tokens required) Android controller app for **OneOS Arch** on the Samsung Galaxy A57 5G (`applicationId = "com.oneos.linux"`). Designed to coexist cleanly beside the original OneOS Android-guest app (`com.fahadali.oneos`) with zero merge conflicts against upstream `app-android/`.

## A57-Arch defaults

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
- **Logs & maintenance:** Built-in One UI log viewer (`takeover.log`, `session-inner.log`, `kwin.log`, `oneos-dex-session.log`, `gpu-choice.txt`, `system.fsck.log`) and safe persistence reset (`persist-reset.sh`).

## Placeholder art (temporary)

`art/` contains **temporary placeholder art** generated procedurally by `art/generate-placeholder-art.ps1` — the final icon/banner will be hand-made later. The script produces:

- `placeholder-icon-source.png` (1024×1024 rounded icon), `placeholder-icon-round-source.png` (circular), `placeholder-icon-foreground-source.png` (transparent adaptive foreground)
- `placeholder-banner-source.png` (1200×480 banner, left side empty for typography)
- Android resources: `res/mipmap-{m,h,xh,xxh,xxxh}dpi/ic_launcher{,_round}.png` (48/72/96/144/192 px) and `res/drawable-{m,h,xh,xxh,xxxh}dpi/ic_launcher_foreground.png` (108/162/216/324/432 px). Adaptive icon XML (`mipmap-anydpi-v26/ic_launcher*.xml`) uses `@color/launcher_bg` (#0B1220) + the foreground PNGs.

Regenerate the placeholders with:

```powershell
powershell -ExecutionPolicy Bypass -File art\generate-placeholder-art.ps1
```

## Build & Test

```sh
cd app-linux
./gradlew testDebugUnitTest assembleDebug
```

Output APK: `app-linux/app/build/outputs/apk/debug/app-debug.apk`.
