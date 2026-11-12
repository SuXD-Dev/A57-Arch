#!/usr/bin/env node
// scripts/validate-site.mjs
// QA local do site estatico OneA57 (docs/ publicado no GitHub Pages em /A57-Arch/).
// Sem dependencias externas. Uso: node scripts/validate-site.mjs
// Exit code 0 = sem erros (avisos permitidos); 1 = ha erros.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(SCRIPT_DIR, '..');
const DOCS = path.join(ROOT, 'docs');
const SITE_BASE = 'https://suxd-dev.github.io/A57-Arch/';
const SITE_PREFIX = '/A57-Arch/';

// ---------- coleta de resultados ----------
const errors = [];
const warnings = [];
const errorIndex = new Map();
const warningIndex = new Map();

function addIssue(list, index, file, line, message, count = 1) {
  const key = `${file}|${message}`;
  const existing = index.get(key);
  if (existing) {
    existing.count += count;
    if (typeof line === 'number' && (existing.line == null || line < existing.line)) existing.line = line;
    return;
  }
  const item = { file, line: typeof line === 'number' ? line : null, message, count };
  index.set(key, item);
  list.push(item);
}
const err = (file, line, message, count = 1) => addIssue(errors, errorIndex, file, line, message, count);
const warn = (file, line, message, count = 1) => addIssue(warnings, warningIndex, file, line, message, count);

const rel = (abs) => path.relative(ROOT, abs).split(path.sep).join('/');
const relDocs = (abs) => path.relative(DOCS, abs).split(path.sep).join('/');
const existsFile = (abs) => {
  try { return fs.statSync(abs).isFile(); } catch { return false; }
};
const existsDir = (abs) => {
  try { return fs.statSync(abs).isDirectory(); } catch { return false; }
};

function makeLineFinder(text) {
  const starts = [0];
  for (let i = 0; i < text.length; i++) if (text.charCodeAt(i) === 10) starts.push(i + 1);
  return (offset) => {
    let lo = 0, hi = starts.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (starts[mid] <= offset) lo = mid; else hi = mid - 1;
    }
    return lo + 1;
  };
}

const NAMED_ENTITIES = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ',
  ldquo: '\u201C', rdquo: '\u201D', lsquo: '\u2018', rsquo: '\u2019',
  mdash: '\u2014', ndash: '\u2013', hellip: '\u2026', middot: '\u00B7',
  copy: '\u00A9', reg: '\u00AE', trade: '\u2122', rarr: '\u2192', larr: '\u2190',
};
function decodeEntities(str) {
  return String(str).replace(/&(#x[0-9a-f]+|#\d+|[a-z][a-z0-9]*);/gi, (m, body) => {
    if (body[0] === '#') {
      const code = body[1] === 'x' || body[1] === 'X' ? parseInt(body.slice(2), 16) : parseInt(body.slice(1), 10);
      if (Number.isFinite(code) && code > 0 && code <= 0x10ffff) {
        try { return String.fromCodePoint(code); } catch { return m; }
      }
      return m;
    }
    const named = NAMED_ENTITIES[body.toLowerCase()];
    return named !== undefined ? named : m;
  });
}

const blankKeepNewlines = (m) => m.replace(/[^\n]/g, ' ');

const ATTR_RE = /([^\s"'>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
function parseAttrs(attrText) {
  const attrs = [];
  ATTR_RE.lastIndex = 0;
  let m;
  while ((m = ATTR_RE.exec(attrText)) !== null) {
    const name = m[1].toLowerCase();
    const raw = m[2] ?? m[3] ?? m[4] ?? '';
    attrs.push({ name, value: decodeEntities(raw), hasValue: m[2] !== undefined || m[3] !== undefined || m[4] !== undefined });
  }
  return attrs;
}

const TAG_RE = /<\s*([a-zA-Z][a-zA-Z0-9:-]*)((?:"[^"]*"|'[^']*'|[^'">])*)>/g;
function* iterateTags(markup) {
  TAG_RE.lastIndex = 0;
  let m;
  while ((m = TAG_RE.exec(markup)) !== null) {
    const tagName = m[1].toLowerCase();
    let attrText = m[2] || '';
    // Evita falsos positivos em texto solto do tipo "a < b" quando nao ha separador apos o nome.
    if (attrText && !/^[\s/>]/.test(attrText)) continue;
    yield { tag: tagName, attrText, offset: m.index, raw: m[0] };
  }
}

const JSONLD_TYPE_RE = /\btype\s*=\s*(?:"application\/ld\+json"|'application\/ld\+json'|application\/ld\+json)/i;

function loadHtml(file) {
  const raw = fs.readFileSync(file, 'utf8');
  const withoutComments = raw.replace(/<!--[\s\S]*?-->/g, blankKeepNewlines);
  const lineOf = makeLineFinder(raw);

  // Blocos JSON-LD (extraidos antes de remover <script>).
  const jsonLd = [];
  const scriptRe = /<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi;
  let sm;
  while ((sm = scriptRe.exec(withoutComments)) !== null) {
    if (JSONLD_TYPE_RE.test(sm[1] || '')) {
      jsonLd.push({ body: sm[2], line: lineOf(sm.index) });
    }
  }

  // Markup sem comentarios e sem conteudo de <script>/<style>, preservando offsets/linhas.
  const markup = withoutComments
    .replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, blankKeepNewlines)
    .replace(/<style\b[^>]*>[\s\S]*?<\/style\s*>/gi, blankKeepNewlines);

  const ids = new Map();      // id -> contagem
  const anchors = new Set();  // ids + name de <a>
  const refs = [];            // { attr, value, tag, line }
  let title = null;
  let htmlLang = '';
  const metas = new Map();    // name/property (lower) -> [values]
  let canonical = null;

  for (const t of iterateTags(markup)) {
    const attrs = parseAttrs(t.attrText);
    const line = lineOf(t.offset);

    if (t.tag === 'html') {
      const lang = attrs.find((a) => a.name === 'lang');
      if (lang) htmlLang = lang.value.trim();
    }

    if ((t.tag === 'a' || t.tag === 'area') && !attrs.some((a) => a.name === 'id')) {
      const nm = attrs.find((a) => a.name === 'name');
      if (nm && nm.value.trim()) anchors.add(nm.value.trim());
    }

    for (const a of attrs) {
      if (a.name === 'id' && a.value.trim() !== '') {
        const id = a.value.trim();
        ids.set(id, (ids.get(id) || 0) + 1);
        anchors.add(id);
      } else if (a.name === 'href' || a.name === 'xlink:href' || a.name === 'src') {
        refs.push({ attr: a.name, value: a.value, tag: t.tag, line });
      } else if (a.name === 'srcset') {
        for (const part of a.value.split(',')) {
          const url = part.trim().split(/\s+/)[0];
          if (url) refs.push({ attr: 'srcset', value: url, tag: t.tag, line });
        }
      }
    }

    if (t.tag === 'meta') {
      const keyAttr = attrs.find((a) => a.name === 'name' || a.name === 'property');
      const contentAttr = attrs.find((a) => a.name === 'content');
      const key = keyAttr ? keyAttr.value.trim().toLowerCase() : '';
      const content = contentAttr ? contentAttr.value.trim() : '';
      if (key) {
        if (!metas.has('__content__:' + key)) metas.set('__content__:' + key, []);
        metas.get('__content__:' + key).push(content);
      }
    }

    if (t.tag === 'link') {
      const relAttr = attrs.find((a) => a.name === 'rel');
      const hrefAttr = attrs.find((a) => a.name === 'href');
      if (relAttr && hrefAttr && relAttr.value.toLowerCase().split(/\s+/).includes('canonical')) {
        if (canonical === null) canonical = hrefAttr.value.trim();
      }
    }
  }

  const titleMatch = /<title\b[^>]*>([\s\S]*?)<\/title\s*>/i.exec(markup);
  if (titleMatch) title = decodeEntities(titleMatch[1]).replace(/\s+/g, ' ').trim();

  return { file, raw, lineOf, ids, anchors, refs, title, htmlLang, metas, canonical, jsonLd };
}

const metaContent = (html, key) => {
  const list = html.metas.get('__content__:' + key.toLowerCase());
  if (!list || list.length === 0) return null;
  const first = list.find((v) => v !== '') ?? list[0];
  return first;
};

// ---------- checagens ----------
const stats = {
  htmlFiles: 0,
  essentialTotal: 0,
  essentialOk: 0,
  refsTotal: 0,
  localRefs: 0,
  fragmentRefs: 0,
  externalIgnored: 0,
  ignoredSchemes: 0,
  cssUrls: 0,
  jsonLdBlocks: 0,
  anchors: 0,
  appJsChecked: false,
};

if (!existsDir(DOCS)) {
  console.error(`ERRO FATAL: diretorio docs/ nao encontrado em ${DOCS}`);
  process.exit(1);
}

// 1) Arquivos essenciais
const ESSENTIAL = [
  'index.html',
  '404.html',
  '.nojekyll',
  'site-assets/style.css',
  'site-assets/app.js',
  'site-assets/img/favicon.svg',
  'site-assets/img/favicon-32.png',
  'site-assets/img/apple-touch-icon.png',
  'site-assets/img/onea57-social-preview.png',
];
stats.essentialTotal = ESSENTIAL.length;
for (const item of ESSENTIAL) {
  const abs = path.join(DOCS, item);
  if (existsFile(abs)) stats.essentialOk++;
  else err(`docs/${item}`, null, item.startsWith('.') ? 'arquivo essencial ausente (docs/.nojekyll e obrigatorio para o Pages)' : 'arquivo essencial ausente');
}

// 2) Paginas HTML
const htmlFiles = ['index.html', '404.html']
  .map((name) => path.join(DOCS, name))
  .filter((abs) => existsFile(abs));
const htmlCache = new Map();
function getHtml(abs) {
  if (!htmlCache.has(abs)) htmlCache.set(abs, loadHtml(abs));
  return htmlCache.get(abs);
}
for (const abs of htmlFiles) getHtml(abs);

function resolveLocalTarget(sourceFile, decodedPath) {
  if (decodedPath.startsWith('/')) {
    let p = decodedPath.replace(/^\/+/, '');
    if (p === 'A57-Arch') p = '';
    else if (p.startsWith('A57-Arch/')) p = p.slice('A57-Arch/'.length);
    return path.resolve(DOCS, p || 'index.html');
  }
  return path.resolve(path.dirname(sourceFile), decodedPath);
}

function checkTargetExists(sourceRel, line, rawValue, decodedPath) {
  let target;
  if (decodedPath.startsWith('/')) {
    target = resolveLocalTarget(path.join(DOCS, 'index.html'), decodedPath);
  } else {
    target = path.resolve(path.dirname(path.join(DOCS, sourceRel)), decodedPath);
  }
  const relativeToDocs = path.relative(DOCS, target);
  if (relativeToDocs.startsWith('..') || path.isAbsolute(relativeToDocs)) {
    err(sourceRel, line, `caminho local sai de docs/: ${rawValue}`);
    return null;
  }
  if (existsFile(target)) return target;
  if (existsDir(target)) {
    const indexInside = path.join(target, 'index.html');
    if (existsFile(indexInside)) return indexInside;
    err(sourceRel, line, `diretorio referenciado nao tem index.html: ${rawValue} (${rel(target)})`);
    return null;
  }
  err(sourceRel, line, `arquivo local referenciado nao existe: ${rawValue} -> ${rel(target)}`);
  return null;
}

function checkHtmlFile(abs) {
  const html = getHtml(abs);
  const fileRel = relDocs(abs);
  const fileFromRoot = rel(abs);
  stats.htmlFiles++;

  // 2a) Head basico: title, description, canonical, OG
  if (!html.title) err(fileFromRoot, null, 'falta <title> nao vazio');
  else if (html.title.length > 70) warn(fileFromRoot, null, `titulo com ${html.title.length} caracteres (recomendado <= 70)`);

  if (!html.htmlLang) warn(fileFromRoot, null, 'tag <html> sem atributo lang');
  if (!metaContent(html, 'viewport')) warn(fileFromRoot, null, 'falta <meta name="viewport">');

  const desc = metaContent(html, 'description');
  if (!desc) err(fileFromRoot, null, 'falta <meta name="description"> com conteudo');
  else if (desc.length < 50 || desc.length > 170) warn(fileFromRoot, null, `meta description com ${desc.length} caracteres (recomendado 50-170)`);

  if (!html.canonical) err(fileFromRoot, null, 'falta <link rel="canonical" href="...">');
  else if (!html.canonical.startsWith(SITE_BASE)) warn(fileFromRoot, null, `canonical nao aponta para ${SITE_BASE}: ${html.canonical}`);

  for (const key of ['og:title', 'og:description', 'og:url', 'og:image']) {
    const value = metaContent(html, key);
    if (!value) err(fileFromRoot, null, `falta <meta property="${key}" content="...">`);
  }
  if (!metaContent(html, 'og:type')) warn(fileFromRoot, null, 'falta <meta property="og:type">');
  if (!metaContent(html, 'twitter:card')) warn(fileFromRoot, null, 'falta <meta name="twitter:card">');

  const ogUrl = metaContent(html, 'og:url');
  if (ogUrl && html.canonical && ogUrl !== html.canonical) {
    warn(fileFromRoot, null, `og:url (${ogUrl}) difere do canonical (${html.canonical})`);
  }
  if (ogUrl && !ogUrl.startsWith(SITE_BASE)) warn(fileFromRoot, null, `og:url fora do dominio do site: ${ogUrl}`);

  const ogImage = metaContent(html, 'og:image');
  if (ogImage) {
    if (ogImage.startsWith(SITE_BASE)) {
      const imgRel = decodeURIComponentSafe(ogImage.slice(SITE_BASE.length).split(/[?#]/)[0]);
      const imgAbs = path.resolve(DOCS, imgRel);
      if (!existsFile(imgAbs)) err(fileFromRoot, null, `og:image aponta para arquivo inexistente em docs/: ${ogImage}`);
    } else {
      warn(fileFromRoot, null, `og:image fora do dominio do site: ${ogImage}`);
    }
  }
  if (fileRel === '404.html') {
    const robots = (metaContent(html, 'robots') || '').toLowerCase();
    if (!robots.includes('noindex')) warn(fileFromRoot, null, '404.html sem <meta name="robots" content="noindex">');
  }

  // 2b) JSON-LD
  for (const block of html.jsonLd) {
    stats.jsonLdBlocks++;
    const body = block.body.trim();
    if (!body) { err(fileFromRoot, block.line, 'bloco JSON-LD vazio'); continue; }
    try {
      const parsed = JSON.parse(body);
      if (parsed === null || typeof parsed !== 'object') warn(fileFromRoot, block.line, 'JSON-LD nao e um objeto/array');
    } catch (e) {
      err(fileFromRoot, block.line, `JSON-LD invalido: ${String(e.message).split('\n')[0]}`);
    }
  }

  // 2c) IDs duplicados
  for (const [id, count] of html.ids) {
    if (count > 1) warn(fileFromRoot, null, `id duplicado "${id}" aparece ${count}x no HTML`);
  }
  stats.anchors += html.anchors.size;

  // 2d) Referencias src/href
  for (const ref of html.refs) {
    stats.refsTotal++;
    const raw = ref.value.trim();
    if (!raw) continue;
    if (/^(?:https?:)?\/\//i.test(raw)) { stats.externalIgnored++; continue; }
    if (/^(?:mailto|tel|sms|data|javascript|blob|about|geo|market):/i.test(raw)) { stats.ignoredSchemes++; continue; }

    if (raw.startsWith('#')) {
      const fragment = raw.slice(1);
      if (!fragment) continue;
      stats.fragmentRefs++;
      if (fragment.startsWith(':')) continue; // text fragment (#:~:text=)
      const decoded = decodeURIComponentSafe(fragment);
      if (fragment === 'top') continue;
      if (!html.anchors.has(fragment) && !html.anchors.has(decoded)) {
        err(fileFromRoot, ref.line, `ancora interna inexistente: ${raw}`);
      }
      continue;
    }

    // URL local
    const hashIdx = raw.indexOf('#');
    const fragment = hashIdx >= 0 ? raw.slice(hashIdx + 1) : '';
    const noHash = hashIdx >= 0 ? raw.slice(0, hashIdx) : raw;
    const qIdx = noHash.indexOf('?');
    const pathRaw = qIdx >= 0 ? noHash.slice(0, qIdx) : noHash;
    if (!pathRaw) {
      // ex.: "?x#y" — mesma pagina
      if (fragment && fragment !== 'top' && !fragment.startsWith(':')) {
        stats.fragmentRefs++;
        const dec = decodeURIComponentSafe(fragment);
        if (!html.anchors.has(fragment) && !html.anchors.has(dec)) err(fileFromRoot, ref.line, `ancora interna inexistente: #${fragment}`);
      }
      continue;
    }

    stats.localRefs++;
    const decodedPath = decodeURIComponentSafe(pathRaw);
    if (pathRaw.includes('\\') || decodedPath.includes('\\')) {
      err(fileFromRoot, ref.line, `caminho local usa barra invertida (use /): ${raw}`);
    }
    // Excecao documentada: apenas docs/404.html pode usar caminhos locais absolutos
    // no prefixo do projeto (/A57-Arch/...). O GitHub Pages serve a pagina 404 em
    // qualquer profundidade de caminho (ex.: /A57-Arch/download/v0.1.0/xyz), entao
    // caminhos relativos quebrariam nesses contextos; absolutos nao. O alvo ainda e
    // validado abaixo via checkTargetExists(), que exige o arquivo em docs/.
    const absoluteOk404 = fileRel === '404.html' && /^\/A57-Arch(?:\/|$)/.test(pathRaw);
    if (pathRaw.startsWith('/') && !absoluteOk404) {
      err(fileFromRoot, ref.line, `caminho local comeca com "/" (quebra em subpasta do Pages e no preview local${fileRel === '404.html' ? '; no 404.html use o prefixo /A57-Arch/' : ''}): ${raw}`);
    }
    const target = checkTargetExists(fileRel, ref.line, raw, decodedPath);
    if (target && fragment && !fragment.startsWith(':') && fragment !== 'top' && /\.html?$/i.test(target)) {
      const targetIds = getHtml(target).anchors;
      const dec = decodeURIComponentSafe(fragment);
      if (!targetIds.has(fragment) && !targetIds.has(dec)) {
        warn(fileFromRoot, ref.line, `fragmento #${fragment} nao encontrado no HTML de destino ${rel(target)}: ${raw}`);
      }
    }
  }
}
function decodeURIComponentSafe(s) {
  try { return decodeURIComponent(s); } catch { return s; }
}

for (const abs of htmlFiles) checkHtmlFile(abs);

// 3) URLs locais no CSS
const cssAbs = path.join(DOCS, 'site-assets', 'style.css');
if (existsFile(cssAbs)) {
  const css = fs.readFileSync(cssAbs, 'utf8').replace(/\/\*[\s\S]*?\*\//g, blankKeepNewlines);
  const cssLine = makeLineFinder(css);
  const urlRe = /url\(\s*(?:"([^"]*)"|'([^']*)'|([^)'"\s]+))\s*\)/g;
  let m;
  while ((m = urlRe.exec(css)) !== null) {
    const raw = (m[1] ?? m[2] ?? m[3] ?? '').trim();
    if (!raw) continue;
    if (/^(?:data:|https?:|\/\/|#)/i.test(raw)) continue;
    stats.cssUrls++;
    if (raw.startsWith('/')) {
      err('docs/site-assets/style.css', cssLine(m.index), `url() local comeca com "/": ${raw}`);
    }
    const clean = raw.split(/[?#]/)[0];
    const decoded = decodeURIComponentSafe(clean);
    const target = decoded.startsWith('/')
      ? resolveLocalTarget(cssAbs, decoded)
      : path.resolve(path.dirname(cssAbs), decoded);
    const relToDocs = path.relative(DOCS, target);
    if (relToDocs.startsWith('..') || path.isAbsolute(relToDocs)) {
      err('docs/site-assets/style.css', cssLine(m.index), `url() sai de docs/: ${raw}`);
    } else if (!existsFile(target)) {
      err('docs/site-assets/style.css', cssLine(m.index), `url() aponta para arquivo inexistente: ${raw} -> ${rel(target)}`);
    }
  }
}

// 4) Sintaxe do app.js
const jsAbs = path.join(DOCS, 'site-assets', 'app.js');
if (existsFile(jsAbs)) {
  const check = spawnSync(process.execPath, ['--check', jsAbs], { encoding: 'utf8' });
  stats.appJsChecked = check.status === 0;
  if (check.status !== 0) {
    const detail = String(check.stderr || check.error || '').split('\n').map((l) => l.trim()).filter(Boolean).slice(0, 4).join(' | ');
    err('docs/site-assets/app.js', null, `node --check falhou${detail ? ': ' + detail : ''}`);
  }

  // 4b) fetch('...') literal para recurso local
  const js = fs.readFileSync(jsAbs, 'utf8');
  const jsLine = makeLineFinder(js);
  const fetchRe = /\bfetch\(\s*(['"`])([^'"`$]+)\1/g;
  let fm;
  while ((fm = fetchRe.exec(js)) !== null) {
    const raw = fm[2].trim();
    if (!raw || /^(?:https?:|\/\/|data:|blob:)/i.test(raw)) continue;
    const clean = raw.split(/[?#]/)[0];
    if (!clean) continue;
    if (clean.startsWith('/')) {
      err('docs/site-assets/app.js', jsLine(fm.index), `fetch() local comeca com "/": ${raw}`);
    }
    const target = clean.startsWith('/')
      ? resolveLocalTarget(jsAbs, decodeURIComponentSafe(clean))
      : path.resolve(DOCS, decodeURIComponentSafe(clean));
    if (!existsFile(target)) {
      warn('docs/site-assets/app.js', jsLine(fm.index), `fetch('${raw}') em app.js aponta para arquivo inexistente em docs/`);
    }
  }
}

// ---------- saida ----------
const sortIssues = (list) => list.slice().sort((a, b) => {
  const fa = a.file || '', fb = b.file || '';
  if (fa !== fb) return fa < fb ? -1 : 1;
  const la = a.line ?? 0, lb = b.line ?? 0;
  if (la !== lb) return la - lb;
  return a.message < b.message ? -1 : a.message > b.message ? 1 : 0;
});
const fmt = (it) => {
  const loc = it.line != null ? `${it.file}:${it.line}` : it.file;
  const suffix = it.count > 1 ? ` (${it.count}x)` : '';
  return `  ${loc}  ${it.message}${suffix}`;
};

console.log('');
console.log('OneA57 - validacao do site estatico (docs/ -> GitHub Pages)');
console.log(`Raiz: ${ROOT}`);
console.log(`URL esperada: ${SITE_BASE}`);
console.log('');
console.log('[1] Arquivos essenciais');
console.log(`  ${stats.essentialOk}/${stats.essentialTotal} presentes em docs/`);
console.log('');
console.log('[2] Paginas HTML');
console.log(`  ${stats.htmlFiles} pagina(s): ${htmlFiles.map((f) => relDocs(f)).join(', ') || 'nenhuma'}`);
console.log(`  Referencias encontradas: ${stats.refsTotal} (locais verificadas: ${stats.localRefs}, ancoras #: ${stats.fragmentRefs}, externas ignoradas: ${stats.externalIgnored}, esquemas ignorados: ${stats.ignoredSchemes})`);
console.log(`  IDs/ancoras unicos por pagina (soma): ${stats.anchors}`);
console.log(`  Blocos JSON-LD: ${stats.jsonLdBlocks}`);
console.log(`  URLs locais no CSS: ${stats.cssUrls}`);
console.log(`  app.js (node --check): ${stats.appJsChecked ? 'OK' : (existsFile(jsAbs) ? 'FALHOU' : 'ausente')}`);
console.log('');

const sortedErrors = sortIssues(errors);
const sortedWarnings = sortIssues(warnings);

if (sortedErrors.length) {
  console.log(`[3] ERROS (${sortedErrors.length})`);
  for (const it of sortedErrors) console.log(fmt(it));
} else {
  console.log('[3] ERROS (0)');
}
console.log('');

if (sortedWarnings.length) {
  console.log(`[4] AVISOS (${sortedWarnings.length})`);
  for (const it of sortedWarnings) console.log(fmt(it));
} else {
  console.log('[4] AVISOS (0)');
}
console.log('');
console.log('------------------------------');
console.log(`Resumo: ${sortedErrors.length} erro(s), ${sortedWarnings.length} aviso(s)`);
console.log(sortedErrors.length ? 'Resultado: FALHOU - corrija os erros acima.' : 'Resultado: OK - nenhum erro encontrado.');
process.exit(sortedErrors.length ? 1 : 0);
