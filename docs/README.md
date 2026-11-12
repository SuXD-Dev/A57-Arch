# OneA57 — Arch Linux + KDE Plasma Mobile on the Galaxy A57 5G

**Languages:** **English** · [Português (Brasil)](README.pt-BR.md) · [Español](README.es.md) · [简体中文](README.zh-CN.md) · [Русский](README.ru.md)

<p align="center">
  <img alt="Status: Work in progress" src="https://img.shields.io/badge/status-work%20in%20progress-orange?style=flat-square&labelColor=2B3445">
  <img alt="Arch Linux ARM" src="https://img.shields.io/badge/Arch%20Linux%20ARM-aarch64-1793D1?style=flat-square&labelColor=2B3445">
  <img alt="KDE Plasma Mobile" src="https://img.shields.io/badge/KDE-Plasma%20Mobile-1D99F3?style=flat-square&labelColor=2B3445">
  <img alt="GPU: radv-xclipse + Zink" src="https://img.shields.io/badge/GPU-radv--xclipse%20%2B%20Zink-10B981?style=flat-square&labelColor=2B3445">
  <img alt="Root: KernelSU" src="https://img.shields.io/badge/root-KernelSU-1C5FD6?style=flat-square&labelColor=2B3445">
  <img alt="License: Apache-2.0" src="https://img.shields.io/badge/license-Apache--2.0-64748B?style=flat-square&labelColor=2B3445">
</p>

**OneA57** is the family of alternative ROMs — **Arch Linux**, **AxionAOSP** and more — for the **Samsung Galaxy A57 5G (`SM-A576B`, Exynos `s5e8865`, Xclipse 550)**. This first ROM is a bring-up fork of [OneOS Linux](https://github.com/crisazas/OneOS) that boots a full **Arch Linux ARM (aarch64)** with **KDE Plasma Mobile** — using the **radv-xclipse** Vulkan driver with Mesa **Zink** for OpenGL/EGL — directly on One UI's kernel, from an ext4 image in `/data/local/tmp/oneos/system.raw`, **without flashing any partition or modifying Android boot images**. One UI remains intact and can be returned to on demand.

> [!WARNING]
> **Experimental software.** OneA57 operates as root to perform an in-place container handoff on One UI's kernel. Always back up your data before testing. By default One UI internal storage is mounted read-only. Nothing here is affiliated with or supported by Samsung, Google, or AMD. Read [SECURITY.md](../SECURITY.md) before enabling write access to `/mnt/oneui`.

---

## Download

Public builds are published on **[GitHub Releases](https://github.com/SuXD-Dev/A57-Arch/releases)**. A release contains the APK (`onea57.apk`), the A57 runtime bundle, and the rootfs split into gzipped parts (`*.ext4.gz.part-NNN`) plus a manifest with every SHA-256.

**No PC needed:** install `onea57.apk`, open **OneA57**, tap **Download image from Releases / URL** -> **Browse GitHub Releases**, and choose the A57 image. The app downloads the runtime, all parts and the manifest, verifies each part and the final image SHA-256, and installs to `/data/local/tmp/oneos/system.raw` without flashing anything.

Packaging and publishing instructions: [RELEASES.md](RELEASES.md) ([Português](RELEASES.pt-BR.md)).

---

## Project Status (A57 bring-up)

| Area | Status |
| --- | --- |
| **Device profile** | Done. `devices/a57/device.env`, `devices/a57/HARDWARE.md`; `sh linux/common/check-device.sh --all` passes. |
| **Rootfs** | Done. Arch Linux ARM + KDE Plasma Mobile built **natively on the phone** (in an on-device chroot, no QEMU), 705 packages; `system.raw` is 10,737,418,240 bytes (~5.1 GiB on disk) with SHA-256 `628f16f6ee148922af91fe8fa09bbfe52323f5964c293b10b52834a4c7c32f0d`. |
| **GPU** | Working. `radv-xclipse` v1.9.5 (Mesa 27.0.0-devel, commit `1fb017b`) installed as `/usr/lib/xclipse/libvulkan_radeon.so` with ICD `radeon_xclipse_icd.aarch64.json`, opening `/dev/dri/renderD128`. `vulkaninfo` reports `AMD Radeon Graphics (RADV TRITON)` (vendor `0x144d`, device `0x3300100`). OpenGL/EGL through Mesa Zink: EGL 1.5, GL 4.6, GLES 3.2. |
| **Session launch** | Working. KWin 6.8.4 (`--virtual --xwayland`), KDE Plasma Mobile shell (`plasmashell -p org.kde.plasma.mobileshell`), Plasma keyboard, PipeWire/WirePlumber, D-Bus, `systemd --user`, and `oneos-privd` run; output mode is `1080x2340@119.94` with virtual scale `3` (`360x780` logical). Phosh/Phoc/squeekboard were removed; Docked/Desktop convergence is disabled (`convergenceModeEnabled=false`, `org.kde.plasma.quicksetting.docked` removed). |
| **Display output** | Working. The wlhost path uses shared-memory frames (`ONEOS_FRAMES=copy`, `X400_NOFD=1`), which avoids the earlier `vkAllocateMemory -13` swapchain failure, and presents the KWin virtual output through SurfaceFlinger. |
| **Return to One UI** | Return path is staged (`return_to_oneui.sh`, plus Volume Up + Volume Down held for 3 s); full round-trip verification pending. |
| **Hardware groups** | `audio`, `input`, `shortcuts`, `radio`, `user`, `sensors`. Speaker playback works live (`x400-audiod` + `x400-pwbridge` + `audioserver` + `x400-setvol`); the microphone path is still WIP (zero RMS / reconnect loops). `camera` is excluded for now. |

### What works today

- Rootfs build, packing, and deploy to `/data/local/tmp/oneos` (no writes outside `/data/local/tmp`).
- Full Vulkan + OpenGL/EGL stack on the Xclipse 550 via `radv-xclipse` and Zink, verified inside the chroot.
- OneOS session takeover: `oneos_switch.sh` completes preflight (`=== TAKEOVER LAUNCHED SUCCESSFULLY ===`), starts `guest_start.sh`, mounts the Arch rootfs, and launches KWin + KDE Plasma Mobile.
- Display output through wlhost shared-memory frames (`ONEOS_FRAMES=copy`, `X400_NOFD=1`): the `1080x2340` KWin virtual output is presented through SurfaceFlinger with KDE Plasma Mobile rendering live.
- Audio speaker playback: `x400-audiod` (Android, AAudio) + `x400-pwbridge` (guest) + `audioserver` with `x400-setvol` applying the STREAM_MUSIC range/index.
- Xwayland is provided by KWin (`--xwayland`), not by a standalone X server.

### Known limitations / work-in-progress

- **Microphone path.** Speaker playback works, but the microphone still shows zero RMS and reconnect loops.
- **No camera yet.** The `camera` group is excluded for now, and `mobile-config-firefox` is skipped in this v1 image (the `radio` group is staged, but cellular integration is not verified).
- **Docked/Desktop convergence** is disabled on purpose in `plasmamobilerc` (phone mode only).
- **No libhybris.** Vendor Android GPU blobs are left untouched and unused.
- **No S Pen** (`HAS_PEN=0`).
- **`mobile-config-firefox` is skipped** in this v1 image.
- **Preflight placeholder overlays.** `devices/a57/overlays/services_patched.jar` and `guards.txt` are small placeholders required for `oneos_switch.sh` preflight to accept the A57 build; the Linux guest never loads or executes the jar. They are not a functional Android-side patch.
- **On-device build state is large** (~5.1 GiB rootfs source tree alongside the image). It stays under `/data/local/tmp/guloso-build` and can be removed once the image is verified.
- **Windows path caveat:** `deploy.sh` breaks when the repository path contains spaces; use a short space-free path (e.g. a junction/symlink) if needed.

---

## Hardware

Probed read-only on the device (see [devices/a57/HARDWARE.md](../devices/a57/HARDWARE.md) for the full notes).

| Component | Detail |
| --- | --- |
| Device | Samsung Galaxy A57 5G (`SM-A576B`, `ro.product.device=a57x`) |
| SoC | Exynos `s5e8865` (`ro.board.platform=erd8865`) |
| GPU | Samsung Xclipse 550 (`10e00000.sgpu`), nodes `/dev/dri/card0`, `/dev/dri/renderD128`, `/dev/dri/renderD129` |
| Display | `1080x2340`, 120 Hz, density 450; `/sys/class/drm/card1-DSI-1` (`exynos-drm`) |
| OS / kernel | One UI on Android 17 (SDK 37), kernel `6.12.69-android16-6-pab97488-abogkiA576BXXU6BZIE-4k` |
| Root | KernelSU (`u:r:ksu:s0`), SELinux Enforcing |
| Display backend | `wlhost` — KWin `--virtual` → PipeWire `capture` → `X400Display` → SurfaceFlinger |
| GPU backend | `radv-xclipse` Vulkan ICD + Mesa Zink for OpenGL/EGL |
| Scale | `3` (integer) → `360x780` logical |
| Input | `sec_touchscreen`, `gpio_keys`, `s2mpu15-power-keys`; no S Pen |
| Thermal | `CPUCL2` zone watched, cap at 80 °C, step 1.92 GHz |

---

## How It Works

1. **No flashing.** The rootfs is a direct-RW ext4 image at `/data/local/tmp/oneos/system.raw`. Nothing on `/system`, `/vendor`, or any partition is written.
2. **In-place handoff.** `oneos_switch.sh` stops the parts of One UI it needs to replace and starts `guest_start.sh` inside a shared kernel/`/dev`/network namespace, with the Arch rootfs mounted as the guest root (chroot). One UI's kernel does the work; the guest does not boot its own kernel.
3. **Graphics.** The guest exposes the Xclipse 550 through `/dev/dri/renderD128` with the glibc `radv-xclipse` Vulkan ICD. Qt/KWin/Plasma Mobile and Xwayland apps use OpenGL/EGL through Mesa's Zink Gallium driver on top of that Vulkan ICD; native Vulkan apps use RADV directly.
4. **Display path (`wlhost`).** KWin runs with `--virtual --xwayland` at `1080x2340` and renders off-screen. `capture` asks KWin's screencast protocol for a PipeWire stream and passes shared-memory frames (`ONEOS_FRAMES=copy`, `X400_NOFD=1`) over a socket to the Android-side `X400Display` helper (`app_process` + `libx400display.so`), which composites onto a SurfaceFlinger layer above One UI.
5. **Return to One UI.** `return_to_oneui.sh` (or holding **Volume Up + Volume Down** for 3 seconds) stops the guest session, restores SurfaceFlinger, and hands the display back to One UI.

---

## Requirements

- Samsung Galaxy A57 5G (`SM-A576B`) running One UI with **KernelSU** root working.
- USB debugging enabled and authorized (USB connection is strongly recommended; ADB over Wi-Fi is less reliable during the handoff).
- Enough free storage under `/data/local/tmp` (~6–11 GB for the build tree plus the 10 GB image; more during packing).
- Keep the phone charging during the build/session.
- For building on-device: a root shell (`su`) and network access from the device.

---

## Build

### Option A: Build natively on the phone (used for this bring-up)

The A57 rootfs can be built directly on the phone in an Arch Linux ARM chroot (same architecture, no emulation). Everything lives under `/data/local/tmp/guloso-build` and is resumable via stage markers in `state/`.

The builder is [devices/a57/ondevice/ondevice-build.sh](../devices/a57/ondevice/ondevice-build.sh). Its header lists the assets that must be pushed to `/data/local/tmp/guloso-build/assets/` first:

```text
ArchLinuxARM-aarch64-latest.tar.gz
PACKAGES
image-conf/  hooks/  kwinrc-keyboard
qml/         radv/
ondevice-build.sh  stage-base.sh  stage-install.sh  stage-config.sh
```

Then, on the phone as root:

```sh
sh /data/local/tmp/guloso-build/assets/ondevice-build.sh
```

Stages: `extracted` → `base` (pacman keyring + `pacman -Syu`) → `pkgs` (Plasma Mobile package set) → `configured` (radv-xclipse, WirePlumber/PipeWire config, QML fixes, locale) → `packed`. The script packs the rootfs into `/data/local/tmp/oneos/system.raw`, writes `rootfs.id` (SHA-256) and `rootfs.distro` (`plasma-mobile`), and runs `e2fsck -fn` before accepting the image.

On the reference device the resulting image was:

- `705` packages installed;
- `system.raw` apparent size `10,737,418,240` bytes, SHA-256 `628f16f6ee148922af91fe8fa09bbfe52323f5964c293b10b52834a4c7c32f0d`;
- `rootfs.distro` = `plasma-mobile`.

### Option B: Build on a Linux host

The shared Plasma Mobile builder produces the same Arch Linux ARM + Plasma Mobile rootfs and, by default, installs the pinned `radv-xclipse` Vulkan ICD:

```sh
sh linux/common/check-device.sh --all
sh linux/distros/plasma-mobile/build-rootfs.sh --ext4 --gzip
# Use --no-radv-xclipse to skip the Xclipse ICD.
```

The `radv-xclipse` release, Mesa version, commit, URL, and SHA-256 are pinned in [linux/distros/radv-xclipse/VERSIONS.env](../linux/distros/radv-xclipse/VERSIONS.env). See [docs/linux/README.md](linux/README.md) for the full stack and environment-variable reference.

---

## Deploy and Run

Validate the device profile and deploy the runtime/scripts (from the repository root, with the phone connected over ADB):

```sh
# 1. Validate all device profiles
sh linux/common/check-device.sh --all

# 2. Deploy runtime + scripts for the A57 profile
sh linux/common/deploy.sh --device a57 --distro plasma-mobile
```

When the rootfs was built on the phone and `system.raw` is already in `/data/local/tmp/oneos`, the scripts-only deploy path used during bring-up is:

```sh
sh linux/common/deploy.sh --device a57 --distro plasma-mobile --scripts-only --allow-unstamped
```

Launch the Linux session (in-place, manual return):

```sh
adb shell su -c 'ONEOS_RETURN_MODE=inplace sh /data/local/tmp/oneos/oneos_switch.sh'
```

Return to One UI at any time:

- hold **Volume Up + Volume Down** for 3 seconds on the phone, or
- inside Linux, use the **Back to One UI** action, or
- over ADB:

```sh
adb shell su -c 'ONEOS_RETURN_MODE=inplace sh /data/local/tmp/oneos/return_to_oneui.sh'
```

### Quick verification inside the guest

```sh
# Vulkan on the Xclipse 550 (inside the chroot)
VK_ICD_FILENAMES=/usr/share/vulkan/icd.d/radeon_xclipse_icd.aarch64.json vulkaninfo --summary

# OpenGL/EGL through Zink
MESA_LOADER_DRIVER_OVERRIDE=zink eglinfo -B
```

---

## Repository Layout (A57-relevant)

```text
.
├── devices/a57/
│   ├── HARDWARE.md            # Hardware probe notes + bring-up status
│   ├── device.env             # A57 profile (wlhost, radv-xclipse, scale 3, groups)
│   ├── ondevice/              # Native on-device Arch + Plasma Mobile rootfs builder
│   └── overlays/              # Preflight placeholders for oneos_switch.sh
├── linux/
│   ├── distros/radv-xclipse/  # Pinned radv-xclipse release metadata + fetch script
│   ├── distros/plasma-mobile/ # Shared Arch + Plasma Mobile rootfs builder
│   ├── display/               # KWin virtual + capture + X400Display (wlhost path)
│   ├── session/               # KDE / Plasma Mobile session launcher
│   ├── common/                # deploy.sh, check-device.sh, guest_start, session-inner
│   └── services/              # Shared hardware groups (input, sensors, user, ...)
├── switcher/                  # OneOS in-place handoff & One UI return engine
├── docs/
│   ├── README.md              # This file (English)
│   ├── README.pt-BR.md        # Português (Brasil)
│   ├── README.es.md           # Español
│   ├── README.zh-CN.md        # 简体中文
│   ├── README.ru.md           # Русский
│   ├── UPSTREAM_LINUX_README.md   # Previous OneOS Linux README (S25/X400 reference)
│   ├── linux/README.md        # OneOS Linux stack guide
│   └── UPSTREAM_ANDROID_README.md # Original upstream Android OneOS README
├── SECURITY.md                # Threat model, SELinux domain, KDP handling, storage defaults
├── CREDITS.md                 # Upstream and third-party attribution
└── LICENSE                    # Apache-2.0
```

---

## Documentation

- [devices/a57/HARDWARE.md](../devices/a57/HARDWARE.md) — Galaxy A57 5G hardware probe notes and bring-up status
- [devices/a57/device.env](../devices/a57/device.env) — A57 device profile
- [docs/linux/README.md](linux/README.md) — OneOS Linux stack architecture, `ONEOS_*` variables, and build workflow
- [docs/UPSTREAM_LINUX_README.md](UPSTREAM_LINUX_README.md) — original OneOS Linux README (Galaxy S25 / X400 reference)
- [docs/UPSTREAM_ANDROID_README.md](UPSTREAM_ANDROID_README.md) — original upstream Android OneOS README
- [SECURITY.md](../SECURITY.md) — security model and storage isolation
- [CREDITS.md](../CREDITS.md) — credits and third-party licenses

---

## Credits

- **DirtyFrag** — original `A57-Arch` repository ("Arch Linux direto no SM-A576B, testado no proprio Device com DirtyFrag [WIP]"), which started this port.
- **[crisazas/OneOS](https://github.com/crisazas/OneOS)** — OneOS Linux, the in-place container handoff and display stack this fork builds on.
- **Fahad Ali Javed** — original [OneOS](https://github.com/fahadalijaved/OneOS); **WeWaffles** — [OneLineage](https://github.com/WeWaffles/OneLineage).
- **[JimVulkan/radv-xclipse](https://github.com/JimVulkan/radv-xclipse)** — RADV Vulkan driver builds for Samsung Xclipse GPUs.
- **KDE Plasma Mobile**, **Arch Linux ARM**, **Mesa** and the other upstream projects listed in [CREDITS.md](../CREDITS.md) and [NOTICE](../NOTICE).

Licensed under **Apache-2.0**; see [LICENSE](../LICENSE).
