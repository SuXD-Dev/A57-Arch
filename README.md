<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="images/onea57-banner-dark-2x.png">
    <source media="(prefers-color-scheme: light)" srcset="images/onea57-banner-light-2x.png">
    <img src="images/onea57-banner-light-2x.png" width="100%" alt="OneA57: Arch Linux, AxionAOSP and more, next to One UI on the Galaxy A57 5G. Nothing flashed. A real Galaxy A57 phone running One UI and a OneA57 phone, with arrows going both ways.">
  </picture>
</p>

<p align="center">
  <img alt="Status: Work in progress" src="https://img.shields.io/badge/status-work%20in%20progress-orange?style=flat-square&labelColor=2B3445">
  <img alt="Arch Linux ARM" src="https://img.shields.io/badge/Arch%20Linux%20ARM-aarch64-1793D1?style=flat-square&labelColor=2B3445">
  <img alt="KDE Plasma Mobile" src="https://img.shields.io/badge/KDE-Plasma%20Mobile-1D99F3?style=flat-square&labelColor=2B3445">
  <img alt="GPU: radv-xclipse + Zink" src="https://img.shields.io/badge/GPU-radv--xclipse%20%2B%20Zink-10B981?style=flat-square&labelColor=2B3445">
  <img alt="Root: KernelSU" src="https://img.shields.io/badge/root-KernelSU-1C5FD6?style=flat-square&labelColor=2B3445">
  <img alt="License: Apache-2.0" src="https://img.shields.io/badge/license-Apache--2.0-64748B?style=flat-square&labelColor=2B3445">
</p>

Arch Linux direto no SM-A576B, testado no próprio Device com DirtyFrag [WIP].

> [!WARNING]
> Experimental / work in progress. Everything is written under `/data/local/tmp`; nothing on `/system`, `/vendor`, or any partition is modified. Read [SECURITY.md](SECURITY.md) before enabling write access to One UI storage.

## Download

Public builds are published on **[GitHub Releases](https://github.com/SuXD-Dev/A57-Arch/releases)**. Each release ships `onea57.apk`, the A57 runtime bundle (`onea57-a57-stage-v*.tar.gz`), and the Arch Linux + KDE Plasma Mobile rootfs split into `.ext4.gz.part-NNN` files with a `.manifest.json` (every part is below GitHub's 2 GiB per-asset limit and has its own SHA-256).

**No PC needed:** install `onea57.apk` on the Galaxy A57 5G, open **OneA57**, tap **Download image from Releases / URL** -> **Browse GitHub Releases**, and pick the A57 image. The app downloads the runtime, all image parts and the manifest, verifies every SHA-256, installs to `/data/local/tmp/oneos/system.raw`, and never flashes a partition.

Maintainers: see [docs/RELEASES.md](docs/RELEASES.md) ([Português](docs/RELEASES.pt-BR.md)) for the packaging script and publish checklist.

## Documentation

**Read the full OneA57 README:**

- 🇬🇧 [English — docs/README.md](docs/README.md)
- 🇧🇷 [Português (Brasil) — docs/README.pt-BR.md](docs/README.pt-BR.md)
- 🇪🇸 [Español — docs/README.es.md](docs/README.es.md)
- 🇨🇳 [简体中文 — docs/README.zh-CN.md](docs/README.zh-CN.md)
- 🇷🇺 [Русский — docs/README.ru.md](docs/README.ru.md)

More documents:

- [devices/a57/HARDWARE.md](devices/a57/HARDWARE.md) — Galaxy A57 5G hardware notes and bring-up status
- [docs/linux/README.md](docs/linux/README.md) — OneOS Linux stack guide
- [docs/UPSTREAM_LINUX_README.md](docs/UPSTREAM_LINUX_README.md) — original OneOS Linux README (Galaxy S25 / X400 reference)
- [CREDITS.md](CREDITS.md) — credits and third-party licenses
- [LICENSE](LICENSE) — Apache-2.0

## At a glance

| Area | Status |
| --- | --- |
| Device profile | `devices/a57/device.env` — wlhost, `radv-xclipse`, 1080x2340@120, scale 3 |
| Rootfs | Arch Linux ARM + KDE Plasma Mobile, built natively on the phone; 705 packages, 10 GB ext4 image |
| GPU | `radv-xclipse` v1.9.5 (Mesa 27.0.0-devel) Vulkan + Zink OpenGL/EGL on Xclipse 550 |
| Session | KWin 6.8.4 virtual + Xwayland, KDE Plasma Mobile shell (`plasma-mobile-envmanager`, `plasmashell -p org.kde.plasma.mobileshell`), D-Bus/systemd/user, `oneos-privd`; Phosh removed; Docked/Desktop convergence disabled |
| Display output | Working — wlhost shared-memory frames (`ONEOS_FRAMES=copy`, `X400_NOFD=1`) present the `1080x2340` virtual output through SurfaceFlinger |
| Hardware groups | `audio`, `input`, `shortcuts`, `radio`, `user`, `sensors`. Speaker playback working (`x400-audiod` + `x400-pwbridge` + `audioserver`); microphone still WIP; camera excluded for now |
| Return to One UI | `return_to_oneui.sh` or Volume Up + Volume Down for 3 s (round-trip verification pending) |

## OneA57

**OneA57** is the family of alternative ROMs for the **Samsung Galaxy A57 5G (`SM-A576B`)** — **Arch Linux**, **AxionAOSP** and more. This first ROM is a bring-up fork of [OneOS Linux](https://github.com/crisazas/OneOS) that boots a full **Arch Linux ARM (aarch64)** with **KDE Plasma Mobile** — using the **radv-xclipse** Vulkan driver and Mesa **Zink** for OpenGL/EGL — on One UI's kernel, from `/data/local/tmp/oneos/system.raw`, with **no partition flashing** and One UI left intact.

Built on **[crisazas/OneOS](https://github.com/crisazas/OneOS)** and **[OneOS](https://github.com/fahadalijaved/OneOS)**, with thanks to **DirtyFrag** for starting `A57-Arch` and to the upstream OneOS / radv-xclipse / KDE / Arch Linux ARM projects. See [CREDITS.md](CREDITS.md).
