/* OneA57 - progressive enhancement (no dependencies): language toggle, theme, menu, copy, scrollspy, reveal. */
(() => {
  'use strict';
  const doc = document.documentElement;
  doc.classList.add('js');
  const mqReduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  const mqDesktop = window.matchMedia ? window.matchMedia('(min-width: 1064px)') : { matches: false };
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.prototype.slice.call((root || document).querySelectorAll(sel));
  const store = {
    get(key) { try { return window.localStorage.getItem(key); } catch (e) { return null; } },
    set(key, value) { try { window.localStorage.setItem(key, value); } catch (e) {} }
  };
  const I18N = {
    pt: {
    meta: {
      title: 'OneA57 — Arch Linux ARM + Plasma Mobile no Galaxy A57',
      desc: 'OneA57 roda Arch Linux ARM + KDE Plasma Mobile como convidado dentro do OneOS no Galaxy A57 5G (SM-A576B), no kernel da One UI — sem flash, sem GSI. v0.1.0 experimental.',
      ogTitle: 'OneA57 — Arch Linux ARM + KDE Plasma Mobile no Galaxy A57 5G',
      ogDesc: 'Arch Linux ARM + KDE Plasma Mobile como convidado dentro do OneOS no Galaxy A57 5G, no kernel da One UI. Sem flash, sem GSI. v0.1.0 experimental.',
      ogAlt: 'OneA57: Arch Linux, AxionAOSP e mais, ao lado da One UI no Galaxy A57 5G. Nada foi flashado.'
    },
    'snack.shaCopied': 'SHA-256 copiado para a área de transferência',
    'snack.codeCopied': 'Comando copiado para a área de transferência',
    'snack.copyFailed': 'Não foi possível copiar. Selecione o texto e copie manualmente.',
    'snack.langChanged': 'Idioma: Português (Brasil)',
    'a11y.skip': 'Pular para o conteúdo',
    'a11y.newTab': ' (abre em nova aba)',
    'a11y.navMain': 'Seções',
    'a11y.navMobile': 'Seções (menu móvel)',
    'a11y.langGroup': 'Idioma',
    'a11y.themeToLight': 'Ativar tema claro',
    'a11y.themeToDark': 'Ativar tema escuro',
    'a11y.openMenu': 'Abrir menu',
    'a11y.closeMenu': 'Fechar menu',
    'a11y.backTop': 'Voltar ao topo',
    'a11y.badges': 'Resumo do projeto',
    'a11y.paths': 'Onde o OneA57 grava',
    'a11y.archChips': 'Caminhos do convidado',
    'a11y.installAside': 'Observações da instalação',
    'a11y.footerLinks': 'Links do projeto',
    'a11y.repoGithub': 'Repositório no GitHub (abre em nova aba)',
    'brand.ver': 'v0.1.0 · experimental',
    'nav.what': 'O que é',
    'nav.how': 'Como funciona',
    'nav.req': 'Requisitos',
    'nav.install': 'Instalação',
    'nav.downloads': 'Downloads',
    'nav.safety': 'Avisos',
    'hero.eyebrow': 'OneA57 · Galaxy A57 5G (SM-A576B)',
    'hero.titleA': 'Arch Linux ARM + KDE Plasma Mobile no <span class="hl">Galaxy A57 5G</span>',
    'hero.titleB': 'via OneOS — sem flash, sem GSI.',
    'hero.lead': 'O OneA57 roda um Arch Linux ARM completo com KDE Plasma Mobile como convidado dentro do OneOS Linux, usando o kernel da One UI. Nada é gravado em partições: tudo fica em <code>/data/local/tmp</code> e a One UI continua sendo o sistema principal.',
    'hero.badgeA': 'v0.1.0 · experimental',
    'hero.badgeB': 'SM-A576B',
    'hero.badgeC': 'One UI 9 / Android 17',
    'hero.badgeD': 'KernelSU',
    'hero.badgeE': 'Apache-2.0',
    'hero.ctaDownload': 'Baixar v0.1.0',
    'hero.ctaGithub': 'Ver no GitHub',
    'hero.bannerAlt': 'Banner do OneA57: à esquerda, o logotipo e o texto “Arch Linux, AxionAOSP and more — Nothing flashed. Switch from an app, come back the same way.”; à direita, dois Galaxy A57 lado a lado — um na One UI e outro com o app OneA57 — ligados por setas de ida e volta.',
    'stat1l': 'pacotes no rootfs Arch Linux ARM',
    'stat2v': '~5,1 GiB',
    'stat2l': 'rootfs ext4 em disco (10,7 GB aparentes)',
    'stat3l': 'Vulkan e OpenGL/EGL na Xclipse 550',
    'stat4l': 'tela a 120 Hz · saída virtual via wlhost',
    'what.eyebrowLabel': 'O que é',
    'what.title': 'Um Linux completo como convidado. <span class="hl">A One UI continua no comando.</span>',
    'what.lead': 'O OneA57 é a família de ROMs alternativas para o Galaxy A57 5G — Arch Linux, AxionAOSP e mais. Esta primeira é um fork de bring-up do OneOS Linux que sobe Arch Linux ARM + KDE Plasma Mobile como convidado, sem tocar nas partições do aparelho.',
    'what.isTitle': 'O que é',
    'what.isSub': 'O que o OneA57 faz no seu Galaxy A57',
    'what.is1': '<strong>Arch Linux ARM (aarch64) + KDE Plasma Mobile</strong> rodando como convidado dentro do OneOS Linux.',
    'what.is2': '<strong>Usa o kernel da One UI.</strong> O guest não inicializa um kernel próprio.',
    'what.is3': '<strong>Imagem ext4 direta</strong> em <code>/data/local/tmp/oneos/system.raw</code>: toda escrita fica em <code>/data/local/tmp</code>.',
    'what.is4': '<strong>GPU Xclipse 550</strong> exposta via <code>radv-xclipse</code> (Vulkan) e Mesa <code>Zink</code> (OpenGL/EGL).',
    'what.is5': '<strong>A One UI continua sendo o sistema principal</strong> e pode ser retomada a qualquer momento.',
    'what.notTitle': 'O que não é',
    'what.notSub': 'Para não haver dúvida antes de instalar',
    'what.not1': '<strong>Não é flash de ROM.</strong> Nenhuma partição é gravada.',
    'what.not2': '<strong>Não é GSI</strong> nem imagem de sistema Android.',
    'what.not3': '<strong>Não substitui nem formata a One UI.</strong> O KernelSU é preservado.',
    'what.not4': '<strong>Não é um sandbox de segurança.</strong> O guest roda como root (<code>u:r:ksu:s0</code>), no mesmo kernel da One UI.',
    'what.not5': '<strong>Ainda não tem câmera</strong> e o microfone está em desenvolvimento.',
    'what.ruleKicker': 'A regra de ouro',
    'what.ruleText': 'A One UI continua sendo o sistema principal. <span class="muted">Nada é gravado em <code>/system</code>, <code>/vendor</code> ou em qualquer partição — tudo fica em <code>/data/local/tmp</code>, e o boot e o KernelSU são preservados.</span>',
    'how.eyebrowLabel': 'Como funciona',
    'how.title': 'Do toque em Iniciar até <span class="hl">voltar à One UI</span>',
    'how.lead': 'Sem flash e sem um segundo kernel: o OneOS faz a transferência in-place sobre o kernel da One UI, entrega a tela ao KDE Plasma Mobile e devolve tudo para a One UI quando você quiser.',
    'arch.device': 'Galaxy A57 5G',
    'arch.note': 'Tudo dentro do mesmo kernel da One UI',
    'arch.hostRole': 'Sistema principal',
    'arch.hostTitle': 'One UI 9',
    'arch.hostMeta': 'Android 17 · KernelSU (u:r:ksu:s0)',
    'arch.osRole': 'Host',
    'arch.osTitle': 'OneOS',
    'arch.guestRole': 'Convidado',
    'arch.guestTitle': 'Arch Linux ARM + KDE Plasma Mobile',
    'arch.guestMeta': 'chroot · 705 pacotes · KWin 6.8.4 virtual',
    'arch.chip1': 'GPU: radv-xclipse + Zink',
    'arch.chip2': 'Saída: wlhost → SurfaceFlinger',
    'arch.ret': '<strong>Voltar à One UI:</strong> segure Volume Cima + Volume Baixo por 3 s ou use Back to One UI — o <code>return_to_oneui.sh</code> encerra o guest, restaura o SurfaceFlinger e devolve a tela à One UI.',
    'arch.caption': 'Diagrama do fluxo: One UI + KernelSU → OneOS → convidado Arch Linux ARM + KDE Plasma Mobile, com GPU radv-xclipse + Zink, saída via wlhost e retorno à One UI.',
    'step1t': 'One UI + KernelSU',
    'step1x': 'A One UI 9 sobre Android 17 roda normalmente no Galaxy A57 5G, com root ativo via KernelSU (domínio u:r:ksu:s0, SELinux Enforcing). É o sistema principal — e continua sendo.',
    'step2t': 'O OneOS assume a sessão',
    'step2x': 'A transferência é in-place: o oneos_switch.sh para as partes da One UI que precisa substituir e inicia o guest_start.sh em um namespace compartilhado de kernel, /dev e rede.',
    'step3t': 'Convidado Arch + Plasma Mobile',
    'step3x': 'A imagem ext4 em /data/local/tmp/oneos/system.raw é montada como root do guest (chroot): Arch Linux ARM aarch64 com 705 pacotes, KWin 6.8.4 virtual com Xwayland e o shell do KDE Plasma Mobile.',
    'step4t': 'GPU e tela',
    'step4x': 'O Xclipse 550 aparece como /dev/dri/renderD128 com o ICD Vulkan radv-xclipse; Qt, KWin e apps Xwayland usam OpenGL/EGL via Mesa Zink. O KWin renderiza em 1080×2340 fora da tela, e o caminho wlhost (KWin → PipeWire → X400Display → SurfaceFlinger) apresenta os quadros.',
    'step5t': 'De volta à One UI',
    'step5x': 'Segure Volume Cima + Volume Baixo por 3 segundos ou use Back to One UI: o return_to_oneui.sh encerra o guest, restaura o SurfaceFlinger e devolve a tela à One UI. A verificação completa de ida e volta ainda está pendente.',
    'req.eyebrowLabel': 'Requisitos',
    'req.title': 'Antes de começar, <span class="hl">confira a lista</span>',
    'req.lead': 'O OneA57 v0.1.0 foi feito para um aparelho só e depende de root. Se algo abaixo não bater com o seu Galaxy A57, não tente instalar.',
    'req1t': 'Galaxy A57 5G (SM-A576B)',
    'req1x': 'Somente este modelo (a57x, Exynos s5e8865, Xclipse 550). O OneA57 v0.1.0 não foi feito para outro aparelho.',
    'req2t': 'One UI 9 / Android 17',
    'req2x': 'A base validada neste bring-up: One UI sobre Android 17 (SDK 37).',
    'req3t': 'Root com KernelSU ativo',
    'req3x': 'O OneA57 usa root para a transferência in-place. O KernelSU é preservado.',
    'req4t': 'Rede para baixar o runtime e a imagem',
    'req4x': 'O app baixa o runtime e as partes da imagem direto do GitHub Releases. Não é preciso instalar o OneOS original: o OneOS Linux é o stack por trás do OneA57.',
    'req5t': 'App OneA57 (onea57.apk)',
    'req5x': 'O controlador instalado a partir da release: baixa o runtime e a imagem, confere os hashes e instala em /data/local/tmp/oneos.',
    'req6t': 'Espaço livre suficiente',
    'req6x': 'Cerca de 11 GB livres em /data/local/tmp, mais espaço para o download temporário no cache do app.',
    'req7t': 'Backup em dia e celular na tomada',
    'req7x': 'Faça backup dos seus dados antes de testar e mantenha o aparelho carregando durante o download e a instalação.',
    'req.cardTitle': 'Galaxy A57 5G',
    'req.cardSub': 'SM-A576B · a57x · Exynos s5e8865',
    'spec1k': 'Modelo', 'spec2k': 'Chip', 'spec3k': 'GPU', 'spec4k': 'Tela', 'spec5k': 'Sistema', 'spec6k': 'Root', 'spec7k': 'Imagem',
    'spec4v': '1080×2340 · 120 Hz · escala 3',
    'spec5v': 'One UI 9 sobre Android 17 (SDK 37)',
    'spec7v': 'ext4 · 10.737.418.240 bytes (~5,1 GiB em disco)',
    'install.eyebrowLabel': 'Instalação',
    'install.title': 'Do download ao primeiro boot, <span class="hl">sem PC</span>',
    'install.lead': 'O app OneA57 baixa o runtime e as partes da imagem, confere cada SHA-256, descompacta em streaming e instala tudo em <code>/data/local/tmp/oneos/system.raw</code>. Nenhuma partição é gravada.',
    'ins1t': 'Faça backup e mantenha o celular carregando',
    'ins1x': 'O OneA57 é experimental. Faça backup dos seus dados antes de qualquer coisa e mantenha o aparelho na tomada durante o processo.',
    'ins2t': 'Baixe o onea57.apk',
    'ins2x': 'Baixe o APK direto no celular — ou todos os arquivos da release no PC, se preferir conferir os hashes antes.',
    'ins2btn': 'Baixar onea57.apk',
    'ins3t': 'Confira os SHA-256 (recomendado)',
    'ins3x': 'No PC, com o GitHub CLI instalado, rode na pasta onde quer salvar os arquivos. O comando baixa todos os arquivos da v0.1.0 — incluindo o SHA256SUMS — e confere os hashes:',
    'ins3det': 'Sem GitHub CLI? Baixe o SHA256SUMS com curl',
    'ins3detx': 'Baixe o SHA256SUMS e todos os arquivos listados nele para a mesma pasta; depois rode a verificação:',
    'code.verifyLabel': 'Terminal',
    'code.copy': 'Copiar',
    'code.copied': 'Copiado!',
    'code.copyVerifyAria': 'Copiar comandos de verificação',
    'code.verifyPreAria': 'Comandos para baixar e verificar a release',
    'code.curlLabel': 'curl + sha256sum',
    'code.copyCurlAria': 'Copiar comandos com curl',
    'code.curlPreAria': 'Comandos para baixar o SHA256SUMS e verificar',
    'code.manualLabel': 'Remontar + adb',
    'code.copyManualAria': 'Copiar comandos de remontagem',
    'code.manualPreAria': 'Comandos para remontar as partes e enviar via adb',
    'ins4t': 'Instale o APK no Galaxy A57',
    'ins4x': 'Abra o onea57.apk no aparelho e permita instalar de fontes desconhecidas quando o Android pedir.',
    'ins5t': 'Abra o OneA57 e conceda root',
    'ins5x': 'Quando o KernelSU pedir, autorize o acesso root para o app OneA57.',
    'ins6t': 'Baixe a imagem pelo próprio app',
    'ins6x': 'Toque em <strong>Baixar imagem do Releases / URL</strong> → <strong>GitHub Releases</strong> → escolha <code>onea57-a57-plasma-mobile-v0.1.0.ext4.gz</code>. O app baixa o runtime <code>onea57-a57-stage-v0.1.0.tar.gz</code>, as duas partes e o manifesto, confere todos os SHA-256, descompacta em streaming e instala em <code>/data/local/tmp/oneos/system.raw</code>.',
    'ins7t': 'Inicie a sessão',
    'ins7x': 'Toque em <strong>Iniciar</strong> (Launch). O OneOS assume a sessão e sobe o KWin + KDE Plasma Mobile na tela do A57.',
    'ins8t': 'Volte para a One UI quando quiser',
    'ins8x': 'Segure <strong>Volume Cima + Volume Baixo</strong> por 3 segundos ou use <strong>Back to One UI</strong>. A verificação completa de ida e volta ainda está pendente.',
    'insAs1t': 'Antes de instalar',
    'insAs1x': 'Backup obrigatório. A v0.1.0 é experimental (WIP): use por sua conta e risco e leia o <a href="https://github.com/SuXD-Dev/A57-Arch/blob/main/SECURITY.md" target="_blank" rel="noopener">SECURITY.md</a>.',
    'insAs2t': 'Como voltar para a One UI',
    'insAs2x': 'Segure <strong>Volume Cima + Volume Baixo</strong> por 3 segundos, ou toque em <strong>Back to One UI</strong> dentro do Linux.',
    'insManualSummary': 'Alternativa manual (sem o download pelo app)',
    'insManualText': 'Se o app não conseguir acessar a API de releases, baixe os arquivos num PC, confira o SHA256SUMS, remonte as partes em uma única imagem gzip e envie para o celular:',
    'insManualAfter': 'No app, use <strong>Importar imagem local</strong> (tipo <code>plasma-mobile</code> e o arquivo enviado) e depois <strong>Instalar / atualizar runtime sem PC</strong> para baixar o runtime do A57.',
    'dl.eyebrowLabel': 'Downloads',
    'dl.title': 'Release <span class="hl">v0.1.0</span> — experimental',
    'dl.lead': 'Todos os arquivos ficam no GitHub Releases e cada um tem seu SHA-256. Para instalar pelo app, baixe apenas o <code>onea57.apk</code>: o resto o app resolve sozinho.',
    'dl.note': '<strong>As partes <code>.part-001</code> e <code>.part-002</code> são um único arquivo:</strong> a imagem rootfs <code>.ext4.gz</code> foi dividida em dois pedaços para caber no limite de 2 GiB por arquivo do GitHub. O app baixa e junta automaticamente — se for instalar manualmente, baixe as duas para a mesma pasta.',
    'dl.verified': 'SHA-256 verificado',
    'dl.sumLabel': 'SHA-256',
    'dl.seeHash': 'Ver SHA-256 completo',
    'dl.hideHash': 'Ocultar SHA-256',
    'dl.apkKind': 'App controlador',
    'dl.apkDesc': 'App OneA57 para instalar no Galaxy A57 5G. Baixa o runtime e a imagem, confere os SHA-256 e instala em <code>/data/local/tmp/oneos</code>.',
    'dl.apkSize': '15,04 MB',
    'dl.apkBtn': 'Baixar APK',
    'dl.copyApk': 'Copiar SHA-256 de onea57.apk',
    'dl.stageKind': 'Runtime do A57',
    'dl.stageDesc': 'Runtime sem PC para o a57: scripts, binários, display, GPU e grupos de hardware (~20 MB descompactado). O app instala sozinho.',
    'dl.stageSize': '7,00 MB',
    'dl.stageBtn': 'Baixar runtime',
    'dl.copyStage': 'Copiar SHA-256 do runtime',
    'dl.p1Kind': 'Imagem rootfs · parte 1 de 2',
    'dl.p1Desc': 'Primeira parte da imagem ext4 (Arch Linux ARM + KDE Plasma Mobile) comprimida em gzip. As duas partes compõem a imagem juntas.',
    'dl.p1Size': '1,07 GB',
    'dl.partBadge': 'parte 1 de 2',
    'dl.p1Btn': 'Baixar parte 1',
    'dl.copyP1': 'Copiar SHA-256 da parte 1',
    'dl.p2Kind': 'Imagem rootfs · parte 2 de 2',
    'dl.p2Desc': 'Segunda e última parte da mesma imagem gzip. Baixe as duas partes para a mesma pasta — sozinha, nenhuma delas forma a imagem.',
    'dl.p2Size': '584,27 MB',
    'dl.part2Badge': 'parte 2 de 2',
    'dl.p2Btn': 'Baixar parte 2',
    'dl.copyP2': 'Copiar SHA-256 da parte 2',
    'dl.mfKind': 'Manifesto',
    'dl.mfDesc': 'Ordem das partes, tamanho e SHA-256 de cada parte e da imagem final descompactada (10.737.418.240 bytes).',
    'dl.mfSize': '859 B',
    'dl.mfBtn': 'Baixar manifesto',
    'dl.copyMf': 'Copiar SHA-256 do manifesto',
    'dl.relKind': 'GitHub Releases',
    'dl.relDesc': 'Página da release com todos os arquivos, as notas da versão e o <code>SHA256SUMS</code> com os checksums de tudo.',
    'dl.relBadge': 'pré-release · experimental',
    'dl.relBtn': 'Ver release no GitHub',
    'dl.allBtn': 'Todas as releases',
    'safety.eyebrowLabel': 'Segurança e avisos',
    'safety.title': 'Leia antes de <span class="hl">habilitar qualquer coisa</span>',
    'safety.lead': 'O OneA57 é experimental e poderoso. Estes avisos fazem parte do projeto — leve-os a sério antes de instalar ou de mudar qualquer configuração.',
    'safety.warnTitle': 'Leia antes de instalar',
    'safety.w1': '<strong>Backup obrigatório.</strong> Faça backup dos seus dados antes de testar o OneA57.',
    'safety.w2': '<strong>Software experimental (WIP).</strong> A v0.1.0 é um bring-up: recursos podem falhar e há risco de perda de dados.',
    'safety.w3': '<strong>Sem afiliação.</strong> O OneA57 é um projeto brasileiro independente, não afiliado à Samsung, ao Arch Linux, ao KDE/Plasma nem ao OneOS.',
    'safety.c1t': 'O guest é confiável, não um sandbox',
    'safety.c1x': 'A sessão roda no domínio <code>u:r:ksu:s0</code>, no mesmo kernel e namespace de PID da One UI. Não rode software não confiável, AppImages/Flatpaks desconhecidos ou arquivos <code>.desktop</code> arbitrários esperando isolamento.',
    'safety.c1link': 'Ler o SECURITY.md',
    'safety.c2t': 'Armazenamento da One UI: somente leitura por padrão',
    'safety.c2x': 'O armazenamento interno da One UI é montado somente leitura em <code>/mnt/oneui</code> (<code>ONEOS_SHARE=ro</code>). É uma trava contra acidentes, não uma fronteira de segurança: root dentro do chroot consegue remontar como leitura/escrita. Só habilite escrita se entender o risco.',
    'safety.c3t': 'Partições, boot e KernelSU preservados',
    'safety.c3x': 'Nada é gravado em <code>/system</code>, <code>/vendor</code> ou em qualquer partição, e as imagens de boot do Android não são modificadas. O bootloader e o KernelSU ficam como estão; toda escrita fica em <code>/data/local/tmp/oneos</code>.',
    'safety.c4t': 'Limitações conhecidas da v0.1.0',
    'safety.c4x': 'Câmera fora por enquanto; microfone ainda em desenvolvimento (RMS zero e loops de reconexão); integração celular não verificada; convergência Docked/Desktop desativada; retorno à One UI com verificação de ida e volta pendente.',
    'footer.tagline': 'Arch Linux ARM + KDE Plasma Mobile no Galaxy A57 5G via OneOS — sem flash, sem GSI. Projeto experimental e independente.',
    'footer.colProject': 'Projeto',
    'footer.colDocs': 'Documentação',
    'footer.colCredits': 'Créditos',
    'footer.linkRepo': 'Repositório',
    'footer.linkIssues': 'Issues',
    'footer.linkReleases': 'Releases',
    'footer.linkNotes': 'Notas da v0.1.0',
    'footer.linkChangelog': 'Changelog',
    'footer.linkRelGuide': 'Guia de releases',
    'footer.linkLicense': 'Licença Apache-2.0',
    'cr1': 'OneOS original, base upstream do OneOS Linux',
    'cr2': 'OneOS Linux, base do fork e do stack de exibição',
    'cr3': 'rootfs aarch64 e pacotes',
    'cr4': 'shell móvel, KWin e apps',
    'cr5': 'RADV Vulkan para GPUs Samsung Xclipse',
    'cr6': 'OpenGL/EGL sobre Vulkan',
    'cr7': 'base do hot-switch de container do OneOS',
    'cr8': 'repositório original A57-Arch',
    'footer.rights': '© 2026 OneA57 · Licenciado sob Apache-2.0',
    'footer.disclaimer': 'Projeto independente, sem afiliação com Samsung, Google, Arch Linux, KDE ou OneOS. Marcas pertencem aos seus donos.'

    },
    en: {
    meta: {
      title: 'OneA57 — Arch Linux ARM + Plasma Mobile on the Galaxy A57',
      desc: 'OneA57 runs Arch Linux ARM + KDE Plasma Mobile as a guest inside OneOS on the Galaxy A57 5G (SM-A576B), on the One UI kernel — no flashing, no GSI. v0.1.0 experimental.',
      ogTitle: 'OneA57 — Arch Linux ARM + KDE Plasma Mobile on the Galaxy A57 5G',
      ogDesc: 'Arch Linux ARM + KDE Plasma Mobile as a guest inside OneOS on the Galaxy A57 5G, on the One UI kernel. No flashing, no GSI. v0.1.0 experimental.',
      ogAlt: 'OneA57: Arch Linux, AxionAOSP and more, next to One UI on the Galaxy A57 5G. Nothing flashed.'
    },
    'snack.shaCopied': 'SHA-256 copied to the clipboard',
    'snack.codeCopied': 'Command copied to the clipboard',
    'snack.copyFailed': 'Could not copy. Select the text and copy it manually.',
    'snack.langChanged': 'Language: English',
    'a11y.skip': 'Skip to content',
    'a11y.newTab': ' (opens in a new tab)',
    'a11y.navMain': 'Sections',
    'a11y.navMobile': 'Sections (mobile menu)',
    'a11y.langGroup': 'Language',
    'a11y.themeToLight': 'Switch to light theme',
    'a11y.themeToDark': 'Switch to dark theme',
    'a11y.openMenu': 'Open menu',
    'a11y.closeMenu': 'Close menu',
    'a11y.backTop': 'Back to top',
    'a11y.badges': 'Project summary',
    'a11y.paths': 'Where OneA57 writes',
    'a11y.archChips': 'Guest paths',
    'a11y.installAside': 'Install notes',
    'a11y.footerLinks': 'Project links',
    'a11y.repoGithub': 'GitHub repository (opens in a new tab)',
    'brand.ver': 'v0.1.0 · experimental',
    'nav.what': 'Overview',
    'nav.how': 'How it works',
    'nav.req': 'Requirements',
    'nav.install': 'Install',
    'nav.downloads': 'Downloads',
    'nav.safety': 'Safety',
    'hero.eyebrow': 'OneA57 · Galaxy A57 5G (SM-A576B)',
    'hero.titleA': 'Arch Linux ARM + KDE Plasma Mobile on the <span class="hl">Galaxy A57 5G</span>',
    'hero.titleB': 'via OneOS — no flashing, no GSI.',
    'hero.lead': 'OneA57 runs a full Arch Linux ARM with KDE Plasma Mobile as a guest inside OneOS Linux, using the One UI kernel. Nothing is written to partitions: everything lives in <code>/data/local/tmp</code>, and One UI stays the main system.',
    'hero.badgeA': 'v0.1.0 · experimental',
    'hero.badgeB': 'SM-A576B',
    'hero.badgeC': 'One UI 9 / Android 17',
    'hero.badgeD': 'KernelSU',
    'hero.badgeE': 'Apache-2.0',
    'hero.ctaDownload': 'Download v0.1.0',
    'hero.ctaGithub': 'View on GitHub',
    'hero.bannerAlt': 'OneA57 banner: on the left, the logo and the text “Arch Linux, AxionAOSP and more — Nothing flashed. Switch from an app, come back the same way.”; on the right, two Galaxy A57 phones side by side — one on One UI, one running the OneA57 app — linked by arrows going both ways.',
    'stat1l': 'packages in the Arch Linux ARM rootfs',
    'stat2v': '~5.1 GiB',
    'stat2l': 'ext4 rootfs on disk (10.7 GB apparent)',
    'stat3l': 'Vulkan and OpenGL/EGL on the Xclipse 550',
    'stat4l': '120 Hz display · virtual output via wlhost',
    'what.eyebrowLabel': 'Overview',
    'what.title': 'A full Linux as a guest. <span class="hl">One UI still runs the show.</span>',
    'what.lead': 'OneA57 is the family of alternative ROMs for the Galaxy A57 5G — Arch Linux, AxionAOSP and more. This first one is a bring-up fork of OneOS Linux that boots Arch Linux ARM + KDE Plasma Mobile as a guest, without touching the device partitions.',
    'what.isTitle': 'What it is',
    'what.isSub': 'What OneA57 does on your Galaxy A57',
    'what.is1': '<strong>Arch Linux ARM (aarch64) + KDE Plasma Mobile</strong> running as a guest inside OneOS Linux.',
    'what.is2': '<strong>Uses the One UI kernel.</strong> The guest does not boot a kernel of its own.',
    'what.is3': '<strong>Direct ext4 image</strong> at <code>/data/local/tmp/oneos/system.raw</code>: every write stays under <code>/data/local/tmp</code>.',
    'what.is4': '<strong>Xclipse 550 GPU</strong> exposed through <code>radv-xclipse</code> (Vulkan) and Mesa <code>Zink</code> (OpenGL/EGL).',
    'what.is5': '<strong>One UI stays the main system</strong> and can be brought back at any time.',
    'what.notTitle': 'What it is not',
    'what.notSub': 'So there is no doubt before you install',
    'what.not1': '<strong>Not a ROM flash.</strong> No partition is written.',
    'what.not2': '<strong>Not a GSI</strong> or an Android system image.',
    'what.not3': '<strong>Does not replace or format One UI.</strong> KernelSU is preserved.',
    'what.not4': '<strong>Not a security sandbox.</strong> The guest runs as root (<code>u:r:ksu:s0</code>), on the same kernel as One UI.',
    'what.not5': '<strong>No camera yet</strong>, and the microphone is a work in progress.',
    'what.ruleKicker': 'The golden rule',
    'what.ruleText': 'One UI stays the main system. <span class="muted">Nothing is written to <code>/system</code>, <code>/vendor</code> or any partition — everything stays in <code>/data/local/tmp</code>, and boot and KernelSU are preserved.</span>',
    'how.eyebrowLabel': 'How it works',
    'how.title': 'From tapping Launch to <span class="hl">returning to One UI</span>',
    'how.lead': 'No flashing and no second kernel: OneOS performs an in-place handoff on the One UI kernel, hands the display to KDE Plasma Mobile and gives everything back to One UI whenever you want.',
    'arch.device': 'Galaxy A57 5G',
    'arch.note': 'All inside the same One UI kernel',
    'arch.hostRole': 'Main system',
    'arch.hostTitle': 'One UI 9',
    'arch.hostMeta': 'Android 17 · KernelSU (u:r:ksu:s0)',
    'arch.osRole': 'Host',
    'arch.osTitle': 'OneOS',
    'arch.guestRole': 'Guest',
    'arch.guestTitle': 'Arch Linux ARM + KDE Plasma Mobile',
    'arch.guestMeta': 'chroot · 705 packages · KWin 6.8.4 virtual',
    'arch.chip1': 'GPU: radv-xclipse + Zink',
    'arch.chip2': 'Output: wlhost → SurfaceFlinger',
    'arch.ret': '<strong>Back to One UI:</strong> hold Volume Up + Volume Down for 3 s or use Back to One UI — <code>return_to_oneui.sh</code> stops the guest, restores SurfaceFlinger and hands the display back to One UI.',
    'arch.caption': 'Flow diagram: One UI + KernelSU → OneOS → Arch Linux ARM + KDE Plasma Mobile guest, with radv-xclipse + Zink GPU, wlhost output and the return to One UI.',
    'step1t': 'One UI + KernelSU',
    'step1x': 'One UI 9 on Android 17 runs normally on the Galaxy A57 5G, with root active through KernelSU (domain u:r:ksu:s0, SELinux Enforcing). It is the main system — and stays that way.',
    'step2t': 'OneOS takes over the session',
    'step2x': 'The handoff is in-place: oneos_switch.sh stops the parts of One UI it needs to replace and starts guest_start.sh inside a shared kernel, /dev and network namespace.',
    'step3t': 'Arch + Plasma Mobile guest',
    'step3x': 'The ext4 image at /data/local/tmp/oneos/system.raw is mounted as the guest root (chroot): Arch Linux ARM aarch64 with 705 packages, KWin 6.8.4 virtual with Xwayland and the KDE Plasma Mobile shell.',
    'step4t': 'GPU and display',
    'step4x': 'The Xclipse 550 shows up as /dev/dri/renderD128 with the radv-xclipse Vulkan ICD; Qt, KWin and Xwayland apps use OpenGL/EGL through Mesa Zink. KWin renders off-screen at 1080×2340, and the wlhost path (KWin → PipeWire → X400Display → SurfaceFlinger) presents the frames.',
    'step5t': 'Back to One UI',
    'step5x': 'Hold Volume Up + Volume Down for 3 seconds or use Back to One UI: return_to_oneui.sh stops the guest, restores SurfaceFlinger and hands the display back to One UI. Full round-trip verification is still pending.',
    'req.eyebrowLabel': 'Requirements',
    'req.title': 'Before you start, <span class="hl">check the list</span>',
    'req.lead': 'OneA57 v0.1.0 was built for one device only and depends on root. If anything below does not match your Galaxy A57, do not install it.',
    'req1t': 'Galaxy A57 5G (SM-A576B)',
    'req1x': 'This model only (a57x, Exynos s5e8865, Xclipse 550). OneA57 v0.1.0 was not made for any other device.',
    'req2t': 'One UI 9 / Android 17',
    'req2x': 'The base validated in this bring-up: One UI on Android 17 (SDK 37).',
    'req3t': 'Root with KernelSU active',
    'req3x': 'OneA57 uses root for the in-place handoff. KernelSU is preserved.',
    'req4t': 'Network access to download the runtime and image',
    'req4x': 'The app downloads the runtime and image parts straight from GitHub Releases. You do not need to install the original OneOS app: OneOS Linux is the stack behind OneA57.',
    'req5t': 'OneA57 app (onea57.apk)',
    'req5x': 'The controller installed from the release: it downloads the runtime and the image, checks the hashes and installs to /data/local/tmp/oneos.',
    'req6t': 'Enough free storage',
    'req6x': 'About 11 GB free under /data/local/tmp, plus room for the temporary download in the app cache.',
    'req7t': 'Backup up to date and phone charging',
    'req7x': 'Back up your data before testing and keep the phone charging while downloading and installing.',
    'req.cardTitle': 'Galaxy A57 5G',
    'req.cardSub': 'SM-A576B · a57x · Exynos s5e8865',
    'spec1k': 'Model', 'spec2k': 'SoC', 'spec3k': 'GPU', 'spec4k': 'Display', 'spec5k': 'System', 'spec6k': 'Root', 'spec7k': 'Image',
    'spec4v': '1080×2340 · 120 Hz · scale 3',
    'spec5v': 'One UI 9 on Android 17 (SDK 37)',
    'spec7v': 'ext4 · 10,737,418,240 bytes (~5.1 GiB on disk)',
    'install.eyebrowLabel': 'Install',
    'install.title': 'From download to first boot, <span class="hl">no PC needed</span>',
    'install.lead': 'The OneA57 app downloads the runtime and the image parts, verifies every SHA-256, streams the decompression and installs everything to <code>/data/local/tmp/oneos/system.raw</code>. No partition is written.',
    'ins1t': 'Back up and keep the phone charging',
    'ins1x': 'OneA57 is experimental. Back up your data first and keep the device plugged in during the process.',
    'ins2t': 'Download onea57.apk',
    'ins2x': 'Download the APK straight to the phone — or grab every release file on a PC if you prefer to check the hashes first.',
    'ins2btn': 'Download onea57.apk',
    'ins3t': 'Verify the SHA-256 hashes (recommended)',
    'ins3x': 'On a PC with the GitHub CLI installed, run this in the folder where you want to save the files. It downloads every v0.1.0 file — including SHA256SUMS — and checks the hashes:',
    'ins3det': 'No GitHub CLI? Fetch SHA256SUMS with curl',
    'ins3detx': 'Download SHA256SUMS and every file it lists into the same folder, then run the check:',
    'code.verifyLabel': 'Terminal',
    'code.copy': 'Copy',
    'code.copied': 'Copied!',
    'code.copyVerifyAria': 'Copy verification commands',
    'code.verifyPreAria': 'Commands to download and verify the release',
    'code.curlLabel': 'curl + sha256sum',
    'code.copyCurlAria': 'Copy curl commands',
    'code.curlPreAria': 'Commands to download SHA256SUMS and verify',
    'code.manualLabel': 'Reassemble + adb',
    'code.copyManualAria': 'Copy reassembly commands',
    'code.manualPreAria': 'Commands to reassemble the parts and push via adb',
    'ins4t': 'Install the APK on the Galaxy A57',
    'ins4x': 'Open onea57.apk on the device and allow installs from unknown sources when Android asks.',
    'ins5t': 'Open OneA57 and grant root',
    'ins5x': 'When KernelSU asks, allow root access for the OneA57 app.',
    'ins6t': 'Download the image from the app',
    'ins6x': 'Tap <strong>Download image from Releases / URL</strong> → <strong>Browse GitHub Releases</strong> → pick <code>onea57-a57-plasma-mobile-v0.1.0.ext4.gz</code>. The app downloads the runtime <code>onea57-a57-stage-v0.1.0.tar.gz</code>, both parts and the manifest, verifies every SHA-256, streams the decompression and installs to <code>/data/local/tmp/oneos/system.raw</code>.',
    'ins7t': 'Launch the session',
    'ins7x': 'Tap <strong>Launch</strong>. OneOS takes over the session and brings up KWin + KDE Plasma Mobile on the A57 display.',
    'ins8t': 'Return to One UI whenever you want',
    'ins8x': 'Hold <strong>Volume Up + Volume Down</strong> for 3 seconds or use <strong>Back to One UI</strong>. Full round-trip verification is still pending.',
    'insAs1t': 'Before installing',
    'insAs1x': 'Backup required. v0.1.0 is experimental (WIP): use it at your own risk and read <a href="https://github.com/SuXD-Dev/A57-Arch/blob/main/SECURITY.md" target="_blank" rel="noopener">SECURITY.md</a>.',
    'insAs2t': 'How to get back to One UI',
    'insAs2x': 'Hold <strong>Volume Up + Volume Down</strong> for 3 seconds, or tap <strong>Back to One UI</strong> inside Linux.',
    'insManualSummary': 'Manual fallback (no in-app release download)',
    'insManualText': 'If the app cannot reach the releases API, download the files on a PC, verify SHA256SUMS, reassemble the parts into one gzipped image and push it to the phone:',
    'insManualAfter': 'In the app, use <strong>Import local image</strong> (type <code>plasma-mobile</code> and the pushed file), then <strong>Install / update runtime without PC</strong> to fetch the A57 runtime.',
    'dl.eyebrowLabel': 'Downloads',
    'dl.title': 'Release <span class="hl">v0.1.0</span> — experimental',
    'dl.lead': 'Every file lives on GitHub Releases and each one has its own SHA-256. To install through the app, download only <code>onea57.apk</code>: the app takes care of the rest.',
    'dl.note': '<strong>The <code>.part-001</code> and <code>.part-002</code> parts are one single file:</strong> the <code>.ext4.gz</code> rootfs image was split in two to fit GitHub\u2019s 2 GiB per-file limit. The app downloads and joins them automatically — if you install manually, download both into the same folder.',
    'dl.verified': 'SHA-256 verified',
    'dl.sumLabel': 'SHA-256',
    'dl.seeHash': 'Show full SHA-256',
    'dl.hideHash': 'Hide SHA-256',
    'dl.apkKind': 'Controller app',
    'dl.apkDesc': 'OneA57 app to install on the Galaxy A57 5G. Downloads the runtime and the image, checks the SHA-256 hashes and installs to <code>/data/local/tmp/oneos</code>.',
    'dl.apkSize': '15.04 MB',
    'dl.apkBtn': 'Download APK',
    'dl.copyApk': 'Copy SHA-256 of onea57.apk',
    'dl.stageKind': 'A57 runtime',
    'dl.stageDesc': 'Zero-PC runtime for a57: scripts, binaries, display, GPU and hardware groups (~20 MB unpacked). The app installs it automatically.',
    'dl.stageSize': '7.00 MB',
    'dl.stageBtn': 'Download runtime',
    'dl.copyStage': 'Copy runtime SHA-256',
    'dl.p1Kind': 'Rootfs image · part 1 of 2',
    'dl.p1Desc': 'First part of the gzipped ext4 image (Arch Linux ARM + KDE Plasma Mobile). The two parts make up the image together.',
    'dl.p1Size': '1.07 GB',
    'dl.partBadge': 'part 1 of 2',
    'dl.p1Btn': 'Download part 1',
    'dl.copyP1': 'Copy part 1 SHA-256',
    'dl.p2Kind': 'Rootfs image · part 2 of 2',
    'dl.p2Desc': 'Second and last part of the same gzip image. Download both parts into the same folder — neither part forms the image on its own.',
    'dl.p2Size': '584.27 MB',
    'dl.part2Badge': 'part 2 of 2',
    'dl.p2Btn': 'Download part 2',
    'dl.copyP2': 'Copy part 2 SHA-256',
    'dl.mfKind': 'Manifest',
    'dl.mfDesc': 'Part order, size and SHA-256 of each part and of the final uncompressed image (10,737,418,240 bytes).',
    'dl.mfSize': '859 B',
    'dl.mfBtn': 'Download manifest',
    'dl.copyMf': 'Copy manifest SHA-256',
    'dl.relKind': 'GitHub Releases',
    'dl.relDesc': 'Release page with every file, the release notes and <code>SHA256SUMS</code> with the checksums for everything.',
    'dl.relBadge': 'pre-release · experimental',
    'dl.relBtn': 'View release on GitHub',
    'dl.allBtn': 'All releases',
    'safety.eyebrowLabel': 'Safety & warnings',
    'safety.title': 'Read before you <span class="hl">enable anything</span>',
    'safety.lead': 'OneA57 is experimental and powerful. These warnings are part of the project — take them seriously before installing or changing any setting.',
    'safety.warnTitle': 'Read before installing',
    'safety.w1': '<strong>Backup required.</strong> Back up your data before testing OneA57.',
    'safety.w2': '<strong>Experimental software (WIP).</strong> v0.1.0 is a bring-up: features may fail and there is a risk of data loss.',
    'safety.w3': '<strong>Not affiliated.</strong> OneA57 is an independent Brazilian project, not affiliated with Samsung, Arch Linux, KDE/Plasma or OneOS.',
    'safety.c1t': 'The guest is trusted, not a sandbox',
    'safety.c1x': 'The session runs in the <code>u:r:ksu:s0</code> domain, on the same kernel and PID namespace as One UI. Do not run untrusted software, unknown AppImages/Flatpaks or arbitrary <code>.desktop</code> files expecting isolation.',
    'safety.c1link': 'Read SECURITY.md',
    'safety.c2t': 'One UI storage: read-only by default',
    'safety.c2x': 'One UI internal storage is mounted read-only at <code>/mnt/oneui</code> (<code>ONEOS_SHARE=ro</code>). It is an accident guardrail, not a security boundary: root inside the chroot can remount it read-write. Only enable write access if you understand the risk.',
    'safety.c3t': 'Partitions, boot and KernelSU preserved',
    'safety.c3x': 'Nothing is written to <code>/system</code>, <code>/vendor</code> or any partition, and the Android boot images are not modified. The bootloader and KernelSU stay as they are; every write stays under <code>/data/local/tmp/oneos</code>.',
    'safety.c4t': 'Known limitations of v0.1.0',
    'safety.c4x': 'Camera excluded for now; microphone still a work in progress (zero RMS and reconnect loops); cellular integration not verified; Docked/Desktop convergence disabled; return to One UI with full round-trip verification pending.',
    'footer.tagline': 'Arch Linux ARM + KDE Plasma Mobile on the Galaxy A57 5G via OneOS — no flashing, no GSI. An experimental, independent project.',
    'footer.colProject': 'Project',
    'footer.colDocs': 'Documentation',
    'footer.colCredits': 'Credits',
    'footer.linkRepo': 'Repository',
    'footer.linkIssues': 'Issues',
    'footer.linkReleases': 'Releases',
    'footer.linkNotes': 'v0.1.0 release notes',
    'footer.linkChangelog': 'Changelog',
    'footer.linkRelGuide': 'Release guide',
    'footer.linkLicense': 'Apache-2.0 license',
    'cr1': 'Original OneOS, upstream base of OneOS Linux',
    'cr2': 'OneOS Linux, base of the fork and the display stack',
    'cr3': 'aarch64 rootfs and packages',
    'cr4': 'mobile shell, KWin and apps',
    'cr5': 'RADV Vulkan for Samsung Xclipse GPUs',
    'cr6': 'OpenGL/EGL on top of Vulkan',
    'cr7': 'base of the OneOS container hot-switch',
    'cr8': 'original A57-Arch repository',
    'footer.rights': '© 2026 OneA57 · Licensed under Apache-2.0',
    'footer.disclaimer': 'Independent project, not affiliated with Samsung, Google, Arch Linux, KDE or OneOS. Trademarks belong to their owners.'

    }
  };

  let lang = doc.getAttribute('data-lang') === 'en' ? 'en' : 'pt';

  function t(key) {
    const table = I18N[lang] || I18N.pt;
    if (table && Object.prototype.hasOwnProperty.call(table, key)) return table[key];
    if (Object.prototype.hasOwnProperty.call(I18N.pt, key)) return I18N.pt[key];
    return '';
  }

  function setMeta(attr, name, value) {
    const el = document.querySelector('meta[' + attr + '="' + name + '"]');
    if (el) el.setAttribute('content', value);
  }

  /* ---------------- Theme ---------------- */
  const themeMeta = $('meta[name="theme-color"]');
  function currentTheme() {
    return doc.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
  }
  function refreshThemeBtn() {
    const btn = $('#theme-toggle');
    if (btn) btn.setAttribute('aria-label', t(currentTheme() === 'light' ? 'a11y.themeToDark' : 'a11y.themeToLight'));
  }
  function setTheme(theme, persist) {
    doc.setAttribute('data-theme', theme);
    if (themeMeta) themeMeta.setAttribute('content', theme === 'light' ? '#f3f6ff' : '#000f1f');
    if (persist) store.set('onea57-theme', theme);
    refreshThemeBtn();
  }
  /* Follow the OS color scheme only while the user has no explicit saved choice;
     a toggle click persists and wins from then on. Never writes storage here. */
  const mqLight = window.matchMedia ? window.matchMedia('(prefers-color-scheme: light)') : null;
  function onSystemThemeChange() {
    if (store.get('onea57-theme') !== null) return;
    setTheme(mqLight && mqLight.matches ? 'light' : 'dark', false);
  }
  if (mqLight) {
    if (mqLight.addEventListener) mqLight.addEventListener('change', onSystemThemeChange);
    else if (mqLight.addListener) mqLight.addListener(onSystemThemeChange);
  }

  /* ---------------- Mobile menu ---------------- */
  const menuBtn = $('#menu-toggle');
  const menu = $('#mobile-menu');
  function refreshMenuBtn() {
    if (!menuBtn) return;
    const open = menuBtn.getAttribute('aria-expanded') === 'true';
    menuBtn.setAttribute('aria-label', t(open ? 'a11y.closeMenu' : 'a11y.openMenu'));
  }
  function setMenu(open, returnFocus) {
    if (!menuBtn || !menu) return;
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    menu.hidden = !open;
    refreshMenuBtn();
    if (!open && returnFocus) menuBtn.focus();
  }

  /* ---------------- Snackbar ---------------- */
  let snackTimer = 0;
  function showSnack(message) {
    const bar = $('#snackbar');
    const text = $('#snackbar-text');
    if (!bar || !text || !message) return;
    text.textContent = message;
    bar.classList.add('is-open');
    window.clearTimeout(snackTimer);
    snackTimer = window.setTimeout(() => bar.classList.remove('is-open'), 2800);
  }

  /* ---------------- Language ---------------- */
  function refreshDynamic() {
    refreshThemeBtn();
    refreshMenuBtn();
    resyncCopiedButtons();
    placeIndicator();
    updateSpy();
  }

  function applyLang(next, opts) {
    opts = opts || {};
    lang = next === 'en' ? 'en' : 'pt';
    doc.setAttribute('data-lang', lang);
    doc.setAttribute('lang', lang === 'en' ? 'en' : 'pt-BR');
    window.__onea57Lang = lang;

    $$('[data-i18n]').forEach((el) => { el.textContent = t(el.getAttribute('data-i18n')); });
    $$('[data-i18n-html]').forEach((el) => { el.innerHTML = t(el.getAttribute('data-i18n-html')); });
    $$('[data-i18n-attr]').forEach((el) => {
      el.getAttribute('data-i18n-attr').split(';').forEach((pair) => {
        const i = pair.indexOf(':');
        if (i < 0) return;
        const attr = pair.slice(0, i).trim();
        const key = pair.slice(i + 1).trim();
        if (attr && key) el.setAttribute(attr, t(key));
      });
    });

    const meta = (I18N[lang] || I18N.pt).meta || {};
    document.title = meta.title || document.title;
    setMeta('name', 'description', meta.desc || '');
    setMeta('property', 'og:title', meta.ogTitle || '');
    setMeta('property', 'og:description', meta.ogDesc || '');
    setMeta('property', 'og:locale', lang === 'en' ? 'en_US' : 'pt_BR');
    setMeta('property', 'og:locale:alternate', lang === 'en' ? 'pt_BR' : 'en_US');
    setMeta('property', 'og:image:alt', meta.ogAlt || '');
    setMeta('name', 'twitter:title', meta.ogTitle || '');
    setMeta('name', 'twitter:description', meta.ogDesc || '');
    setMeta('name', 'twitter:image:alt', meta.ogAlt || '');

    $$('.lang-btn').forEach((btn) => {
      btn.setAttribute('aria-pressed', btn.getAttribute('data-lang') === lang ? 'true' : 'false');
    });
    if (opts.persist !== false) store.set('onea57-lang', lang);
    refreshDynamic();
  }

  /* ---------------- Clipboard ---------------- */
  function legacyCopy(text) {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.top = '0';
    area.style.left = '0';
    area.style.opacity = '0';
    const prevFocus = document.activeElement;
    const host = prevFocus && prevFocus !== document.body ? prevFocus : document.body;
    host.appendChild(area);
    area.focus();
    area.select();
    area.setSelectionRange(0, text.length);
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    area.remove();
    if (prevFocus && typeof prevFocus.focus === 'function') {
      try { prevFocus.focus({ preventScroll: true }); } catch (e) { try { prevFocus.focus(); } catch (e2) {} }
    }
    return ok;
  }

  function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        return navigator.clipboard.writeText(text).then(() => true, () => legacyCopy(text));
      }
    } catch (e) { /* writeText threw synchronously: fall through to legacy */ }
    return Promise.resolve(legacyCopy(text));
  }

  /* ---------------- Copy button state (per button, language-aware) ----------------
     The 2 s "copied" state lives in a WeakMap so the timer can be cancelled when the
     language is re-applied or the button is clicked again, and the visible label /
     aria-label / icon are always re-synced to the current language (never to the one
     captured before the switch). */
  const COPY_RESET_MS = 2000;
  const copyState = new WeakMap(); /* btn -> { timer, expires, prevAria } */

  function copyLabelEl(btn) {
    return btn.querySelector('[data-copy-label]');
  }

  function cancelCopyTimer(btn) {
    const state = copyState.get(btn);
    if (state && state.timer) window.clearTimeout(state.timer);
    copyState.delete(btn);
  }

  /* Restores the action aria-label in the CURRENT language: recomputed from
     data-i18n-attr when present, otherwise the static value saved on mark. */
  function restoreCopyAria(btn, state) {
    if (!btn.hasAttribute || !btn.hasAttribute('aria-label')) return;
    const spec = btn.getAttribute('data-i18n-attr');
    if (spec) {
      const pairs = spec.split(';');
      for (let i = 0; i < pairs.length; i++) {
        const j = pairs[i].indexOf(':');
        if (j < 0) continue;
        if (pairs[i].slice(0, j).trim() === 'aria-label') {
          btn.setAttribute('aria-label', t(pairs[i].slice(j + 1).trim()));
          return;
        }
      }
    }
    if (state && typeof state.prevAria === 'string') btn.setAttribute('aria-label', state.prevAria);
  }

  function resetCopyBtn(btn) {
    const state = copyState.get(btn);
    cancelCopyTimer(btn);
    if (!btn.classList) return;
    btn.classList.remove('is-copied');
    const label = copyLabelEl(btn);
    if (label) label.textContent = t('code.copy');
    restoreCopyAria(btn, state);
  }

  function markCopyBtn(btn) {
    const prev = copyState.get(btn);
    cancelCopyTimer(btn);
    btn.classList.add('is-copied');
    const label = copyLabelEl(btn);
    if (label) label.textContent = t('code.copied');
    const state = {
      timer: 0,
      expires: Date.now() + COPY_RESET_MS,
      prevAria: prev ? prev.prevAria : btn.getAttribute('aria-label')
    };
    if (btn.hasAttribute && btn.hasAttribute('aria-label')) btn.setAttribute('aria-label', t('code.copied'));
    state.timer = window.setTimeout(() => resetCopyBtn(btn), COPY_RESET_MS);
    copyState.set(btn, state);
  }

  /* Language applied while a button still shows the copied state: re-sync label and
     aria-label to code.copied in the new language and keep the remaining time, so the
     button still returns to the normal label (code.copy) in the current language. */
  function resyncCopiedButtons() {
    $$('.copy-btn.is-copied').forEach((btn) => {
      const state = copyState.get(btn);
      const remaining = state ? Math.max(0, state.expires - Date.now()) : COPY_RESET_MS;
      cancelCopyTimer(btn);
      const label = copyLabelEl(btn);
      if (label) label.textContent = t('code.copied');
      const prevAria = state ? state.prevAria : btn.getAttribute('aria-label');
      if (btn.hasAttribute && btn.hasAttribute('aria-label')) btn.setAttribute('aria-label', t('code.copied'));
      const next = { timer: 0, expires: Date.now() + remaining, prevAria: prevAria };
      next.timer = window.setTimeout(() => resetCopyBtn(btn), remaining);
      copyState.set(btn, next);
    });
  }

  /* ---------------- Navigation state ---------------- */
  const navLinks = $$('.nav__link');
  const menuLinks = $$('.mobile-menu__link');
  const navIndicator = $('#nav-indicator');
  const sections = navLinks
    .map((a) => { const href = a.getAttribute('href'); return href && href.length > 1 ? document.getElementById(href.slice(1)) : null; })
    .filter(Boolean);
  let activeId = '';

  function placeIndicator() {
    if (!navIndicator) return;
    const link = navLinks.find((a) => a.getAttribute('href') === '#' + activeId);
    if (!link || !link.offsetWidth) {
      navIndicator.classList.remove('is-visible');
      return;
    }
    const parent = navIndicator.offsetParent;
    if (parent) {
      const linkRect = link.getBoundingClientRect();
      const parentRect = parent.getBoundingClientRect();
      const x = linkRect.left - parentRect.left - parent.clientLeft;
      navIndicator.style.width = linkRect.width + 'px';
      navIndicator.style.transform = 'translateX(' + x + 'px)';
    } else {
      navIndicator.style.width = link.offsetWidth + 'px';
      navIndicator.style.transform = 'translateX(' + link.offsetLeft + 'px)';
    }
    navIndicator.classList.add('is-visible');
  }

  /* rAF-debounced reposition, used by layout-affecting events (ResizeObserver,
     font loading, breakpoint changes) to avoid work loops. */
  let indicatorRaf = 0;
  function scheduleIndicator() {
    if (indicatorRaf) return;
    indicatorRaf = window.requestAnimationFrame(() => { indicatorRaf = 0; placeIndicator(); });
  }

  function setActive(id) {
    if (id === activeId) return;
    activeId = id;
    navLinks.concat(menuLinks).forEach((a) => {
      if (id && a.getAttribute('href') === '#' + id) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    });
    placeIndicator();
  }

  function updateSpy() {
    const bar = $('#app-bar');
    const barH = bar ? bar.offsetHeight : 64;
    const probe = window.scrollY + barH + 110;
    let current = '';
    for (let i = 0; i < sections.length; i++) {
      const top = sections[i].getBoundingClientRect().top + window.scrollY;
      if (top <= probe) current = sections[i].id;
    }
    const docEl = document.documentElement;
    if (sections.length && window.innerHeight + window.scrollY >= docEl.scrollHeight - 4) {
      current = sections[sections.length - 1].id;
    }
    setActive(current);
  }

  /* ---------------- Scroll loop ---------------- */
  const appBar = $('#app-bar');
  const fab = $('#fab-top');
  let ticking = false;
  function onScrollFrame() {
    ticking = false;
    const y = window.scrollY || window.pageYOffset || 0;
    if (appBar) appBar.classList.toggle('is-scrolled', y > 6);
    if (fab) fab.classList.toggle('is-visible', y > 560);
    updateSpy();
  }
  function requestScrollFrame() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(onScrollFrame);
  }

  /* ---------------- Events ---------------- */
  const themeToggle = $('#theme-toggle');
  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      setTheme(currentTheme() === 'light' ? 'dark' : 'light', true);
    });
  }

  $$('.lang-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.getAttribute('data-lang');
      if (next === lang) return;
      applyLang(next);
      showSnack(t('snack.langChanged'));
    });
  });

  if (menuBtn && menu) {
    menuBtn.addEventListener('click', () => setMenu(menu.hidden, false));
    menu.addEventListener('click', (e) => {
      if (e.target && e.target.closest && e.target.closest('a')) setMenu(false, false);
    });
    document.addEventListener('click', (e) => {
      if (menu.hidden) return;
      const target = e.target;
      if (!(target instanceof Element)) return;
      if (menu.contains(target) || menuBtn.contains(target)) return;
      setMenu(false, false);
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !menu.hidden) setMenu(false, true);
    });
    if (mqDesktop.addEventListener) {
      mqDesktop.addEventListener('change', (e) => { if (e.matches) setMenu(false, false); });
    }
  }

  document.addEventListener('click', (e) => {
    const target = e.target;
    if (!(target instanceof Element)) return;
    const btn = target.closest('.copy-btn');
    if (!btn) return;
    const selector = btn.getAttribute('data-copy-target');
    const source = selector ? $(selector) : null;
    const text = source ? source.textContent.trim() : (btn.getAttribute('data-copy-text') || '');
    if (!text) return;
    copyText(text).then((ok) => {
      showSnack(t(ok ? (btn.getAttribute('data-copied-msg') || 'snack.codeCopied') : 'snack.copyFailed'));
      if (!ok) return;
      markCopyBtn(btn);
    });
  });

  if (fab) {
    fab.addEventListener('click', () => {
      const behavior = mqReduce.matches ? 'auto' : 'smooth';
      try { window.scrollTo({ top: 0, behavior }); } catch (e) { window.scrollTo(0, 0); }
      const brand = $('.app-bar .brand');
      if (brand) brand.focus({ preventScroll: true });
    });
  }

  window.addEventListener('scroll', requestScrollFrame, { passive: true });
  window.addEventListener('resize', () => { placeIndicator(); requestScrollFrame(); });
  window.addEventListener('load', () => { placeIndicator(); requestScrollFrame(); });

  /* Reposition the nav indicator when webfonts finish loading, when the nav box
     changes size (including becoming visible on mobile→desktop) and when the
     desktop breakpoint flips. All guarded; ResizeObserver is debounced via rAF. */
  if (document.fonts && document.fonts.addEventListener) {
    document.fonts.addEventListener('loadingdone', () => { scheduleIndicator(); requestScrollFrame(); });
  }
  if ('ResizeObserver' in window && navIndicator) {
    try {
      const roTarget = navIndicator.parentElement || $('.nav');
      if (roTarget) {
        const ro = new window.ResizeObserver(() => scheduleIndicator());
        ro.observe(roTarget);
      }
    } catch (e) { /* ResizeObserver unavailable: resize/load events still cover it */ }
  }
  if (mqDesktop.addEventListener) {
    mqDesktop.addEventListener('change', () => { scheduleIndicator(); });
  }

  /* ---------------- Reveal on scroll ---------------- */
  const revealEls = $$('[data-reveal]');
  if (revealEls.length) {
    if (!('IntersectionObserver' in window) || mqReduce.matches) {
      revealEls.forEach((el) => el.classList.add('is-visible'));
    } else {
      doc.classList.add('has-reveal');
      try {
        const io = new IntersectionObserver((entries, observer) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-visible');
              observer.unobserve(entry.target);
            }
          });
        }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });
        revealEls.forEach((el) => io.observe(el));
      } catch (e) {
        doc.classList.remove('has-reveal');
        revealEls.forEach((el) => el.classList.add('is-visible'));
      }
    }
  }

  /* ---------------- Init ---------------- */
  applyLang(lang, { persist: false });
  setTheme(currentTheme(), false);
  requestScrollFrame();
  if (document.fonts && document.fonts.ready && document.fonts.ready.then) {
    document.fonts.ready.then(() => { placeIndicator(); requestScrollFrame(); });
  }
})();
