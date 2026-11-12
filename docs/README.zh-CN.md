# OneA57 — 在 Galaxy A57 5G 上运行 Arch Linux + KDE Plasma Mobile

**语言：** [English](README.md) · [Português (Brasil)](README.pt-BR.md) · [Español](README.es.md) · **简体中文** · [Русский](README.ru.md)

<p align="center">
  <img alt="状态：开发中" src="https://img.shields.io/badge/status-work%20in%20progress-orange?style=flat-square&labelColor=2B3445">
  <img alt="Arch Linux ARM" src="https://img.shields.io/badge/Arch%20Linux%20ARM-aarch64-1793D1?style=flat-square&labelColor=2B3445">
  <img alt="KDE Plasma Mobile" src="https://img.shields.io/badge/KDE-Plasma%20Mobile-1D99F3?style=flat-square&labelColor=2B3445">
  <img alt="GPU: radv-xclipse + Zink" src="https://img.shields.io/badge/GPU-radv--xclipse%20%2B%20Zink-10B981?style=flat-square&labelColor=2B3445">
  <img alt="Root: KernelSU" src="https://img.shields.io/badge/root-KernelSU-1C5FD6?style=flat-square&labelColor=2B3445">
  <img alt="许可证：Apache-2.0" src="https://img.shields.io/badge/license-Apache--2.0-64748B?style=flat-square&labelColor=2B3445">
</p>

**OneA57** 是面向 **Samsung Galaxy A57 5G（`SM-A576B`，Exynos `s5e8865`，Xclipse 550）** 的 OneA57 ROM 系列——包括 **Arch Linux**、**AxionAOSP** 等。首个 ROM 是 [OneOS Linux](https://github.com/crisazas/OneOS) 的 bring-up 分支，直接在 One UI 的内核之上启动完整的 **Arch Linux ARM（aarch64）** 和 **KDE Plasma Mobile** —— 使用 **radv-xclipse** Vulkan 驱动，并通过 Mesa **Zink** 提供 OpenGL/EGL —— 系统镜像位于 `/data/local/tmp/oneos/system.raw`，**不刷写任何分区，也不修改 Android 启动镜像**。One UI 保持完好，可随时返回。

> [!WARNING]
> **实验性软件。** OneA57 以 root 身份运行，在 One UI 内核上执行原地容器交接。测试前请务必备份重要数据。默认情况下 One UI 内部存储以只读方式挂载。本项目与 Samsung、Google、AMD 均无关联，也不受其支持。启用 `/mnt/oneui` 写入前请阅读 [SECURITY.md](../SECURITY.md)。

---

## 项目状态（A57 bring-up）

| 方面 | 状态 |
| --- | --- |
| **设备配置** | 完成。`devices/a57/device.env`、`devices/a57/HARDWARE.md`；`sh linux/common/check-device.sh --all` 通过。 |
| **Rootfs** | 完成。Arch Linux ARM + KDE Plasma Mobile 在**手机本机**（设备内 chroot，无 QEMU）原生构建，共 705 个软件包；`system.raw` 为 10,737,418,240 字节（磁盘占用约 5.1 GiB），SHA-256 为 `628f16f6ee148922af91fe8fa09bbfe52323f5964c293b10b52834a4c7c32f0d`。 |
| **GPU** | 正常。`radv-xclipse` v1.9.5（Mesa 27.0.0-devel，commit `1fb017b`）安装为 `/usr/lib/xclipse/libvulkan_radeon.so`，ICD 为 `radeon_xclipse_icd.aarch64.json`，打开 `/dev/dri/renderD128`。`vulkaninfo` 显示 `AMD Radeon Graphics (RADV TRITON)`（vendor `0x144d`，device `0x3300100`）。通过 Mesa Zink 提供 OpenGL/EGL：EGL 1.5、GL 4.6、GLES 3.2。 |
| **会话启动** | 正常工作。KWin 6.8.4（`--virtual --xwayland`）、KDE Plasma Mobile shell（`plasmashell -p org.kde.plasma.mobileshell`）、Plasma 键盘、PipeWire/WirePlumber、D-Bus、`systemd --user` 和 `oneos-privd` 均在运行；输出模式为 `1080x2340@119.94`，虚拟缩放 `3`（逻辑分辨率 `360x780`）。已移除 Phosh/Phoc/squeekboard；Docked/Desktop 融合已禁用（`convergenceModeEnabled=false`，已移除 `org.kde.plasma.quicksetting.docked`）。 |
| **显示输出** | 正常工作。wlhost 路径使用共享内存帧（`ONEOS_FRAMES=copy`、`X400_NOFD=1`），避免了之前的 `vkAllocateMemory -13` swapchain 失败，并通过 SurfaceFlinger 呈现 KWin 虚拟输出。 |
| **返回 One UI** | 返回路径已就绪（`return_to_oneui.sh`，以及同时按住音量上 + 音量下 3 秒）；完整往返验证尚待进行。 |
| **硬件组** | `audio`、`input`、`shortcuts`、`radio`、`user`、`sensors`。扬声器播放已实际可用（`x400-audiod` + `x400-pwbridge` + `audioserver` + `x400-setvol`）；麦克风路径仍在开发中（RMS 为零 / 反复重连）。`camera` 暂时排除在外。 |

### 目前已可用的功能

- Rootfs 构建、打包和部署到 `/data/local/tmp/oneos`（不写入 `/data/local/tmp` 之外的任何位置）。
- 通过 `radv-xclipse` 和 Zink 在 Xclipse 550 上实现完整的 Vulkan + OpenGL/EGL，并已在 chroot 内验证。
- OneOS 会话接管：`oneos_switch.sh` 完成预检（`=== TAKEOVER LAUNCHED SUCCESSFULLY ===`），启动 `guest_start.sh`，挂载 Arch rootfs，并启动 KWin + KDE Plasma Mobile。
- 通过 wlhost 共享内存帧（`ONEOS_FRAMES=copy`、`X400_NOFD=1`）输出显示：`1080x2340` 的 KWin 虚拟输出通过 SurfaceFlinger 呈现，KDE Plasma Mobile 实时渲染。
- 扬声器音频播放：`x400-audiod`（Android，AAudio）+ `x400-pwbridge`（guest）+ `audioserver`，由 `x400-setvol` 应用 STREAM_MUSIC 的 range/index。
- Xwayland 由 KWin 提供（`--xwayland`），而非独立的 X 服务器。

### 已知限制 / 开发中

- **麦克风路径。** 扬声器播放可用，但麦克风仍表现为 RMS 为零并反复重连。
- **暂不支持摄像头。** `camera` 组暂时排除，本 v1 镜像也跳过 `mobile-config-firefox`（`radio` 组已部署，但蜂窝集成尚未验证）。
- **Docked/Desktop 融合** 在 `plasmamobilerc` 中有意禁用（仅手机模式）。
- **不使用 libhybris。** 厂商 Android GPU 二进制保持原样且未被使用。
- **不支持 S Pen**（`HAS_PEN=0`）。
- **本 v1 镜像跳过 `mobile-config-firefox`。**
- **预检占位文件。** `devices/a57/overlays/services_patched.jar` 和 `guards.txt` 是为了让 `oneos_switch.sh` 预检接受 A57 构建所需的小型占位文件；Linux 客户机从不加载或执行该 jar。它们不是功能性的 Android 端补丁。
- **设备上的构建状态较大**（rootfs 源码树约 5.1 GiB，另加镜像）。它位于 `/data/local/tmp/guloso-build`，镜像验证后可删除。
- **Windows 路径注意：** 当仓库路径包含空格时 `deploy.sh` 会出错；如有需要请使用较短的无空格路径（例如 junction/符号链接）。

---

## 硬件

以下信息均在设备上以只读方式探测得到（完整说明见 [devices/a57/HARDWARE.md](../devices/a57/HARDWARE.md)）。

| 组件 | 详情 |
| --- | --- |
| 设备 | Samsung Galaxy A57 5G（`SM-A576B`，`ro.product.device=a57x`） |
| SoC | Exynos `s5e8865`（`ro.board.platform=erd8865`） |
| GPU | Samsung Xclipse 550（`10e00000.sgpu`），节点 `/dev/dri/card0`、`/dev/dri/renderD128`、`/dev/dri/renderD129` |
| 屏幕 | `1080x2340`，120 Hz，密度 450；`/sys/class/drm/card1-DSI-1`（`exynos-drm`） |
| 系统 / 内核 | 基于 Android 17（SDK 37）的 One UI，内核 `6.12.69-android16-6-pab97488-abogkiA576BXXU6BZIE-4k` |
| Root | KernelSU（`u:r:ksu:s0`），SELinux Enforcing |
| 显示后端 | `wlhost` — KWin `--virtual` → PipeWire `capture` → `X400Display` → SurfaceFlinger |
| GPU 后端 | `radv-xclipse` Vulkan ICD + Mesa Zink 提供 OpenGL/EGL |
| 缩放 | `3`（整数）→ 逻辑 `360x780` |
| 输入 | `sec_touchscreen`、`gpio_keys`、`s2mpu15-power-keys`；无 S Pen |
| 温控 | 监控 `CPUCL2` 温度区，上限 80 °C，步进 1.92 GHz |

---

## 工作原理

1. **不刷写。** rootfs 是位于 `/data/local/tmp/oneos/system.raw` 的直接读写 ext4 镜像。不会写入 `/system`、`/vendor` 或任何分区。
2. **原地交接。** `oneos_switch.sh` 停止需要替换的 One UI 组件，并在共享内核/`/dev`/网络命名空间中启动 `guest_start.sh`，将 Arch rootfs 挂载为客户机根目录（chroot）。实际由 One UI 的内核完成工作；客户机不启动自己的内核。
3. **图形。** 客户机通过 `/dev/dri/renderD128` 和 glibc 版 `radv-xclipse` Vulkan ICD 使用 Xclipse 550。Qt/KWin/Plasma Mobile 及 Xwayland 应用通过 Mesa 的 Zink Gallium 驱动在该 Vulkan ICD 之上使用 OpenGL/EGL；原生 Vulkan 应用直接使用 RADV。
4. **显示路径（`wlhost`）。** KWin 以 `--virtual --xwayland` 在 `1080x2340` 下运行并离屏渲染。`capture` 通过 KWin 的 screencast 协议请求 PipeWire 流，并通过 socket 将共享内存帧（`ONEOS_FRAMES=copy`、`X400_NOFD=1`）传给 Android 侧的 `X400Display` 辅助程序（`app_process` + `libx400display.so`），由它合成到 One UI 之上的 SurfaceFlinger 图层。
5. **返回 One UI。** `return_to_oneui.sh`（或同时按住**音量上 + 音量下** 3 秒）会停止客户机会话、恢复 SurfaceFlinger，并把显示交还给 One UI。

---

## 前置条件

- 运行 One UI 且 **KernelSU** root 正常工作的 Samsung Galaxy A57 5G（`SM-A576B`）。
- 已启用并授权 USB 调试（强烈建议使用 USB 连接；交接期间 Wi-Fi ADB 不太可靠）。
- `/data/local/tmp` 下有足够可用空间（构建树约 6–11 GB，另加 10 GB 镜像；打包期间需要更多）。
- 构建/运行会话期间请保持手机充电。
- 在设备上构建需要：root shell（`su`）以及设备可访问网络。

---

## 构建

### 方案 A：在手机本机原生构建（本次 bring-up 使用）

A57 的 rootfs 可以直接在手机上的 Arch Linux ARM chroot 中构建（同架构，无需模拟）。所有内容位于 `/data/local/tmp/guloso-build`，并通过 `state/` 中的阶段标记支持断点续建。

构建脚本为 [devices/a57/ondevice/ondevice-build.sh](../devices/a57/ondevice/ondevice-build.sh)。脚本头部列出了需要先推送到 `/data/local/tmp/guloso-build/assets/` 的资源：

```text
ArchLinuxARM-aarch64-latest.tar.gz
PACKAGES
image-conf/  hooks/  kwinrc-keyboard
qml/         radv/
ondevice-build.sh  stage-base.sh  stage-install.sh  stage-config.sh
```

然后在手机上以 root 身份运行：

```sh
sh /data/local/tmp/guloso-build/assets/ondevice-build.sh
```

阶段：`extracted` → `base`（pacman 密钥环 + `pacman -Syu`）→ `pkgs`（Plasma Mobile 软件包集合）→ `configured`（radv-xclipse、WirePlumber/PipeWire 配置、QML 修复、locale）→ `packed`。脚本会把 rootfs 打包到 `/data/local/tmp/oneos/system.raw`，写入 `rootfs.id`（SHA-256）和 `rootfs.distro`（`plasma-mobile`），并在接受镜像前运行 `e2fsck -fn`。

在参考设备上，最终生成的镜像为：

- 已安装 `705` 个软件包；
- `system.raw` 表观大小 `10,737,418,240` 字节，SHA-256 `628f16f6ee148922af91fe8fa09bbfe52323f5964c293b10b52834a4c7c32f0d`；
- `rootfs.distro` = `plasma-mobile`。

### 方案 B：在 Linux 主机上构建

共享的 Plasma Mobile 构建脚本会生成相同的 Arch Linux ARM + Plasma Mobile rootfs，并默认安装固定版本的 `radv-xclipse` Vulkan ICD：

```sh
sh linux/common/check-device.sh --all
sh linux/distros/plasma-mobile/build-rootfs.sh --ext4 --gzip
# 使用 --no-radv-xclipse 可跳过 Xclipse ICD。
```

`radv-xclipse` 的版本、Mesa 版本、commit、URL 和 SHA-256 固定在 [linux/distros/radv-xclipse/VERSIONS.env](../linux/distros/radv-xclipse/VERSIONS.env)。完整技术栈和环境变量参考见 [docs/linux/README.md](linux/README.md)。

---

## 部署与运行

在仓库根目录下、手机通过 ADB 连接时，验证设备配置并部署运行时/脚本：

```sh
# 1. 验证所有设备配置
sh linux/common/check-device.sh --all

# 2. 为 A57 配置部署运行时 + 脚本
sh linux/common/deploy.sh --device a57 --distro plasma-mobile
```

当 rootfs 已在手机上构建完成且 `system.raw` 已位于 `/data/local/tmp/oneos` 时，本次 bring-up 使用的仅脚本部署方式为：

```sh
sh linux/common/deploy.sh --device a57 --distro plasma-mobile --scripts-only --allow-unstamped
```

启动 Linux 会话（原地模式，手动返回）：

```sh
adb shell su -c 'ONEOS_RETURN_MODE=inplace sh /data/local/tmp/oneos/oneos_switch.sh'
```

随时返回 One UI：

- 在手机上同时按住**音量上 + 音量下** 3 秒，或
- 在 Linux 中使用 **Back to One UI** 操作，或
- 通过 ADB：

```sh
adb shell su -c 'ONEOS_RETURN_MODE=inplace sh /data/local/tmp/oneos/return_to_oneui.sh'
```

### 客户机内快速验证

```sh
# Xclipse 550 上的 Vulkan（chroot 内）
VK_ICD_FILENAMES=/usr/share/vulkan/icd.d/radeon_xclipse_icd.aarch64.json vulkaninfo --summary

# 通过 Zink 使用 OpenGL/EGL
MESA_LOADER_DRIVER_OVERRIDE=zink eglinfo -B
```

---

## 仓库结构（A57 相关）

```text
.
├── devices/a57/
│   ├── HARDWARE.md            # 硬件探测说明 + bring-up 状态
│   ├── device.env             # A57 配置（wlhost、radv-xclipse、scale 3、硬件组）
│   ├── ondevice/              # 手机本机原生 Arch + Plasma Mobile rootfs 构建脚本
│   └── overlays/              # oneos_switch.sh 的预检占位文件
├── linux/
│   ├── distros/radv-xclipse/  # 固定版 radv-xclipse 元数据 + 下载脚本
│   ├── distros/plasma-mobile/ # 共享 Arch + Plasma Mobile rootfs 构建脚本
│   ├── display/               # KWin virtual + capture + X400Display（wlhost 路径）
│   ├── session/               # KDE / Plasma Mobile 会话启动脚本
│   ├── common/                # deploy.sh、check-device.sh、guest_start、session-inner
│   └── services/              # 共享硬件组（input、sensors、user 等）
├── switcher/                  # OneOS 原地交接与返回 One UI 引擎
├── docs/
│   ├── README.md              # 英文
│   ├── README.pt-BR.md        # 葡萄牙语（巴西）
│   ├── README.es.md           # 西班牙语
│   ├── README.zh-CN.md        # 本文件（简体中文）
│   ├── README.ru.md           # 俄语
│   ├── UPSTREAM_LINUX_README.md   # 原 OneOS Linux README（S25 / X400 参考）
│   ├── linux/README.md        # OneOS Linux 技术栈指南
│   └── UPSTREAM_ANDROID_README.md # 原上游 Android OneOS README
├── SECURITY.md                # 威胁模型、SELinux 域、KDP 处理、存储默认值
├── CREDITS.md                 # 上游及第三方署名
└── LICENSE                    # Apache-2.0
```

---

## 文档

- [devices/a57/HARDWARE.md](../devices/a57/HARDWARE.md) — Galaxy A57 5G 硬件探测说明与 bring-up 状态
- [devices/a57/device.env](../devices/a57/device.env) — A57 设备配置
- [docs/linux/README.md](linux/README.md) — OneOS Linux 技术栈架构、`ONEOS_*` 变量与构建流程
- [docs/UPSTREAM_LINUX_README.md](UPSTREAM_LINUX_README.md) — 原 OneOS Linux README（Galaxy S25 / X400 参考）
- [docs/UPSTREAM_ANDROID_README.md](UPSTREAM_ANDROID_README.md) — 原上游 Android OneOS README
- [SECURITY.md](../SECURITY.md) — 安全模型与存储隔离
- [CREDITS.md](../CREDITS.md) — 署名与第三方许可证

---

## 致谢

- **DirtyFrag** — 最初的 `A57-Arch` 仓库（“Arch Linux direto no SM-A576B, testado no proprio Device com DirtyFrag [WIP]”），本项目由此起步。
- **[crisazas/OneOS](https://github.com/crisazas/OneOS)** — OneOS Linux，本分支所依赖的原地容器交接与显示技术栈。
- **Fahad Ali Javed** — 最初的 [OneOS](https://github.com/fahadalijaved/OneOS)；**WeWaffles** — [OneLineage](https://github.com/WeWaffles/OneLineage)。
- **[JimVulkan/radv-xclipse](https://github.com/JimVulkan/radv-xclipse)** — 面向 Samsung Xclipse GPU 的 RADV Vulkan 驱动构建。
- **KDE Plasma Mobile**、**Arch Linux ARM**、**Mesa** 以及 [CREDITS.md](../CREDITS.md) 和 [NOTICE](../NOTICE) 中列出的其他上游项目。

采用 **Apache-2.0** 许可证；见 [LICENSE](../LICENSE)。
