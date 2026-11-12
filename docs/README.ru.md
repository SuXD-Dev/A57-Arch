# OneA57 — Arch Linux + KDE Plasma Mobile на Galaxy A57 5G

**Языки:** [English](README.md) · [Português (Brasil)](README.pt-BR.md) · [Español](README.es.md) · [简体中文](README.zh-CN.md) · **Русский**

<p align="center">
  <img alt="Статус: в разработке" src="https://img.shields.io/badge/status-work%20in%20progress-orange?style=flat-square&labelColor=2B3445">
  <img alt="Arch Linux ARM" src="https://img.shields.io/badge/Arch%20Linux%20ARM-aarch64-1793D1?style=flat-square&labelColor=2B3445">
  <img alt="KDE Plasma Mobile" src="https://img.shields.io/badge/KDE-Plasma%20Mobile-1D99F3?style=flat-square&labelColor=2B3445">
  <img alt="GPU: radv-xclipse + Zink" src="https://img.shields.io/badge/GPU-radv--xclipse%20%2B%20Zink-10B981?style=flat-square&labelColor=2B3445">
  <img alt="Root: KernelSU" src="https://img.shields.io/badge/root-KernelSU-1C5FD6?style=flat-square&labelColor=2B3445">
  <img alt="Лицензия: Apache-2.0" src="https://img.shields.io/badge/license-Apache--2.0-64748B?style=flat-square&labelColor=2B3445">
</p>

**OneA57** — это семейство альтернативных ROM (**Arch Linux**, **AxionAOSP** и другие) для **Samsung Galaxy A57 5G (`SM-A576B`, Exynos `s5e8865`, Xclipse 550)**. Первая ROM — это форк [OneOS Linux](https://github.com/crisazas/OneOS) для первичного запуска (bring-up), который загружает полноценный **Arch Linux ARM (aarch64)** с **KDE Plasma Mobile** — используя драйвер Vulkan **radv-xclipse** и **Zink** из Mesa для OpenGL/EGL — прямо поверх ядра One UI, из ext4-образа в `/data/local/tmp/oneos/system.raw`, **без прошивки каких-либо разделов и без изменения загрузочных образов Android**. One UI остаётся нетронутой, и в неё можно вернуться в любой момент.

> [!WARNING]
> **Экспериментальное ПО.** OneA57 работает от имени root, выполняя передачу контейнера на месте (in-place) поверх ядра One UI. Перед тестированием обязательно сделайте резервную копию данных. По умолчанию внутреннее хранилище One UI монтируется только для чтения. Проект никак не связан с Samsung, Google или AMD и не поддерживается ими. Перед включением записи в `/mnt/oneui` прочитайте [SECURITY.md](../SECURITY.md).

---

## Статус проекта (bring-up A57)

| Область | Статус |
| --- | --- |
| **Профиль устройства** | Готово. `devices/a57/device.env`, `devices/a57/HARDWARE.md`; `sh linux/common/check-device.sh --all` проходит. |
| **Rootfs** | Готово. Arch Linux ARM + KDE Plasma Mobile собраны **нативно на самом телефоне** (в chroot на устройстве, без QEMU), 705 пакетов; `system.raw` — 10 737 418 240 байт (~5,1 ГиБ на диске), SHA-256 `628f16f6ee148922af91fe8fa09bbfe52323f5964c293b10b52834a4c7c32f0d`. |
| **GPU** | Работает. `radv-xclipse` v1.9.5 (Mesa 27.0.0-devel, коммит `1fb017b`) установлен как `/usr/lib/xclipse/libvulkan_radeon.so` с ICD `radeon_xclipse_icd.aarch64.json`, открывает `/dev/dri/renderD128`. `vulkaninfo` показывает `AMD Radeon Graphics (RADV TRITON)` (vendor `0x144d`, device `0x3300100`). OpenGL/EGL через Mesa Zink: EGL 1.5, GL 4.6, GLES 3.2. |
| **Запуск сессии** | Работает. KWin 6.8.4 (`--virtual --xwayland`), оболочка KDE Plasma Mobile (`plasmashell -p org.kde.plasma.mobileshell`), клавиатура Plasma, PipeWire/WirePlumber, D-Bus, `systemd --user` и `oneos-privd` работают; режим вывода — `1080x2340@119.94` с виртуальным масштабом `3` (логические `360x780`). Phosh/Phoc/squeekboard удалены; режим Docked/Desktop отключён (`convergenceModeEnabled=false`, `org.kde.plasma.quicksetting.docked` удалён). |
| **Вывод изображения** | Работает. Путь wlhost использует кадры в разделяемой памяти (`ONEOS_FRAMES=copy`, `X400_NOFD=1`), что обходит прежнюю ошибку swapchain `vkAllocateMemory -13`, и выводит виртуальный выход KWin через SurfaceFlinger. |
| **Возврат в One UI** | Механизм возврата подготовлен (`return_to_oneui.sh`, а также удержание Громкость вверх + Громкость вниз в течение 3 с); полная проверка цикла «туда-обратно» ещё не выполнена. |
| **Группы оборудования** | `audio`, `input`, `shortcuts`, `radio`, `user`, `sensors`. Вывод звука на динамик работает вживую (`x400-audiod` + `x400-pwbridge` + `audioserver` + `x400-setvol`); путь микрофона всё ещё в разработке (нулевой RMS / циклы переподключения). `camera` пока исключена. |

### Что уже работает

- Сборка, упаковка и развёртывание rootfs в `/data/local/tmp/oneos` (без записи за пределы `/data/local/tmp`).
- Полноценный стек Vulkan + OpenGL/EGL на Xclipse 550 через `radv-xclipse` и Zink, проверен внутри chroot.
- Перехват сессии OneOS: `oneos_switch.sh` проходит предварительную проверку (`=== TAKEOVER LAUNCHED SUCCESSFULLY ===`), запускает `guest_start.sh`, монтирует Arch rootfs и стартует KWin + KDE Plasma Mobile.
- Вывод изображения через wlhost с кадрами в разделяемой памяти (`ONEOS_FRAMES=copy`, `X400_NOFD=1`): виртуальный выход KWin `1080x2340` выводится через SurfaceFlinger, KDE Plasma Mobile рендерится вживую.
- Вывод звука на динамик: `x400-audiod` (Android, AAudio) + `x400-pwbridge` (guest) + `audioserver` с `x400-setvol`, применяющим range/index для STREAM_MUSIC.
- Xwayland предоставляется KWin (`--xwayland`), а не отдельным X-сервером.

### Известные ограничения / в разработке

- **Путь микрофона.** Вывод звука на динамик работает, но микрофон по-прежнему показывает нулевой RMS и циклы переподключения.
- **Пока нет камеры.** Группа `camera` пока исключена, а `mobile-config-firefox` пропущен в этом образе v1 (группа `radio` подготовлена, но интеграция сотовой связи не проверена).
- **Режим Docked/Desktop** намеренно отключён в `plasmamobilerc` (только режим телефона).
- **Без libhybris.** Проприетарные бинарники GPU из Android остаются нетронутыми и не используются.
- **Нет S Pen** (`HAS_PEN=0`).
- **`mobile-config-firefox` пропущен** в этом образе v1.
- **Временные заглушки для предварительной проверки.** `devices/a57/overlays/services_patched.jar` и `guards.txt` — небольшие заглушки, необходимые, чтобы предварительная проверка `oneos_switch.sh` приняла сборку A57; Linux-гость никогда не загружает и не исполняет этот jar. Это не функциональный патч для Android.
- **Состояние сборки на устройстве занимает много места** (~5,1 ГиБ дерева rootfs плюс образ). Оно находится в `/data/local/tmp/guloso-build` и может быть удалено после проверки образа.
- **Замечание о путях Windows:** `deploy.sh` ломается, если путь к репозиторию содержит пробелы; при необходимости используйте короткий путь без пробелов (например, junction/символическую ссылку).

---

## Аппаратное обеспечение

Считано с устройства в режиме только чтения (полные заметки — в [devices/a57/HARDWARE.md](../devices/a57/HARDWARE.md)).

| Компонент | Детали |
| --- | --- |
| Устройство | Samsung Galaxy A57 5G (`SM-A576B`, `ro.product.device=a57x`) |
| SoC | Exynos `s5e8865` (`ro.board.platform=erd8865`) |
| GPU | Samsung Xclipse 550 (`10e00000.sgpu`), узлы `/dev/dri/card0`, `/dev/dri/renderD128`, `/dev/dri/renderD129` |
| Экран | `1080x2340`, 120 Гц, плотность 450; `/sys/class/drm/card1-DSI-1` (`exynos-drm`) |
| ОС / ядро | One UI на Android 17 (SDK 37), ядро `6.12.69-android16-6-pab97488-abogkiA576BXXU6BZIE-4k` |
| Root | KernelSU (`u:r:ksu:s0`), SELinux Enforcing |
| Бэкенд вывода | `wlhost` — KWin `--virtual` → PipeWire `capture` → `X400Display` → SurfaceFlinger |
| Бэкенд GPU | Vulkan ICD `radv-xclipse` + Mesa Zink для OpenGL/EGL |
| Масштаб | `3` (целочисленный) → логические `360x780` |
| Ввод | `sec_touchscreen`, `gpio_keys`, `s2mpu15-power-keys`; без S Pen |
| Термоконтроль | Отслеживается зона `CPUCL2`, порог 80 °C, шаг 1,92 ГГц |

---

## Как это работает

1. **Без прошивки.** Rootfs — это ext4-образ с прямым доступом на запись в `/data/local/tmp/oneos/system.raw`. Ничего в `/system`, `/vendor` или любом разделе не записывается.
2. **Передача на месте (in-place).** `oneos_switch.sh` останавливает те части One UI, которые нужно заменить, и запускает `guest_start.sh` в общем пространстве имён ядра/`/dev`/сети, монтируя Arch rootfs как корень гостя (chroot). Всю работу выполняет ядро One UI; гость не загружает собственное ядро.
3. **Графика.** Гость получает доступ к Xclipse 550 через `/dev/dri/renderD128` с glibc-версией Vulkan ICD `radv-xclipse`. Qt/KWin/Plasma Mobile и приложения Xwayland используют OpenGL/EGL через Gallium-драйвер Mesa Zink поверх этого Vulkan ICD; нативные Vulkan-приложения используют RADV напрямую.
4. **Путь вывода (`wlhost`).** KWin запускается с `--virtual --xwayland` в разрешении `1080x2340` и рендерит вне экрана. `capture` запрашивает у протокола screencast KWin поток PipeWire и передаёт кадры в разделяемой памяти (`ONEOS_FRAMES=copy`, `X400_NOFD=1`) через сокет помощнику `X400Display` на стороне Android (`app_process` + `libx400display.so`), который композитит их в слой SurfaceFlinger поверх One UI.
5. **Возврат в One UI.** `return_to_oneui.sh` (или удержание **Громкость вверх + Громкость вниз** в течение 3 секунд) останавливает гостевую сессию, восстанавливает SurfaceFlinger и возвращает экран One UI.

---

## Требования

- Samsung Galaxy A57 5G (`SM-A576B`) с One UI и работающим root **KernelSU**.
- Включённая и разрешённая отладка по USB (настоятельно рекомендуется USB-подключение; ADB по Wi-Fi менее надёжен во время передачи).
- Достаточно свободного места в `/data/local/tmp` (~6–11 ГБ под дерево сборки плюс 10 ГБ образ; больше во время упаковки).
- Держите телефон на зарядке во время сборки/сессии.
- Для сборки на устройстве: root-оболочка (`su`) и доступ к сети с телефона.

---

## Сборка

### Вариант A: нативная сборка на телефоне (использована в этом bring-up)

Rootfs для A57 можно собрать прямо на телефоне в chroot Arch Linux ARM (та же архитектура, без эмуляции). Всё находится в `/data/local/tmp/guloso-build` и поддерживает возобновление по маркерам этапов в `state/`.

Скрипт сборки — [devices/a57/ondevice/ondevice-build.sh](../devices/a57/ondevice/ondevice-build.sh). В его заголовке перечислены ресурсы, которые нужно сначала отправить в `/data/local/tmp/guloso-build/assets/`:

```text
ArchLinuxARM-aarch64-latest.tar.gz
PACKAGES
image-conf/  hooks/  kwinrc-keyboard
qml/         radv/
ondevice-build.sh  stage-base.sh  stage-install.sh  stage-config.sh
```

Затем на телефоне от root:

```sh
sh /data/local/tmp/guloso-build/assets/ondevice-build.sh
```

Этапы: `extracted` → `base` (связка ключей pacman + `pacman -Syu`) → `pkgs` (набор пакетов Plasma Mobile) → `configured` (radv-xclipse, конфигурация WirePlumber/PipeWire, исправления QML, локаль) → `packed`. Скрипт упаковывает rootfs в `/data/local/tmp/oneos/system.raw`, записывает `rootfs.id` (SHA-256) и `rootfs.distro` (`plasma-mobile`) и запускает `e2fsck -fn` перед принятием образа.

На эталонном устройстве получился образ:

- установлено `705` пакетов;
- видимый размер `system.raw`: `10 737 418 240` байт, SHA-256 `628f16f6ee148922af91fe8fa09bbfe52323f5964c293b10b52834a4c7c32f0d`;
- `rootfs.distro` = `plasma-mobile`.

### Вариант B: сборка на Linux-хосте

Общий сборщик Plasma Mobile создаёт такой же rootfs Arch Linux ARM + Plasma Mobile и по умолчанию устанавливает закреплённый Vulkan ICD `radv-xclipse`:

```sh
sh linux/common/check-device.sh --all
sh linux/distros/plasma-mobile/build-rootfs.sh --ext4 --gzip
# Используйте --no-radv-xclipse, чтобы пропустить ICD Xclipse.
```

Релиз `radv-xclipse`, версия Mesa, коммит, URL и SHA-256 закреплены в [linux/distros/radv-xclipse/VERSIONS.env](../linux/distros/radv-xclipse/VERSIONS.env). Полный стек и справочник переменных окружения — в [docs/linux/README.md](linux/README.md).

---

## Развёртывание и запуск

Проверьте профиль устройства и разверните runtime/скрипты (из корня репозитория, при подключённом по ADB телефоне):

```sh
# 1. Проверить все профили устройств
sh linux/common/check-device.sh --all

# 2. Развернуть runtime + скрипты для профиля A57
sh linux/common/deploy.sh --device a57 --distro plasma-mobile
```

Если rootfs собран на телефоне и `system.raw` уже находится в `/data/local/tmp/oneos`, используется вариант развёртывания только скриптов, применённый в bring-up:

```sh
sh linux/common/deploy.sh --device a57 --distro plasma-mobile --scripts-only --allow-unstamped
```

Запуск Linux-сессии (in-place, ручной возврат):

```sh
adb shell su -c 'ONEOS_RETURN_MODE=inplace sh /data/local/tmp/oneos/oneos_switch.sh'
```

Возврат в One UI в любой момент:

- удерживайте **Громкость вверх + Громкость вниз** 3 секунды на телефоне, или
- внутри Linux используйте действие **Back to One UI**, или
- через ADB:

```sh
adb shell su -c 'ONEOS_RETURN_MODE=inplace sh /data/local/tmp/oneos/return_to_oneui.sh'
```

### Быстрая проверка внутри гостя

```sh
# Vulkan на Xclipse 550 (внутри chroot)
VK_ICD_FILENAMES=/usr/share/vulkan/icd.d/radeon_xclipse_icd.aarch64.json vulkaninfo --summary

# OpenGL/EGL через Zink
MESA_LOADER_DRIVER_OVERRIDE=zink eglinfo -B
```

---

## Структура репозитория (относящееся к A57)

```text
.
├── devices/a57/
│   ├── HARDWARE.md            # Заметки об оборудовании + статус bring-up
│   ├── device.env             # Профиль A57 (wlhost, radv-xclipse, масштаб 3, группы)
│   ├── ondevice/              # Нативный сборщик rootfs Arch + Plasma Mobile на телефоне
│   └── overlays/              # Заглушки предварительной проверки для oneos_switch.sh
├── linux/
│   ├── distros/radv-xclipse/  # Метаданные + скрипт загрузки закреплённого radv-xclipse
│   ├── distros/plasma-mobile/ # Общий сборщик rootfs Arch + Plasma Mobile
│   ├── display/               # KWin virtual + capture + X400Display (путь wlhost)
│   ├── session/               # Лаунчер сессии KDE / Plasma Mobile
│   ├── common/                # deploy.sh, check-device.sh, guest_start, session-inner
│   └── services/              # Общие группы оборудования (input, sensors, user, ...)
├── switcher/                  # Механизм in-place передачи и возврата в One UI
├── docs/
│   ├── README.md              # Английский
│   ├── README.pt-BR.md        # Португальский (Бразилия)
│   ├── README.es.md           # Испанский
│   ├── README.zh-CN.md        # Китайский (упрощённый)
│   ├── README.ru.md           # Этот файл (Русский)
│   ├── UPSTREAM_LINUX_README.md   # Прежний README OneOS Linux (справочно для S25/X400)
│   ├── linux/README.md        # Руководство по стеку OneOS Linux
│   └── UPSTREAM_ANDROID_README.md # Оригинальный README OneOS Android
├── SECURITY.md                # Модель угроз, домен SELinux, обработка KDP, настройки хранилища
├── CREDITS.md                 # Атрибуция upstream и сторонних проектов
└── LICENSE                    # Apache-2.0
```

---

## Документация

- [devices/a57/HARDWARE.md](../devices/a57/HARDWARE.md) — заметки об оборудовании Galaxy A57 5G и статус bring-up
- [devices/a57/device.env](../devices/a57/device.env) — профиль устройства A57
- [docs/linux/README.md](linux/README.md) — архитектура стека OneOS Linux, переменные `ONEOS_*` и процесс сборки
- [docs/UPSTREAM_LINUX_README.md](UPSTREAM_LINUX_README.md) — оригинальный README OneOS Linux (справочно для Galaxy S25 / X400)
- [docs/UPSTREAM_ANDROID_README.md](UPSTREAM_ANDROID_README.md) — оригинальный README OneOS Android
- [SECURITY.md](../SECURITY.md) — модель безопасности и изоляция хранилища
- [CREDITS.md](../CREDITS.md) — благодарности и сторонние лицензии

---

## Благодарности

- **DirtyFrag** — оригинальный репозиторий `A57-Arch` («Arch Linux direto no SM-A576B, testado no proprio Device com DirtyFrag [WIP]»), с которого начался этот порт.
- **[crisazas/OneOS](https://github.com/crisazas/OneOS)** — OneOS Linux, механизм in-place передачи контейнера и стек вывода, на которых основан этот форк.
- **Fahad Ali Javed** — оригинальный [OneOS](https://github.com/fahadalijaved/OneOS); **WeWaffles** — [OneLineage](https://github.com/WeWaffles/OneLineage).
- **[JimVulkan/radv-xclipse](https://github.com/JimVulkan/radv-xclipse)** — сборки драйвера Vulkan RADV для GPU Samsung Xclipse.
- **KDE Plasma Mobile**, **Arch Linux ARM**, **Mesa** и другие upstream-проекты, перечисленные в [CREDITS.md](../CREDITS.md) и [NOTICE](../NOTICE).

Лицензия **Apache-2.0**; см. [LICENSE](../LICENSE).
