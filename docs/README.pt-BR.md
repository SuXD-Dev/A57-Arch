# OneA57 — Arch Linux + KDE Plasma Mobile no Galaxy A57 5G

**Idiomas:** [English](README.md) · **Português (Brasil)** · [Español](README.es.md) · [简体中文](README.zh-CN.md) · [Русский](README.ru.md)

<p align="center">
  <img alt="Status: Em desenvolvimento" src="https://img.shields.io/badge/status-em%20desenvolvimento-orange?style=flat-square&labelColor=2B3445">
  <img alt="Arch Linux ARM" src="https://img.shields.io/badge/Arch%20Linux%20ARM-aarch64-1793D1?style=flat-square&labelColor=2B3445">
  <img alt="KDE Plasma Mobile" src="https://img.shields.io/badge/KDE-Plasma%20Mobile-1D99F3?style=flat-square&labelColor=2B3445">
  <img alt="GPU: radv-xclipse + Zink" src="https://img.shields.io/badge/GPU-radv--xclipse%20%2B%20Zink-10B981?style=flat-square&labelColor=2B3445">
  <img alt="Root: KernelSU" src="https://img.shields.io/badge/root-KernelSU-1C5FD6?style=flat-square&labelColor=2B3445">
  <img alt="Licença: Apache-2.0" src="https://img.shields.io/badge/license-Apache--2.0-64748B?style=flat-square&labelColor=2B3445">
</p>

O **OneA57** é a família de ROMs alternativas — **Arch Linux**, **AxionAOSP** e mais — para o **Samsung Galaxy A57 5G (`SM-A576B`, Exynos `s5e8865`, Xclipse 550)**. Esta primeira ROM é um fork experimental (bring-up) do [OneOS Linux](https://github.com/crisazas/OneOS) e inicia um **Arch Linux ARM (aarch64)** completo com **KDE Plasma Mobile** — usando o driver Vulkan **radv-xclipse** e o **Zink** do Mesa para OpenGL/EGL — diretamente sobre o kernel da One UI, a partir de uma imagem ext4 em `/data/local/tmp/oneos/system.raw`, **sem gravar/flashar nenhuma partição e sem modificar as imagens de boot do Android**. A One UI permanece intacta e pode ser retomada sob demanda.

> [!WARNING]
> **Software experimental.** O OneA57 opera como root para fazer a transferência de container in-place sobre o kernel da One UI. Sempre faça backup dos seus dados antes de testar. Por padrão, o armazenamento interno da One UI é montado somente leitura. Nada aqui é afiliado ou suportado pela Samsung, Google ou AMD. Leia o [SECURITY.md](../SECURITY.md) antes de habilitar escrita em `/mnt/oneui`.

---

## Download

As builds públicas são publicadas no **[GitHub Releases](https://github.com/SuXD-Dev/A57-Arch/releases)**. Cada release traz o APK (`onea57.apk`), o runtime do A57 e o rootfs dividido em partes gzip (`*.ext4.gz.part-NNN`) com um manifesto contendo todos os SHA-256.

**Sem PC:** instale o `onea57.apk`, abra o **OneA57**, toque em **Baixar imagem do Releases / URL** -> **GitHub Releases** e escolha a imagem do A57. O app baixa o runtime, todas as partes e o manifesto, confere o SHA-256 de cada parte e da imagem final, e instala em `/data/local/tmp/oneos/system.raw` sem gravar/flashar nenhuma partição.

Empacotamento e publicação: [RELEASES.pt-BR.md](RELEASES.pt-BR.md) ([English](RELEASES.md)).

---

## Estado do projeto (bring-up do A57)

| Área | Estado |
| --- | --- |
| **Perfil do dispositivo** | Concluído. `devices/a57/device.env`, `devices/a57/HARDWARE.md`; `sh linux/common/check-device.sh --all` passa. |
| **Rootfs** | Concluído. Arch Linux ARM + KDE Plasma Mobile compilado **nativamente no próprio celular** (em um chroot no dispositivo, sem QEMU), 705 pacotes; `system.raw` tem 10.737.418.240 bytes (~5,1 GiB em disco) com SHA-256 `628f16f6ee148922af91fe8fa09bbfe52323f5964c293b10b52834a4c7c32f0d`. |
| **GPU** | Funcionando. `radv-xclipse` v1.9.5 (Mesa 27.0.0-devel, commit `1fb017b`) instalado como `/usr/lib/xclipse/libvulkan_radeon.so` com ICD `radeon_xclipse_icd.aarch64.json`, abrindo `/dev/dri/renderD128`. `vulkaninfo` reporta `AMD Radeon Graphics (RADV TRITON)` (vendor `0x144d`, device `0x3300100`). OpenGL/EGL via Mesa Zink: EGL 1.5, GL 4.6, GLES 3.2. |
| **Início da sessão** | Funcionando. KWin 6.8.4 (`--virtual --xwayland`), shell KDE Plasma Mobile (`plasmashell -p org.kde.plasma.mobileshell`), teclado do Plasma, PipeWire/WirePlumber, D-Bus, `systemd --user` e `oneos-privd` rodam; o modo de saída é `1080x2340@119.94` com escala virtual `3` (`360x780` lógicos). Phosh/Phoc/squeekboard foram removidos; a convergência Docked/Desktop está desativada (`convergenceModeEnabled=false`, `org.kde.plasma.quicksetting.docked` removido). |
| **Saída de vídeo** | Funcionando. O caminho wlhost usa quadros em memória compartilhada (`ONEOS_FRAMES=copy`, `X400_NOFD=1`), o que evita a falha anterior de swapchain `vkAllocateMemory -13`, e apresenta a saída virtual do KWin através do SurfaceFlinger. |
| **Voltar para a One UI** | O caminho de retorno está preparado (`return_to_oneui.sh`, além de segurar Volume Cima + Volume Baixo por 3 s); a verificação completa de ida e volta está pendente. |
| **Grupos de hardware** | `audio`, `input`, `shortcuts`, `radio`, `user`, `sensors`. A reprodução no alto-falante funciona ao vivo (`x400-audiod` + `x400-pwbridge` + `audioserver` + `x400-setvol`); o caminho do microfone ainda está em desenvolvimento (RMS zero / loops de reconexão). `camera` fica de fora por enquanto. |

### O que já funciona

- Build, empacotamento e deploy do rootfs em `/data/local/tmp/oneos` (sem gravações fora de `/data/local/tmp`).
- Stack completa de Vulkan + OpenGL/EGL no Xclipse 550 via `radv-xclipse` e Zink, verificada dentro do chroot.
- Takeover da sessão OneOS: `oneos_switch.sh` conclui o preflight (`=== TAKEOVER LAUNCHED SUCCESSFULLY ===`), inicia o `guest_start.sh`, monta o rootfs Arch e sobe o KWin + KDE Plasma Mobile.
- Saída de vídeo pelo wlhost com quadros em memória compartilhada (`ONEOS_FRAMES=copy`, `X400_NOFD=1`): a saída virtual `1080x2340` do KWin é apresentada via SurfaceFlinger com o KDE Plasma Mobile renderizando ao vivo.
- Reprodução de áudio no alto-falante: `x400-audiod` (Android, AAudio) + `x400-pwbridge` (guest) + `audioserver` com `x400-setvol` aplicando o range/index de STREAM_MUSIC.
- O Xwayland é fornecido pelo KWin (`--xwayland`), não por um servidor X isolado.

### Limitações conhecidas / em desenvolvimento

- **Caminho do microfone.** A reprodução no alto-falante funciona, mas o microfone ainda mostra RMS zero e loops de reconexão.
- **Sem câmera por enquanto.** O grupo `camera` está de fora por enquanto, e `mobile-config-firefox` é ignorado nesta imagem v1 (o grupo `radio` é preparado, mas a integração celular não foi verificada).
- **A convergência Docked/Desktop** fica desativada de propósito no `plasmamobilerc` (somente modo telefone).
- **Sem libhybris.** Os blobs de GPU do Android do fabricante ficam intactos e não são usados.
- **Sem S Pen** (`HAS_PEN=0`).
- **`mobile-config-firefox` é ignorado** nesta imagem v1.
- **Overlays provisórios de preflight.** `devices/a57/overlays/services_patched.jar` e `guards.txt` são pequenos placeholders exigidos pelo preflight do `oneos_switch.sh` para aceitar o build do A57; o guest Linux nunca carrega nem executa o jar. Eles não são um patch funcional do lado Android.
- **O estado de build no dispositivo é grande** (~5,1 GiB da árvore do rootfs junto com a imagem). Fica em `/data/local/tmp/guloso-build` e pode ser removido depois que a imagem for verificada.
- **Cuidado com caminhos no Windows:** o `deploy.sh` quebra quando o caminho do repositório contém espaços; use um caminho curto sem espaços (ex.: uma junction/symlink) se necessário.

---

## Hardware

Sondado somente leitura no dispositivo (veja [devices/a57/HARDWARE.md](../devices/a57/HARDWARE.md) para as notas completas).

| Componente | Detalhe |
| --- | --- |
| Dispositivo | Samsung Galaxy A57 5G (`SM-A576B`, `ro.product.device=a57x`) |
| SoC | Exynos `s5e8865` (`ro.board.platform=erd8865`) |
| GPU | Samsung Xclipse 550 (`10e00000.sgpu`), nós `/dev/dri/card0`, `/dev/dri/renderD128`, `/dev/dri/renderD129` |
| Tela | `1080x2340`, 120 Hz, densidade 450; `/sys/class/drm/card1-DSI-1` (`exynos-drm`) |
| SO / kernel | One UI sobre Android 17 (SDK 37), kernel `6.12.69-android16-6-pab97488-abogkiA576BXXU6BZIE-4k` |
| Root | KernelSU (`u:r:ksu:s0`), SELinux Enforcing |
| Backend de exibição | `wlhost` — KWin `--virtual` → PipeWire `capture` → `X400Display` → SurfaceFlinger |
| Backend de GPU | ICD Vulkan `radv-xclipse` + Mesa Zink para OpenGL/EGL |
| Escala | `3` (inteira) → `360x780` lógicos |
| Entrada | `sec_touchscreen`, `gpio_keys`, `s2mpu15-power-keys`; sem S Pen |
| Térmico | Zona `CPUCL2` monitorada, limite de 80 °C, passo de 1,92 GHz |

---

## Como funciona

1. **Sem flash.** O rootfs é uma imagem ext4 de leitura/escrita direta em `/data/local/tmp/oneos/system.raw`. Nada em `/system`, `/vendor` ou qualquer partição é gravado.
2. **Transferência in-place.** O `oneos_switch.sh` para as partes da One UI que precisa substituir e inicia o `guest_start.sh` dentro de um namespace compartilhado de kernel/`/dev`/rede, com o rootfs Arch montado como root do guest (chroot). O kernel da One UI faz o trabalho; o guest não inicializa um kernel próprio.
3. **Gráficos.** O guest expõe o Xclipse 550 via `/dev/dri/renderD128` com o ICD Vulkan `radv-xclipse` (glibc). Qt/KWin/Plasma Mobile e apps Xwayland usam OpenGL/EGL através do driver Gallium Zink do Mesa sobre esse ICD Vulkan; apps Vulkan nativos usam o RADV diretamente.
4. **Caminho de exibição (`wlhost`).** O KWin roda com `--virtual --xwayland` em `1080x2340` e renderiza fora da tela. O `capture` pede ao protocolo de screencast do KWin um stream PipeWire e passa quadros em memória compartilhada (`ONEOS_FRAMES=copy`, `X400_NOFD=1`) por um socket para o helper `X400Display` no lado Android (`app_process` + `libx400display.so`), que compõe em uma camada do SurfaceFlinger acima da One UI.
5. **Voltar para a One UI.** O `return_to_oneui.sh` (ou segurar **Volume Cima + Volume Baixo** por 3 segundos) encerra a sessão do guest, restaura o SurfaceFlinger e devolve a tela para a One UI.

---

## Requisitos

- Samsung Galaxy A57 5G (`SM-A576B`) com One UI e root via **KernelSU** funcionando.
- Depuração USB habilitada e autorizada (conexão USB é fortemente recomendada; ADB via Wi-Fi é menos confiável durante a transferência).
- Espaço livre suficiente em `/data/local/tmp` (~6–11 GB para a árvore de build mais a imagem de 10 GB; mais durante o empacotamento).
- Mantenha o celular carregando durante o build/sessão.
- Para compilar no dispositivo: shell root (`su`) e acesso à rede a partir do celular.

---

## Build

### Opção A: Compilar nativamente no celular (usado neste bring-up)

O rootfs do A57 pode ser compilado diretamente no celular em um chroot Arch Linux ARM (mesma arquitetura, sem emulação). Tudo fica em `/data/local/tmp/guloso-build` e é retomável via marcadores de etapa em `state/`.

O script de build é [devices/a57/ondevice/ondevice-build.sh](../devices/a57/ondevice/ondevice-build.sh). O cabeçalho lista os assets que precisam ser enviados primeiro para `/data/local/tmp/guloso-build/assets/`:

```text
ArchLinuxARM-aarch64-latest.tar.gz
PACKAGES
image-conf/  hooks/  kwinrc-keyboard
qml/         radv/
ondevice-build.sh  stage-base.sh  stage-install.sh  stage-config.sh
```

Depois, no celular como root:

```sh
sh /data/local/tmp/guloso-build/assets/ondevice-build.sh
```

Etapas: `extracted` → `base` (chaveiro pacman + `pacman -Syu`) → `pkgs` (conjunto de pacotes do Plasma Mobile) → `configured` (radv-xclipse, configs do WirePlumber/PipeWire, correções QML, locale) → `packed`. O script empacota o rootfs em `/data/local/tmp/oneos/system.raw`, grava `rootfs.id` (SHA-256) e `rootfs.distro` (`plasma-mobile`), e roda `e2fsck -fn` antes de aceitar a imagem.

No dispositivo de referência, a imagem resultante foi:

- `705` pacotes instalados;
- tamanho aparente de `system.raw`: `10.737.418.240` bytes, SHA-256 `628f16f6ee148922af91fe8fa09bbfe52323f5964c293b10b52834a4c7c32f0d`;
- `rootfs.distro` = `plasma-mobile`.

### Opção B: Compilar em um host Linux

O builder compartilhado do Plasma Mobile produz o mesmo rootfs Arch Linux ARM + Plasma Mobile e, por padrão, instala o ICD Vulkan `radv-xclipse` fixado:

```sh
sh linux/common/check-device.sh --all
sh linux/distros/plasma-mobile/build-rootfs.sh --ext4 --gzip
# Use --no-radv-xclipse para pular o ICD do Xclipse.
```

A release do `radv-xclipse`, versão do Mesa, commit, URL e SHA-256 estão fixados em [linux/distros/radv-xclipse/VERSIONS.env](../linux/distros/radv-xclipse/VERSIONS.env). Veja [docs/linux/README.md](linux/README.md) para o stack completo e a referência de variáveis de ambiente.

---

## Deploy e execução

Valide o perfil do dispositivo e faça o deploy dos scripts/runtime (na raiz do repositório, com o celular conectado via ADB):

```sh
# 1. Validar todos os perfis de dispositivo
sh linux/common/check-device.sh --all

# 2. Deploy do runtime + scripts para o perfil A57
sh linux/common/deploy.sh --device a57 --distro plasma-mobile
```

Quando o rootfs foi compilado no celular e o `system.raw` já está em `/data/local/tmp/oneos`, o caminho de deploy só de scripts usado no bring-up é:

```sh
sh linux/common/deploy.sh --device a57 --distro plasma-mobile --scripts-only --allow-unstamped
```

Inicie a sessão Linux (in-place, retorno manual):

```sh
adb shell su -c 'ONEOS_RETURN_MODE=inplace sh /data/local/tmp/oneos/oneos_switch.sh'
```

Volte para a One UI a qualquer momento:

- segure **Volume Cima + Volume Baixo** por 3 segundos no celular, ou
- dentro do Linux, use a ação **Back to One UI**, ou
- via ADB:

```sh
adb shell su -c 'ONEOS_RETURN_MODE=inplace sh /data/local/tmp/oneos/return_to_oneui.sh'
```

### Verificação rápida dentro do guest

```sh
# Vulkan no Xclipse 550 (dentro do chroot)
VK_ICD_FILENAMES=/usr/share/vulkan/icd.d/radeon_xclipse_icd.aarch64.json vulkaninfo --summary

# OpenGL/EGL através do Zink
MESA_LOADER_DRIVER_OVERRIDE=zink eglinfo -B
```

---

## Estrutura do repositório (relevante para o A57)

```text
.
├── devices/a57/
│   ├── HARDWARE.md            # Notas da sondagem de hardware + status do bring-up
│   ├── device.env             # Perfil A57 (wlhost, radv-xclipse, escala 3, grupos)
│   ├── ondevice/              # Builder nativo de rootfs Arch + Plasma Mobile no celular
│   └── overlays/              # Placeholders de preflight para o oneos_switch.sh
├── linux/
│   ├── distros/radv-xclipse/  # Metadados + script de download do radv-xclipse fixado
│   ├── distros/plasma-mobile/ # Builder compartilhado do rootfs Arch + Plasma Mobile
│   ├── display/               # KWin virtual + capture + X400Display (caminho wlhost)
│   ├── session/               # Launcher da sessão KDE / Plasma Mobile
│   ├── common/                # deploy.sh, check-device.sh, guest_start, session-inner
│   └── services/              # Grupos de hardware compartilhados (input, sensors, user, ...)
├── switcher/                  # Engine de transferência in-place e retorno para One UI
├── docs/
│   ├── README.md              # Inglês
│   ├── README.pt-BR.md        # Este arquivo (Português do Brasil)
│   ├── README.es.md           # Espanhol
│   ├── README.zh-CN.md        # Chinês simplificado
│   ├── README.ru.md           # Russo
│   ├── UPSTREAM_LINUX_README.md   # README anterior do OneOS Linux (referência S25/X400)
│   ├── linux/README.md        # Guia do stack OneOS Linux
│   └── UPSTREAM_ANDROID_README.md # README original do OneOS Android upstream
├── SECURITY.md                # Modelo de ameaças, domínio SELinux, KDP, padrões de armazenamento
├── CREDITS.md                 # Atribuições upstream e de terceiros
└── LICENSE                    # Apache-2.0
```

---

## Documentação

- [devices/a57/HARDWARE.md](../devices/a57/HARDWARE.md) — notas da sondagem de hardware do Galaxy A57 5G e status do bring-up
- [devices/a57/device.env](../devices/a57/device.env) — perfil do dispositivo A57
- [docs/linux/README.md](linux/README.md) — arquitetura do stack OneOS Linux, variáveis `ONEOS_*` e fluxo de build
- [docs/UPSTREAM_LINUX_README.md](UPSTREAM_LINUX_README.md) — README original do OneOS Linux (referência Galaxy S25 / X400)
- [docs/UPSTREAM_ANDROID_README.md](UPSTREAM_ANDROID_README.md) — README original do OneOS Android upstream
- [SECURITY.md](../SECURITY.md) — modelo de segurança e isolamento de armazenamento
- [CREDITS.md](../CREDITS.md) — créditos e licenças de terceiros

---

## Créditos

- **DirtyFrag** — repositório original `A57-Arch` ("Arch Linux direto no SM-A576B, testado no proprio Device com DirtyFrag [WIP]"), que iniciou este port.
- **[crisazas/OneOS](https://github.com/crisazas/OneOS)** — OneOS Linux, a transferência in-place de container e o stack de exibição nos quais este fork se baseia.
- **Fahad Ali Javed** — [OneOS](https://github.com/fahadalijaved/OneOS) original; **WeWaffles** — [OneLineage](https://github.com/WeWaffles/OneLineage).
- **[JimVulkan/radv-xclipse](https://github.com/JimVulkan/radv-xclipse)** — builds do driver Vulkan RADV para as GPUs Samsung Xclipse.
- **KDE Plasma Mobile**, **Arch Linux ARM**, **Mesa** e os demais projetos upstream listados em [CREDITS.md](../CREDITS.md) e [NOTICE](../NOTICE).

Licenciado sob **Apache-2.0**; veja [LICENSE](../LICENSE).
