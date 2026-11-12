# a57: Samsung Galaxy A57 5G (SM-A576B) hardware notes

Probed read-only on the device (`ro.product.device=a57x`, `ro.hardware=s5e8865`,
`ro.board.platform=erd8865`, `ro.soc.model=s5e8865`, Android 17 / SDK 37, kernel
`6.12.69-android16-6-pab97488-abogkiA576BXXU6BZIE-4k`, One UI, verified boot green, locked 1,
SELinux Enforcing, KernelSU root at `u:r:ksu:s0`).

The guest is a chroot sharing the Android kernel, `/dev` and network namespace. It does not
flash, mount or modify `/system`, `/vendor` or any partition.

## Display
- Physical panel: `1080x2340`, density 450 physical / 420 override, active mode 120 Hz.
- `/sys/class/drm/card1-DSI-1` (exynos-drm): connected, enabled; `card1-Writeback-1` disabled.
- `/sys/class/drm/card0` and `renderD128` belong to the Xclipse GPU (`10e00000.sgpu`).
- `DISPLAY_BACKEND=wlhost`: KWin `--virtual` renders off-screen, `capture` encodes with
  PipeWire and the Android helper (`display.sh` + `x400-display.dex`) presents through
  SurfaceFlinger. Direct DRM/KMS on `card1` is not the first target.

## GPU
- Xclipse 550 on `/sys/devices/platform/10e00000.sgpu`; device nodes `/dev/dri/card0`,
  `/dev/dri/renderD128` and `/dev/dri/renderD129` (exynos-drm) are world-writable (`0666`).
- No `/dev/mali*`, no `/dev/kgsl*`, no `/dev/ion`.
- `/dev/dma_heap` exposes `system`, `system-uncached`, `system-direct`, `system-direct-uncached`,
  camera/secure heaps. Kernel: `UDMABUF=y`, `DMABUF_HEAPS=y`, no `HEAPS_SYSTEM/CMA`.
- GPU devfreq: `/sys/class/devfreq/10e00000.sgpu`, max 1,200,000 kHz on the 550.
- Vendor Android GPU blobs exist (`/vendor/lib64/egl/lib*_samsung.so`,
  `/vendor/lib64/hw/vulkan.samsung.so`) but are not used in v1 (no libhybris).
- `GPU_BACKEND=radv-xclipse`: the glibc `radv-xclipse` release (Mesa 27.0.0-devel RADV for
  Xclipse 550 "TRITON", pinned in `linux/distros/radv-xclipse/VERSIONS.env`) is installed in the
  Arch rootfs as `/usr/lib/xclipse/libvulkan_radeon.so` with ICD
  `/usr/share/vulkan/icd.d/radeon_xclipse_icd.aarch64.json`. It opens `/dev/dri/renderD128`
  directly. OpenGL/EGL (KWin, Plasma Mobile, Xwayland apps) runs through Mesa Zink over that
  Vulkan ICD; Vulkan apps use RADV directly.

## Touch, keys, backlight
| Input | sysfs name | node |
| --- | --- | --- |
| touchscreen | `sec_touchscreen` | `/dev/input/event4` |
| volume up | `gpio_keys` | `/dev/input/event0` |
| volume down + power | `s2mpu15-power-keys` | `/dev/input/event1` |
| vibrator, touchpad, proximity | `sec_vibrator_inputff`, `sec_touchpad`, `sec_touchproximity` | `event3`, `event5`, `event6` |

- No S Pen (`HAS_PEN=0`).
- Backlight: `/sys/class/backlight/panel` (`panel_drv_0`, `max_brightness=9180`).

## CPU, thermal, power
- `policy0` cpus 0-2 max 1.95 GHz, `policy3` cpus 3-6 max 2.6 GHz, `policy7` cpu 7 max 2.91 GHz.
- Thermal zones: 0 `CPUCL2`, 1 `CPUCL1`, 2 `CPUCL0`, 3 `G3D`, 4 `ISP`, 5 `NPU`, 6 `CP`,
  7 `ac`, 8 `battery`. The upstream thermal guard glob does not match these names, so this
  profile sets `THERMAL_ZONE_TYPE=CPUCL2` (`THERMAL_CAP_C=80`, step 1.92 GHz).
- Power supplies: `ac`, `battery`, `otg`, `pogo`, `usb`, `wireless`, `sc8563-charger`,
  `sec-direct-charger`, `sm5714b-charger`, `sm5714b-fuelgauge`, `sm5714b-otg`.

## Kernel and storage
- `/proc/config.gz`: `CONFIG_USER_NS` not set, `SECCOMP=y`, `FUSE_FS=y`, `OVERLAY_FS=y`,
  `EROFS_FS=y`, `FS_VERITY=y`, `CGROUPS=y`, `MEMFD_CREATE=y`, `UDMABUF=y`; SquashFS and
  `DRM_PANFROST` not present. Binder via `/dev/binderfs/{binder,hwbinder,vndbinder}`.
- `/data`: 223 GB total (after removing the old OneOS main stage, ~107 GB free).
- Sound: `/dev/snd` with many PCM/compress nodes (`pcmC0D0p` ... `pcmC0D128c`).
- Busybox at `/data/adb/ksu/bin/busybox`; toybox provides `chroot`, `mount`, `umount`, `unshare`,
  `nsenter`, `losetup`, `tar`, `gzip`, `setsid`, `taskset`, `chrt`, `ionice`.

## Bring-up status
1. Device profile: `devices/a57/device.env` and this file; `sh linux/common/check-device.sh --all`
   passes. Group selection: `audio input shortcuts radio user sensors` (camera is excluded for now;
   `mobile-config-firefox` is skipped in v1).
2. Rootfs: Arch Linux ARM aarch64 + KDE Plasma Mobile built natively on the phone in an in-device
   chroot (`devices/a57/ondevice/ondevice-build.sh`, no QEMU), 705 packages. Built-in pinned
   `radv-xclipse` v1.9.5 (Mesa 27.0.0-devel, commit `1fb017b`). Packed as direct-RW ext4
   `/data/local/tmp/oneos/system.raw` (10,737,418,240 bytes, ~5.1 GiB on disk; SHA-256
   `628f16f6ee148922af91fe8fa09bbfe52323f5964c293b10b52834a4c7c32f0d`), with `rootfs.id` and
   `rootfs.distro=plasma-mobile`.
3. GPU smoke test inside the chroot passed: `vulkaninfo --summary` reports
   `AMD Radeon Graphics (RADV TRITON)` (vendor `0x144d`, device `0x3300100`) via
   `/dev/dri/renderD128`; `eglinfo -B` with `MESA_LOADER_DRIVER_OVERRIDE=zink` reports EGL 1.5,
   GL 4.6, and GLES 3.2. Relevant packages: kwin 6.8.4-3, plasma-mobile 6.8.4-1,
   xorg-xwayland 26.1.0-1, mesa 1:26.3.3-1, kscreen 6.8.4-1.
4. Deploy: `deploy.sh --device a57 --distro plasma-mobile --scripts-only --allow-unstamped` stages
   the switcher, `linux/`, xclipse, session modules, selected groups, `distro.env`, `system.raw`,
   `rootfs.id`, and `rootfs.distro` under `/data/local/tmp/oneos`. On `radv-xclipse` devices the
   `arch` distro profile (used by `deploy.sh`, `pack-stage.sh`, and the OneOS Arch app) emits
   `ONEOS_DE=kde`, `ONEOS_PLASMA_MOBILE=1`, `ONEOS_VULKAN_ICD` and `ONEOS_MAXFR=120`; `pack-stage.sh`
   bundles the `xclipse/` runtime and `x400-setvol` for zero-PC installs. `devices/a57/overlays/`
   holds small preflight placeholders (`services_patched.jar`, `guards.txt`) required by
   `oneos_switch.sh`; the Linux guest never loads the jar.
5. Session launch succeeds: `oneos_switch.sh` logs `=== TAKEOVER LAUNCHED SUCCESSFULLY ===`;
   `guest_start.sh` starts; KWin (`--virtual --xwayland --width 1080 --height 2340`), Plasma Mobile
   shell, `plasma-keyboard`, `kded6`, PipeWire/WirePlumber, D-Bus, `systemd --user`, and
   `oneos-privd` run. `kscreen-doctor -o` shows `Virtual-0` active mode `1080x2340@119.94`, scale 3
   (logical `360x780`), with `kwinoutputconfig.json` persisted in the rootfs.
6. **Display + KDE Plasma Mobile working.** The wlhost path uses shared-memory frames
   (`ONEOS_FRAMES=copy`, `X400_NOFD=1`), which avoids the earlier `vkAllocateMemory -13` swapchain
   failure and presents the KWin virtual output through SurfaceFlinger. Plasma Mobile runs with
   `plasma-mobile-envmanager` generating phone-mode kwinrc defaults; `plasmamobilerc` keeps
   `convergenceModeEnabled=false` and removes the `org.kde.plasma.quicksetting.docked` quick setting
   (Docked/Desktop convergence disabled). Phosh/Phoc/squeekboard were removed; KDE Plasma Mobile is
   the live session.
   - **Audio (speaker path):** `x400-audiod` (Android, AAudio) + `x400-pwbridge` (guest) +
     `audioserver` with `x400-setvol` applying STREAM_MUSIC range/index. Speaker playback verified
     live; microphone path still shows zero RMS / reconnect loops (WIP).
7. Return path: `return_to_oneui.sh` (or holding Volume Up + Volume Down for 3 seconds) stops the
   session and restores SurfaceFlinger and `/dev` permissions (nothing on `/system` or `/vendor` is
   written). Full round-trip verification is pending.

For the complete A57-Arch documentation, see [docs/README.md](../../docs/README.md) (with
translations linked there).
