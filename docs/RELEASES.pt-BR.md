# Publicando releases do OneA57

As builds públicas são distribuídas pelo **GitHub Releases** em
[`SuXD-Dev/A57-Arch`](https://github.com/SuXD-Dev/A57-Arch/releases). O app
Android do OneA57 lê `https://api.github.com/repos/SuXD-Dev/A57-Arch/releases`
diretamente; assim que uma release é publicada, ela aparece no fluxo
**Baixar imagem do Releases / URL** sem configuração extra.

Versão em inglês: [RELEASES.md](RELEASES.md).

## O que vai em cada release

| Arquivo | Exemplo | Função |
| --- | --- | --- |
| APK | `onea57.apk` | App controlador do OneA57 para instalar no celular. |
| Runtime (stage) | `onea57-a57-stage-v0.1.0.tar.gz` | Runtime sem PC para o `a57` (scripts, binários, display, GPU, grupos de hardware, ~20 MB). O app instala sozinho. |
| Partes da imagem | `onea57-a57-plasma-mobile-v0.1.0.ext4.gz.part-001`, `...part-002`, ... | Imagem ext4 comprimida em gzip e dividida abaixo do limite de 2 GiB por arquivo do GitHub (partes de 1 GiB por padrão). |
| Manifesto | `onea57-a57-plasma-mobile-v0.1.0.manifest.json` | Ordem das partes, tamanho/SHA-256 de cada parte e tamanho/SHA-256 da imagem final descompactada. |
| Checksums | `SHA256SUMS` | SHA-256 de todos os arquivos da release. |

Por que dividir? O rootfs ext4 tem tamanho aparente de 10.737.418.240 bytes
(~5,1 GiB em disco) e o GitHub limita cada arquivo de release a 2 GiB. O app
baixa as partes na ordem do manifesto, confere o SHA-256 de cada parte,
descompacta em fluxo com `GZIPInputStream`, confere o SHA-256 da imagem final
e só então instala em `/data/local/tmp/oneos/system.raw`. Arquivos únicos
`.ext4.gz` continuam funcionando para releases que caibam em um arquivo só.

## 1. Preparar as três entradas

### APK

Gere o app e use o APK debug (ou um APK release assinado por você):

```sh
cd app-linux
./gradlew testDebugUnitTest assembleDebug
```

No Windows, compile a partir de um caminho sem caracteres não-ASCII (por
exemplo, copie `app-linux` para `%TEMP%\oneos-toolchain\buildsrc\app-linux`);
o APK gerado fica em `app/build/outputs/apk/debug/app-debug.apk`.

### Runtime stage do A57

Em um host Linux com os artefatos de build do `plasma-mobile`:

```sh
sh linux/common/pack-stage.sh \
  --device a57 \
  --distro plasma-mobile \
  --output out/onea57-a57-stage-v0.1.0.tar.gz
```

O nome precisa conter `a57` e `stage` e terminar em `.tar.gz` (o app usa isso
para reconhecer o bundle e combiná-lo com a imagem do A57). O script de
empacotamento renomeia a cópia do stage para esse padrão de qualquer forma.

### Imagem do rootfs (`system.raw`)

Use a imagem ext4 direct-RW verificada do Arch Linux ARM + KDE Plasma Mobile
para o A57. Se ela já estiver no celular (que deve estar na One UI e ocioso),
puxe uma cópia de `/data/local/tmp/oneos/system.raw`. Rode em um shell que
preserve bytes binários (Linux, WSL, Git Bash ou `cmd.exe`; evite o `>` do
Windows PowerShell 5 para redirecionar binários):

```sh
adb exec-out su -c 'cat /data/local/tmp/oneos/system.raw' > system.raw
```

Depois compare os hashes:

```sh
sha256sum system.raw
adb shell su -c 'cat /data/local/tmp/oneos/rootfs.id'
```

O rootfs em disco no momento da escrita tem `10.737.418.240` bytes e SHA-256
`628f16f6ee148922af91fe8fa09bbfe52323f5964c293b10b52834a4c7c32f0d`. O script
de empacotamento valida a magia do superbloco ext4; portanto, um arquivo
truncado ou que não seja ext4 é rejeitado.

## 2. Gerar os arquivos da release

```sh
python scripts/pack-onea57-release.py \
  --version 0.1.0 \
  --rootfs system.raw \
  --stage out/onea57-a57-stage-v0.1.0.tar.gz \
  --apk app-linux/app/build/outputs/apk/debug/app-debug.apk \
  --out dist/v0.1.0
```

O script comprime `system.raw` em fluxo com gzip determinístico (`mtime=0`,
nível 9), corta em partes de 1 GiB no limite exato de bytes, calcula todos os
SHA-256, copia stage/APK, escreve o manifesto e o `SHA256SUMS`, e se recusa a
gravar em um diretório de saída não vazio. `--part-size-mib` aceita de 16 a
1900 (o limite rígido do GitHub é 2048 MiB por arquivo).

## 3. Verificar localmente

```sh
cd dist/v0.1.0
sha256sum -c SHA256SUMS
```

Teste opcional de remontagem:

```sh
cat onea57-a57-plasma-mobile-v0.1.0.ext4.gz.part-* > /tmp/image.ext4.gz
gzip -dc /tmp/image.ext4.gz > /tmp/system.raw
sha256sum /tmp/system.raw
```

O hash final precisa bater com o campo `sha256` do manifesto.

## 4. Publicar no GitHub Releases

```sh
# Git Bash / Linux / macOS. No PowerShell, defina antes: $env:GH_CONFIG_DIR = "$env:APPDATA\GitHub CLI"
export GH_CONFIG_DIR="$APPDATA/GitHub CLI"

gh release create v0.1.0 dist/v0.1.0/* \
  --repo SuXD-Dev/A57-Arch \
  --title "OneA57 v0.1.0" \
  --notes-file docs/releases/v0.1.0.md \
  --prerelease
```

Comece como pré-release para testar pelo app (o app lê `/releases`, que inclui
pré-releases). Depois que o teste real de instalar/baixar/iniciar passar,
promova:

```sh
gh release edit v0.1.0 --repo SuXD-Dev/A57-Arch --prerelease=false
```

No Windows PowerShell o comando equivalente é:

```powershell
$env:GH_CONFIG_DIR = "$env:APPDATA\GitHub CLI"
gh release create v0.1.0 dist/v0.1.0/* --repo SuXD-Dev/A57-Arch --title "OneA57 v0.1.0" --notes-file docs/releases/v0.1.0.md --prerelease
```

Envie todos os arquivos de `dist/v0.1.0/`: o APK, o stage, todas as partes
`.part-NNN`, o `.manifest.json` e o `SHA256SUMS`. Não renomeie partes nem o
manifesto depois de rodar o script; o manifesto referencia os nomes exatos.

## 5. Testar no Galaxy A57

1. Instale `onea57.apk` no A57 (com KernelSU funcionando).
2. Abra o **OneA57** e permita root quando o KernelSU pedir.
3. Toque em **Baixar imagem do Releases / URL** -> **GitHub Releases**.
4. Escolha `onea57-a57-plasma-mobile-v0.1.0.ext4.gz` (a lista mostra o tamanho
   descompactado e a observação de runtime). O app instala o stage do A57,
   baixa cada parte, confere todos os hashes e instala `system.raw`.
5. Toque em **Iniciar**. Volte para a One UI segurando **Volume Cima + Volume
   Baixo** por 3 segundos, ou use **Back to One UI**.

Nada é gravado/flashado em partições; toda escrita no dispositivo fica em
`/data/local/tmp/oneos`.

## Alternativa manual (sem o download pelo app)

Se o app não conseguir acessar a API de releases, baixe os arquivos num PC,
confira o `SHA256SUMS`, remonte as partes em uma única imagem gzip e envie esse
arquivo único para o celular:

```sh
cat onea57-a57-plasma-mobile-v0.1.0.ext4.gz.part-* > onea57-a57-plasma-mobile-v0.1.0.ext4.gz
adb push onea57-a57-plasma-mobile-v0.1.0.ext4.gz /sdcard/Download/
```

No app use **Importar imagem local** (escolha o tipo `plasma-mobile` e o
arquivo enviado) e depois **Instalar / atualizar runtime sem PC** para baixar o
stage do A57 pelo Releases. Uma release com um único `.ext4.gz` completo também
pode ser baixada direto pela opção **Inserir URL HTTPS direta** do app.

## Contrato de nomes (mantenha compatível com o app)

- Stage: `onea57-a57-stage-v<versão>.tar.gz` (contém `a57` e `stage`, termina
  em `.tar.gz`).
- Base da imagem: `onea57-a57-plasma-mobile-v<versão>` (contém `a57` e
  `plasma-mobile`).
- Partes: `<base>.ext4.gz.part-NNN` com três ou mais dígitos (`001`, `002`, ...).
- Manifesto: `<base>.manifest.json`.
- Campos usados pelo app: `format` (`1`), `image`, `compression` (`gzip`),
  `size_bytes`, `sha256` e `parts[]` com `name`, `size_bytes` e `sha256`.
  `compressed_size_bytes` e `compressed_sha256` são opcionais e conferidos
  quando presentes.

Se o repositório for renomeado no GitHub, atualize
`ImageCatalog.DEFAULT_RELEASES_API` e as strings `choice_github_releases` em
todos os idiomas do app.
