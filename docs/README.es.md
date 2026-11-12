# OneA57 — Arch Linux + KDE Plasma Mobile en el Galaxy A57 5G

**Idiomas:** [English](README.md) · [Português (Brasil)](README.pt-BR.md) · **Español** · [简体中文](README.zh-CN.md) · [Русский](README.ru.md)

<p align="center">
  <img alt="Estado: En desarrollo" src="https://img.shields.io/badge/estado-en%20desarrollo-orange?style=flat-square&labelColor=2B3445">
  <img alt="Arch Linux ARM" src="https://img.shields.io/badge/Arch%20Linux%20ARM-aarch64-1793D1?style=flat-square&labelColor=2B3445">
  <img alt="KDE Plasma Mobile" src="https://img.shields.io/badge/KDE-Plasma%20Mobile-1D99F3?style=flat-square&labelColor=2B3445">
  <img alt="GPU: radv-xclipse + Zink" src="https://img.shields.io/badge/GPU-radv--xclipse%20%2B%20Zink-10B981?style=flat-square&labelColor=2B3445">
  <img alt="Root: KernelSU" src="https://img.shields.io/badge/root-KernelSU-1C5FD6?style=flat-square&labelColor=2B3445">
  <img alt="Licencia: Apache-2.0" src="https://img.shields.io/badge/license-Apache--2.0-64748B?style=flat-square&labelColor=2B3445">
</p>

**OneA57** es la familia de ROMs alternativas — **Arch Linux**, **AxionAOSP** y más — para el **Samsung Galaxy A57 5G (`SM-A576B`, Exynos `s5e8865`, Xclipse 550)**. Esta primera ROM es un fork de puesta en marcha (bring-up) de [OneOS Linux](https://github.com/crisazas/OneOS) y arranca un **Arch Linux ARM (aarch64)** completo con **KDE Plasma Mobile** — usando el driver Vulkan **radv-xclipse** y **Zink** de Mesa para OpenGL/EGL — directamente sobre el kernel de One UI, desde una imagen ext4 en `/data/local/tmp/oneos/system.raw`, **sin flashear ninguna partición ni modificar las imágenes de arranque de Android**. One UI permanece intacta y se puede volver a ella cuando se quiera.

> [!WARNING]
> **Software experimental.** OneA57 opera como root para realizar el traspaso de contenedor in-place sobre el kernel de One UI. Haz siempre una copia de seguridad de tus datos antes de probar. Por defecto, el almacenamiento interno de One UI se monta en solo lectura. Nada de esto está afiliado ni respaldado por Samsung, Google o AMD. Lee [SECURITY.md](../SECURITY.md) antes de habilitar la escritura en `/mnt/oneui`.

---

## Estado del proyecto (bring-up del A57)

| Área | Estado |
| --- | --- |
| **Perfil del dispositivo** | Listo. `devices/a57/device.env`, `devices/a57/HARDWARE.md`; `sh linux/common/check-device.sh --all` pasa. |
| **Rootfs** | Listo. Arch Linux ARM + KDE Plasma Mobile compilado **nativamente en el teléfono** (en un chroot en el dispositivo, sin QEMU), 705 paquetes; `system.raw` ocupa 10.737.418.240 bytes (~5,1 GiB en disco) con SHA-256 `628f16f6ee148922af91fe8fa09bbfe52323f5964c293b10b52834a4c7c32f0d`. |
| **GPU** | Funcionando. `radv-xclipse` v1.9.5 (Mesa 27.0.0-devel, commit `1fb017b`) instalado como `/usr/lib/xclipse/libvulkan_radeon.so` con ICD `radeon_xclipse_icd.aarch64.json`, abriendo `/dev/dri/renderD128`. `vulkaninfo` informa `AMD Radeon Graphics (RADV TRITON)` (vendor `0x144d`, device `0x3300100`). OpenGL/EGL mediante Mesa Zink: EGL 1.5, GL 4.6, GLES 3.2. |
| **Inicio de sesión** | Funcionando. KWin 6.8.4 (`--virtual --xwayland`), shell KDE Plasma Mobile (`plasmashell -p org.kde.plasma.mobileshell`), teclado de Plasma, PipeWire/WirePlumber, D-Bus, `systemd --user` y `oneos-privd` se ejecutan; el modo de salida es `1080x2340@119.94` con escala virtual `3` (`360x780` lógicos). Se eliminaron Phosh/Phoc/squeekboard; la convergencia Docked/Desktop está desactivada (`convergenceModeEnabled=false`, `org.kde.plasma.quicksetting.docked` eliminado). |
| **Salida de vídeo** | Funcionando. La ruta wlhost usa cuadros en memoria compartida (`ONEOS_FRAMES=copy`, `X400_NOFD=1`), lo que evita el fallo anterior de swapchain `vkAllocateMemory -13`, y presenta la salida virtual de KWin a través de SurfaceFlinger. |
| **Volver a One UI** | La ruta de retorno está preparada (`return_to_oneui.sh`, además de mantener Volumen Arriba + Volumen Abajo durante 3 s); falta la verificación completa de ida y vuelta. |
| **Grupos de hardware** | `audio`, `input`, `shortcuts`, `radio`, `user`, `sensors`. La reproducción por altavoz funciona en vivo (`x400-audiod` + `x400-pwbridge` + `audioserver` + `x400-setvol`); la ruta del micrófono sigue en desarrollo (RMS cero / bucles de reconexión). `camera` queda excluido por ahora. |

### Lo que ya funciona

- Compilación, empaquetado y despliegue del rootfs en `/data/local/tmp/oneos` (sin escrituras fuera de `/data/local/tmp`).
- Stack completo de Vulkan + OpenGL/EGL en la Xclipse 550 mediante `radv-xclipse` y Zink, verificado dentro del chroot.
- Toma de control de la sesión OneOS: `oneos_switch.sh` completa el preflight (`=== TAKEOVER LAUNCHED SUCCESSFULLY ===`), inicia `guest_start.sh`, monta el rootfs Arch y lanza KWin + KDE Plasma Mobile.
- Salida de vídeo por wlhost con cuadros en memoria compartida (`ONEOS_FRAMES=copy`, `X400_NOFD=1`): la salida virtual `1080x2340` de KWin se presenta a través de SurfaceFlinger con KDE Plasma Mobile renderizando en vivo.
- Reproducción de audio por altavoz: `x400-audiod` (Android, AAudio) + `x400-pwbridge` (guest) + `audioserver` con `x400-setvol` aplicando el range/index de STREAM_MUSIC.
- Xwayland lo proporciona KWin (`--xwayland`), no un servidor X independiente.

### Limitaciones conocidas / en desarrollo

- **Ruta del micrófono.** La reproducción por altavoz funciona, pero el micrófono sigue mostrando RMS cero y bucles de reconexión.
- **Sin cámara por ahora.** El grupo `camera` queda excluido por ahora, y `mobile-config-firefox` se omite en esta imagen v1 (el grupo `radio` está preparado, pero la integración celular no está verificada).
- **La convergencia Docked/Desktop** está desactivada a propósito en `plasmamobilerc` (solo modo teléfono).
- **Sin libhybris.** Los blobs de GPU del fabricante de Android quedan intactos y sin usar.
- **Sin S Pen** (`HAS_PEN=0`).
- **Se omite `mobile-config-firefox`** en esta imagen v1.
- **Overlays provisionales de preflight.** `devices/a57/overlays/services_patched.jar` y `guards.txt` son pequeños placeholders necesarios para que el preflight de `oneos_switch.sh` acepte la build del A57; el guest de Linux nunca carga ni ejecuta el jar. No son un parche funcional del lado Android.
- **El estado de compilación en el dispositivo es grande** (~5,1 GiB del árbol del rootfs junto a la imagen). Permanece en `/data/local/tmp/guloso-build` y se puede borrar cuando la imagen esté verificada.
- **Aviso sobre rutas en Windows:** `deploy.sh` falla cuando la ruta del repositorio contiene espacios; usa una ruta corta sin espacios (por ejemplo, una junction/symlink) si es necesario.

---

## Hardware

Sondeado en solo lectura en el dispositivo (consulta [devices/a57/HARDWARE.md](../devices/a57/HARDWARE.md) para las notas completas).

| Componente | Detalle |
| --- | --- |
| Dispositivo | Samsung Galaxy A57 5G (`SM-A576B`, `ro.product.device=a57x`) |
| SoC | Exynos `s5e8865` (`ro.board.platform=erd8865`) |
| GPU | Samsung Xclipse 550 (`10e00000.sgpu`), nodos `/dev/dri/card0`, `/dev/dri/renderD128`, `/dev/dri/renderD129` |
| Pantalla | `1080x2340`, 120 Hz, densidad 450; `/sys/class/drm/card1-DSI-1` (`exynos-drm`) |
| SO / kernel | One UI sobre Android 17 (SDK 37), kernel `6.12.69-android16-6-pab97488-abogkiA576BXXU6BZIE-4k` |
| Root | KernelSU (`u:r:ksu:s0`), SELinux Enforcing |
| Backend de visualización | `wlhost` — KWin `--virtual` → PipeWire `capture` → `X400Display` → SurfaceFlinger |
| Backend de GPU | ICD Vulkan `radv-xclipse` + Mesa Zink para OpenGL/EGL |
| Escala | `3` (entera) → `360x780` lógicos |
| Entrada | `sec_touchscreen`, `gpio_keys`, `s2mpu15-power-keys`; sin S Pen |
| Térmico | Zona `CPUCL2` vigilada, límite de 80 °C, paso de 1,92 GHz |

---

## Cómo funciona

1. **Sin flasheo.** El rootfs es una imagen ext4 de lectura/escritura directa en `/data/local/tmp/oneos/system.raw`. No se escribe nada en `/system`, `/vendor` ni en ninguna partición.
2. **Traspaso in-place.** `oneos_switch.sh` detiene las partes de One UI que necesita reemplazar e inicia `guest_start.sh` dentro de un espacio de nombres compartido de kernel/`/dev`/red, con el rootfs Arch montado como raíz del guest (chroot). El kernel de One UI hace el trabajo; el guest no arranca su propio kernel.
3. **Gráficos.** El guest expone la Xclipse 550 mediante `/dev/dri/renderD128` con el ICD Vulkan `radv-xclipse` (glibc). Qt/KWin/Plasma Mobile y las apps Xwayland usan OpenGL/EGL a través del driver Gallium Zink de Mesa sobre ese ICD Vulkan; las apps Vulkan nativas usan RADV directamente.
4. **Ruta de visualización (`wlhost`).** KWin se ejecuta con `--virtual --xwayland` a `1080x2340` y renderiza fuera de pantalla. `capture` pide al protocolo de screencast de KWin un stream PipeWire y pasa cuadros en memoria compartida (`ONEOS_FRAMES=copy`, `X400_NOFD=1`) por un socket al helper `X400Display` del lado Android (`app_process` + `libx400display.so`), que compone en una capa de SurfaceFlinger por encima de One UI.
5. **Volver a One UI.** `return_to_oneui.sh` (o mantener **Volumen Arriba + Volumen Abajo** durante 3 segundos) detiene la sesión del guest, restaura SurfaceFlinger y devuelve la pantalla a One UI.

---

## Requisitos

- Samsung Galaxy A57 5G (`SM-A576B`) con One UI y root mediante **KernelSU** funcionando.
- Depuración USB habilitada y autorizada (se recomienda encarecidamente la conexión USB; ADB por Wi-Fi es menos fiable durante el traspaso).
- Suficiente espacio libre en `/data/local/tmp` (~6–11 GB para el árbol de compilación más la imagen de 10 GB; más durante el empaquetado).
- Mantén el teléfono cargando durante la compilación/sesión.
- Para compilar en el dispositivo: shell root (`su`) y acceso a red desde el teléfono.

---

## Compilación

### Opción A: Compilar nativamente en el teléfono (usado en este bring-up)

El rootfs del A57 se puede compilar directamente en el teléfono dentro de un chroot de Arch Linux ARM (misma arquitectura, sin emulación). Todo vive en `/data/local/tmp/guloso-build` y se puede reanudar mediante marcadores de etapa en `state/`.

El script de compilación es [devices/a57/ondevice/ondevice-build.sh](../devices/a57/ondevice/ondevice-build.sh). Su cabecera lista los recursos que deben enviarse primero a `/data/local/tmp/guloso-build/assets/`:

```text
ArchLinuxARM-aarch64-latest.tar.gz
PACKAGES
image-conf/  hooks/  kwinrc-keyboard
qml/         radv/
ondevice-build.sh  stage-base.sh  stage-install.sh  stage-config.sh
```

Después, en el teléfono como root:

```sh
sh /data/local/tmp/guloso-build/assets/ondevice-build.sh
```

Etapas: `extracted` → `base` (llavero de pacman + `pacman -Syu`) → `pkgs` (conjunto de paquetes de Plasma Mobile) → `configured` (radv-xclipse, configuración de WirePlumber/PipeWire, correcciones QML, locale) → `packed`. El script empaqueta el rootfs en `/data/local/tmp/oneos/system.raw`, escribe `rootfs.id` (SHA-256) y `rootfs.distro` (`plasma-mobile`), y ejecuta `e2fsck -fn` antes de aceptar la imagen.

En el dispositivo de referencia, la imagen resultante fue:

- `705` paquetes instalados;
- tamaño aparente de `system.raw`: `10.737.418.240` bytes, SHA-256 `628f16f6ee148922af91fe8fa09bbfe52323f5964c293b10b52834a4c7c32f0d`;
- `rootfs.distro` = `plasma-mobile`.

### Opción B: Compilar en un host Linux

El builder compartido de Plasma Mobile produce el mismo rootfs Arch Linux ARM + Plasma Mobile e, por defecto, instala el ICD Vulkan `radv-xclipse` fijado:

```sh
sh linux/common/check-device.sh --all
sh linux/distros/plasma-mobile/build-rootfs.sh --ext4 --gzip
# Usa --no-radv-xclipse para omitir el ICD de Xclipse.
```

La release de `radv-xclipse`, la versión de Mesa, el commit, la URL y el SHA-256 están fijados en [linux/distros/radv-xclipse/VERSIONS.env](../linux/distros/radv-xclipse/VERSIONS.env). Consulta [docs/linux/README.md](linux/README.md) para el stack completo y la referencia de variables de entorno.

---

## Despliegue y ejecución

Valida el perfil del dispositivo y despliega el runtime/los scripts (desde la raíz del repositorio, con el teléfono conectado por ADB):

```sh
# 1. Validar todos los perfiles de dispositivo
sh linux/common/check-device.sh --all

# 2. Desplegar runtime + scripts para el perfil A57
sh linux/common/deploy.sh --device a57 --distro plasma-mobile
```

Cuando el rootfs se compiló en el teléfono y `system.raw` ya está en `/data/local/tmp/oneos`, la ruta de despliegue solo de scripts usada en el bring-up es:

```sh
sh linux/common/deploy.sh --device a57 --distro plasma-mobile --scripts-only --allow-unstamped
```

Inicia la sesión de Linux (in-place, retorno manual):

```sh
adb shell su -c 'ONEOS_RETURN_MODE=inplace sh /data/local/tmp/oneos/oneos_switch.sh'
```

Vuelve a One UI en cualquier momento:

- mantén **Volumen Arriba + Volumen Abajo** durante 3 segundos en el teléfono, o
- dentro de Linux, usa la acción **Back to One UI**, o
- por ADB:

```sh
adb shell su -c 'ONEOS_RETURN_MODE=inplace sh /data/local/tmp/oneos/return_to_oneui.sh'
```

### Verificación rápida dentro del guest

```sh
# Vulkan en la Xclipse 550 (dentro del chroot)
VK_ICD_FILENAMES=/usr/share/vulkan/icd.d/radeon_xclipse_icd.aarch64.json vulkaninfo --summary

# OpenGL/EGL mediante Zink
MESA_LOADER_DRIVER_OVERRIDE=zink eglinfo -B
```

---

## Estructura del repositorio (relevante para el A57)

```text
.
├── devices/a57/
│   ├── HARDWARE.md            # Notas del sondeo de hardware + estado del bring-up
│   ├── device.env             # Perfil A57 (wlhost, radv-xclipse, escala 3, grupos)
│   ├── ondevice/              # Builder nativo de rootfs Arch + Plasma Mobile en el teléfono
│   └── overlays/              # Placeholders de preflight para oneos_switch.sh
├── linux/
│   ├── distros/radv-xclipse/  # Metadatos + script de descarga del radv-xclipse fijado
│   ├── distros/plasma-mobile/ # Builder compartido del rootfs Arch + Plasma Mobile
│   ├── display/               # KWin virtual + capture + X400Display (ruta wlhost)
│   ├── session/               # Launcher de la sesión KDE / Plasma Mobile
│   ├── common/                # deploy.sh, check-device.sh, guest_start, session-inner
│   └── services/              # Grupos de hardware compartidos (input, sensors, user, ...)
├── switcher/                  # Motor de traspaso in-place y retorno a One UI
├── docs/
│   ├── README.md              # Inglés
│   ├── README.pt-BR.md        # Portugués (Brasil)
│   ├── README.es.md           # Este archivo (Español)
│   ├── README.zh-CN.md        # Chino simplificado
│   ├── README.ru.md           # Ruso
│   ├── UPSTREAM_LINUX_README.md   # README anterior de OneOS Linux (referencia S25/X400)
│   ├── linux/README.md        # Guía del stack OneOS Linux
│   └── UPSTREAM_ANDROID_README.md # README original de OneOS Android upstream
├── SECURITY.md                # Modelo de amenazas, dominio SELinux, KDP, valores de almacenamiento
├── CREDITS.md                 # Atribuciones upstream y de terceros
└── LICENSE                    # Apache-2.0
```

---

## Documentación

- [devices/a57/HARDWARE.md](../devices/a57/HARDWARE.md) — notas del sondeo de hardware del Galaxy A57 5G y estado del bring-up
- [devices/a57/device.env](../devices/a57/device.env) — perfil del dispositivo A57
- [docs/linux/README.md](linux/README.md) — arquitectura del stack OneOS Linux, variables `ONEOS_*` y flujo de compilación
- [docs/UPSTREAM_LINUX_README.md](UPSTREAM_LINUX_README.md) — README original de OneOS Linux (referencia Galaxy S25 / X400)
- [docs/UPSTREAM_ANDROID_README.md](UPSTREAM_ANDROID_README.md) — README original de OneOS Android upstream
- [SECURITY.md](../SECURITY.md) — modelo de seguridad y aislamiento de almacenamiento
- [CREDITS.md](../CREDITS.md) — créditos y licencias de terceros

---

## Créditos

- **DirtyFrag** — repositorio original `A57-Arch` ("Arch Linux direto no SM-A576B, testado no proprio Device com DirtyFrag [WIP]"), que inició este port.
- **[crisazas/OneOS](https://github.com/crisazas/OneOS)** — OneOS Linux, el traspaso in-place de contenedor y el stack de visualización sobre los que se basa este fork.
- **Fahad Ali Javed** — [OneOS](https://github.com/fahadalijaved/OneOS) original; **WeWaffles** — [OneLineage](https://github.com/WeWaffles/OneLineage).
- **[JimVulkan/radv-xclipse](https://github.com/JimVulkan/radv-xclipse)** — builds del driver Vulkan RADV para las GPU Samsung Xclipse.
- **KDE Plasma Mobile**, **Arch Linux ARM**, **Mesa** y los demás proyectos upstream listados en [CREDITS.md](../CREDITS.md) y [NOTICE](../NOTICE).

Licenciado bajo **Apache-2.0**; consulta [LICENSE](../LICENSE).
