#!/usr/bin/env node
/*
 * controllo-reperti.js — Calcolatorium
 * Un progetto di Officina degli Enigmi
 * Copyright (C) 2026 Alessandro Valli
 * SPDX-License-Identifier: GPL-3.0-or-later
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program.  If not, see <https://www.gnu.org/licenses/>.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const { createRequire } = require('module');

if (Number(process.versions.node.split('.')[0]) < 18) {
  console.error('Serve Node.js 18 o successivo (versione in uso: ' + process.version + ').');
  process.exit(2);
}

const HELP = `
Uso:
  node controllo-reperti.js [opzioni]

Legge reperti.json, apre l'indirizzo di ogni reperto online e controlla:
  - che la pagina risponda (HTTP 200);
  - che le risorse della stessa app (script, stili, immagini, audio...) esistano;
  - se la pagina carica o contiene riferimenti a servizi esterni
    (CDN, font, statistiche, ecc.).

Opzioni:
  --json <file>     file dei reperti (predefinito: reperti.json nella cartella corrente
                    o in quella dello script)
  --site <url>      controlla anche la pagina del museo e i suoi file
                    (es. https://tagtthespellcaster.github.io/Calcolatorium/)
  --browser         in più, apre ogni app in un browser vero (serve Playwright) e registra
                    tutte le richieste di rete effettive
  --out <cartella>  dove scrivere i report (predefinito: cartella corrente)
  --timeout <sec>   tempo massimo per richiesta (predefinito: 20)
  --help            questo testo

Esito per ogni reperto:
  OK        raggiungibile, nessun riferimento esterno trovato
  VERIFICA  raggiungibile, ma ci sono indirizzi esterni nel codice da controllare a mano
  ESTERNE   carica (o probabilmente carica) risorse da servizi esterni
  ERRORE    non raggiungibile, oppure con risorse proprie mancanti

Codice di uscita: 0 se nessun ERRORE e nessun ESTERNE, 1 altrimenti.
`;

/* ------------------------------------------------------------------ argomenti */

function fail(msg) { console.error(msg + '\nUsa --help per le opzioni.'); process.exit(2); }

function parseArgs(argv) {
  const o = { json: null, site: null, browser: false, out: '.', timeout: 20000, help: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const next = () => { if (i + 1 >= argv.length) fail('Manca il valore per ' + a); return argv[++i]; };
    if (a === '--json') o.json = next();
    else if (a === '--site') o.site = next();
    else if (a === '--browser') o.browser = true;
    else if (a === '--out') o.out = next();
    else if (a === '--timeout') {
      const s = Number(next());
      if (!(s > 0)) fail('--timeout richiede un numero di secondi maggiore di 0');
      o.timeout = s * 1000;
    }
    else if (a === '--help' || a === '-h') o.help = true;
    else fail('Opzione sconosciuta: ' + a);
  }
  return o;
}

/* ------------------------------------------------------------------ rete */

const UA = 'Mozilla/5.0 (compatible; CalcolatoriumControllo/1.0)';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function errText(e) {
  if (!e) return 'errore sconosciuto';
  if (e.name === 'TimeoutError' || e.name === 'AbortError') return 'tempo scaduto';
  const c = e.cause && (e.cause.code || e.cause.message);
  return c ? String(c) : (e.message || String(e));
}

async function request(url, method, timeout) {
  const t0 = Date.now();
  try {
    const res = await fetch(url, {
      method,
      redirect: 'follow',
      headers: { 'user-agent': UA, accept: '*/*' },
      signal: AbortSignal.timeout(timeout),
    });
    const contentType = res.headers.get('content-type') || '';
    let body = null;
    let bytes = Number(res.headers.get('content-length')) || null;
    if (method === 'GET') {
      const buf = Buffer.from(await res.arrayBuffer());
      bytes = buf.length;
      if (/text|json|javascript|ecmascript|xml|svg/i.test(contentType) || contentType === '') body = buf.toString('utf8');
    }
    return { ok: res.ok, status: res.status, finalUrl: res.url, redirected: res.redirected, contentType, bytes, body, ms: Date.now() - t0 };
  } catch (e) {
    return { ok: false, status: 0, error: errText(e), ms: Date.now() - t0 };
  }
}

/* Un nuovo tentativo in caso di errore di rete o 5xx: i server gratuiti ogni tanto inciampano. */
async function fetchRetry(url, method, timeout) {
  let r = await request(url, method, timeout);
  if (r.status === 0 || r.status >= 500) { await sleep(1200); r = await request(url, method, timeout); }
  return r;
}

async function headOrGet(url, timeout) {
  let r = await fetchRetry(url, 'HEAD', timeout);
  if (r.status === 0 || r.status === 405 || r.status === 501 || r.status === 403) r = await fetchRetry(url, 'GET', timeout);
  return r;
}

async function mapLimit(items, limit, fn) {
  const out = new Array(items.length);
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    for (;;) {
      const k = i++;
      if (k >= items.length) return;
      out[k] = await fn(items[k], k);
    }
  }));
  return out;
}

/* ------------------------------------------------------------------ analisi del codice */

const IGNORED_HOSTS = new Set(['www.w3.org']);   // namespace XML/SVG: non sono richieste di rete

const KNOWN = [
  [/(^|\.)google-analytics\.com$|(^|\.)googletagmanager\.com$/, 'statistiche'],
  [/(^|\.)fonts\.googleapis\.com$|(^|\.)fonts\.gstatic\.com$/, 'Google Fonts'],
  [/(^|\.)cdn\.jsdelivr\.net$|(^|\.)unpkg\.com$|(^|\.)cdnjs\.cloudflare\.com$|(^|\.)cdn\.tailwindcss\.com$|(^|\.)code\.jquery\.com$|(^|\.)ajax\.googleapis\.com$|bootstrapcdn\.com$|(^|\.)stackpath\.com$/, 'CDN'],
  [/(^|\.)youtube\.com$|(^|\.)youtu\.be$|(^|\.)vimeo\.com$/, 'video'],
  [/(^|\.)facebook\.(com|net)$|(^|\.)twitter\.com$|(^|\.)x\.com$|(^|\.)instagram\.com$|(^|\.)linkedin\.com$|disqus/, 'social'],
  [/doubleclick|googlesyndication|adsbygoogle/, 'pubblicità'],
  [/hotjar|clarity\.ms|matomo|plausible\.io|umami|sentry\.io|cloudflareinsights/, 'statistiche/errori'],
];
function knownTag(host) { for (const [re, t] of KNOWN) if (re.test(host)) return t; return ''; }

function resolveUrl(raw, base) {
  raw = (raw || '').trim();
  if (!raw || raw.startsWith('#')) return null;
  if (/^(data|blob|javascript|mailto|tel|about|sms|whatsapp):/i.test(raw)) return null;
  try {
    const u = new URL(raw, base);
    if (!/^https?:$/.test(u.protocol)) return null;
    u.hash = '';
    return u;
  } catch (e) { return null; }
}

/* Decodifica le entità HTML più comuni (&amp;, &quot;, &#39;, &#x27;...), usata per gli attributi e il titolo,
   che nel sorgente sono scritti in HTML. Non si applica al codice JavaScript. */
const NAMED_ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
function decodeEntities(s) {
  return String(s).replace(/&(?:#(\d+)|#x([0-9a-f]+)|([a-z]+));/gi, (m, dec, hex, name) => {
    try {
      if (dec) return String.fromCodePoint(Number(dec));
      if (hex) return String.fromCodePoint(parseInt(hex, 16));
    } catch (e) { return m; }
    const v = NAMED_ENTITIES[(name || '').toLowerCase()];
    return v !== undefined ? v : m;
  });
}

function parseAttrs(s) {
  const out = {};
  const re = /([^\s"'<>\/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let m;
  while ((m = re.exec(s))) out[m[1].toLowerCase()] = decodeEntities(m[2] !== undefined ? m[2] : (m[3] !== undefined ? m[3] : (m[4] !== undefined ? m[4] : '')));
  return out;
}

function stripJsComments(code) {
  return code
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/(^|[\s;{}(),])\/\/[^\n\r]*/g, '$1');
}

function stripCssComments(code) { return code.replace(/\/\*[\s\S]*?\*\//g, ' '); }

const STORAGE_FLAGS = [
  [/document\s*\.\s*cookie/, 'cookie'],
  [/\blocalStorage\b/, 'localStorage'],
  [/\bsessionStorage\b/, 'sessionStorage'],
  [/\bindexedDB\b/, 'IndexedDB'],
  [/serviceWorker/, 'service worker'],
  [/getUserMedia/, 'microfono/fotocamera'],
  [/\bgeolocation\b/, 'geolocalizzazione'],
  [/Notification\s*\.\s*requestPermission/, 'notifiche'],
];

function scanCss(code, base) {
  const out = [];
  const c = stripCssComments(code);
  let m;
  const reUrl = /url\(\s*(["']?)(.*?)\1\s*\)/gi;
  while ((m = reUrl.exec(c))) { const u = resolveUrl(m[2], base); if (u) out.push({ url: u, kind: 'css-url' }); }
  const reImp = /@import\s+(?:url\(\s*)?["']([^"']+)["']/gi;
  while ((m = reImp.exec(c))) { const u = resolveUrl(m[1], base); if (u) out.push({ url: u, kind: 'css-import' }); }
  return out;
}

function scanJs(code, base) {
  const c = stripJsComments(code);
  const flags = [];
  for (const [re, name] of STORAGE_FLAGS) if (re.test(c)) flags.push(name);

  const urls = [];
  const reAbs = /https?:\/\/[^\s"'`<>()\\,;{}|^\[\]]+/g;
  let m;
  while ((m = reAbs.exec(c))) {
    const raw = m[0].replace(/[.:]+$/, '');
    const u = resolveUrl(raw, base);
    if (!u) continue;
    const before = c.slice(Math.max(0, m.index - 80), m.index);
    // "probabile richiesta": l'indirizzo compare dopo fetch, XMLHttpRequest, .src = ecc.
    // Un indirizzo dentro un <a href="..."> costruito nel codice è invece un semplice link.
    const likely = !/<a\b[^<>]*$/i.test(before) &&
      /\b(fetch|XMLHttpRequest|open|WebSocket|EventSource|import|sendBeacon|Worker|importScripts|src|Audio|Image|load\w*)\b[^\n;]*$/i.test(before);
    urls.push({ url: u, likely, context: c.slice(Math.max(0, m.index - 30), m.index + Math.min(raw.length + 10, 90)).replace(/\s+/g, ' ').trim() });
  }
  const reProto = /(["'`])(\/\/[a-z0-9.-]+\.[a-z]{2,}(?:[\/:?#][^"'`\s]*)?)\1/gi;
  while ((m = reProto.exec(c))) {
    const u = resolveUrl(m[2], base);
    if (u) urls.push({ url: u, likely: true, context: c.slice(Math.max(0, m.index - 30), m.index + 80).replace(/\s+/g, ' ').trim() });
  }

  const calls = [];
  const reCall = /\b(?:new\s+Audio|fetch|importScripts|new\s+Worker|new\s+EventSource)\s*\(\s*(["'`])([^"'`$]+?)\1/g;
  while ((m = reCall.exec(c))) { const u = resolveUrl(m[2], base); if (u) calls.push({ url: u, kind: 'js-call' }); }

  return { urls, calls, flags };
}

function analyzeHtml(html, pageUrl) {
  const noComments = html.replace(/<!--[\s\S]*?-->/g, '');
  const res = { title: '', lang: '', viewport: false, loads: [], links: [], forms: [], scripts: [], styles: [], base: pageUrl, refresh: null };

  // corpo di <script> e <style>: estratto e tolto dal resto, per non scambiare per tag il codice
  const scriptRe = /<script\b((?:[^>"']|"[^"]*"|'[^']*')*)>([\s\S]*?)<\/script\s*>/gi;
  const styleRe = /<style\b((?:[^>"']|"[^"]*"|'[^']*')*)>([\s\S]*?)<\/style\s*>/gi;
  let m;
  const scriptAttrs = [];
  while ((m = scriptRe.exec(noComments))) { scriptAttrs.push(parseAttrs(m[1])); res.scripts.push(m[2]); }
  while ((m = styleRe.exec(noComments))) res.styles.push(m[2]);
  let rest = noComments.replace(scriptRe, '<script' + '>' + '</script>').replace(styleRe, '');
  // gli attributi src degli <script> sono stati persi nella sostituzione: li rimetto
  scriptAttrs.forEach((a) => { if (a.src) res.loads.push({ raw: a.src, kind: 'script', tag: 'script' }); });

  const tl = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(rest);
  if (tl) res.title = decodeEntities(tl[1].replace(/\s+/g, ' ').trim());
  const lg = /<html\b([^>]*)>/i.exec(rest);
  if (lg) res.lang = parseAttrs(lg[1]).lang || '';

  const baseTag = /<base\b((?:[^>"']|"[^"]*"|'[^']*')*)>/i.exec(rest);
  if (baseTag) { const b = parseAttrs(baseTag[1]).href; const bu = resolveUrl(b, pageUrl); if (bu) res.base = bu.href; }

  const tagRe = /<([a-zA-Z][a-zA-Z0-9-]*)\b((?:[^>"']|"[^"]*"|'[^']*')*)>/g;
  const SRC_TAGS = new Set(['img', 'source', 'video', 'audio', 'track', 'iframe', 'frame', 'embed', 'image', 'use', 'input']);
  const NAV_RELS = new Set(['canonical', 'alternate', 'author', 'license', 'help', 'next', 'prev', 'me', 'bookmark', 'search']);
  while ((m = tagRe.exec(rest))) {
    const tag = m[1].toLowerCase();
    const a = parseAttrs(m[2]);
    if (a.style) res.styles.push('x{' + a.style + '}');

    if (tag === 'link') {
      const rels = (a.rel || '').toLowerCase().split(/\s+/).filter(Boolean);
      if (a.href && rels.length && !rels.every((r) => NAV_RELS.has(r))) {
        const pre = rels.filter((r) => r === 'preconnect' || r === 'dns-prefetch').length > 0;
        res.loads.push({ raw: a.href, kind: rels.includes('stylesheet') ? 'stylesheet' : (pre ? 'preconnect' : 'link-' + (rels[0] || 'risorsa')), tag: 'link' });
      }
      if (a.imagesrcset) parseSrcset(a.imagesrcset).forEach((r) => res.loads.push({ raw: r, kind: 'immagine', tag: 'link' }));
    } else if (tag === 'a' || tag === 'area') {
      if (a.href) res.links.push(a.href);
    } else if (tag === 'form') {
      if (a.action) res.forms.push(a.action);
    } else if (tag === 'object') {
      if (a.data) res.loads.push({ raw: a.data, kind: 'object', tag });
    } else if (tag === 'meta') {
      if ((a['http-equiv'] || '').toLowerCase() === 'refresh') {
        const mm = /url\s*=\s*['"]?([^'";]+)/i.exec(a.content || '');
        if (mm) res.loads.push({ raw: mm[1], kind: 'meta-refresh', tag });
      }
      if ((a.name || '').toLowerCase() === 'viewport') res.viewport = true;
    } else if (SRC_TAGS.has(tag)) {
      if (tag === 'input' && (a.type || '').toLowerCase() !== 'image') { /* solo input type=image */ }
      else {
        const k = tag === 'img' || tag === 'image' || tag === 'input' ? 'immagine' : tag === 'use' ? 'svg-use' : tag;
        if (a.src) res.loads.push({ raw: a.src, kind: k, tag });
        if (a.href && (tag === 'image' || tag === 'use')) res.loads.push({ raw: a.href, kind: k, tag });
        if (a['xlink:href']) res.loads.push({ raw: a['xlink:href'], kind: k, tag });
        if (a.srcset) parseSrcset(a.srcset).forEach((r) => res.loads.push({ raw: r, kind: 'immagine', tag }));
        if (a.poster) res.loads.push({ raw: a.poster, kind: 'immagine', tag });
      }
    }
  }
  return res;
}

function parseSrcset(s) {
  return s.split(',').map((p) => p.trim().split(/\s+/)[0]).filter(Boolean);
}

/* ------------------------------------------------------------------ verifica di una pagina */

async function auditPage(target, opts) {
  const out = {
    id: target.id, nome: target.nome, url: target.url,
    status: null, finalUrl: null, ms: null, bytes: null, title: '',
    external: [], jsUrls: [], broken: [], resources: 0, links: [], forms: [],
    flags: [], notes: [], dynamic: null, verdict: 'OK', error: null,
  };

  const main = await fetchRetry(target.url, 'GET', opts.timeout);
  out.status = main.status; out.ms = main.ms; out.bytes = main.bytes; out.finalUrl = main.finalUrl || null;
  if (!main.ok) {
    out.verdict = 'ERRORE';
    out.error = main.error ? ('nessuna risposta (' + main.error + ')') : ('HTTP ' + main.status);
    return out;
  }
  if (main.redirected && stripSlash(main.finalUrl) !== stripSlash(target.url)) out.notes.push('reindirizzato a ' + main.finalUrl);
  if (main.contentType && !/html/i.test(main.contentType)) out.notes.push('tipo di contenuto inatteso: ' + main.contentType);
  if (main.body === null) { out.verdict = 'ERRORE'; out.error = 'contenuto non leggibile come testo'; return out; }

  const pageUrl = new URL(main.finalUrl);
  const origin = pageUrl.origin;
  const html = analyzeHtml(main.body, pageUrl.href);
  out.title = html.title;
  if (!html.title) out.notes.push('manca il <title>');
  if (!html.lang) out.notes.push('manca l\'attributo lang su <html>');
  if (!html.viewport) out.notes.push('manca il meta viewport (la pagina potrebbe non adattarsi ai telefoni)');

  const seen = new Set();
  const extSeen = new Set();
  const jsSeen = new Set();
  const flagSet = new Set();
  const queue = [];
  const MAX_DEPTH = 3;

  function addLoad(u, kind, from, depth) {
    if (u.origin !== origin) {
      const key = kind + ' ' + u.href;
      if (!extSeen.has(key)) { extSeen.add(key); out.external.push({ url: u.href, host: u.host, kind, from, tag: knownTag(u.hostname) }); }
      return;
    }
    if (seen.has(u.href)) return;
    seen.add(u.href);
    queue.push({ url: u.href, kind, from, depth });
  }

  function ingestJs(code, base, from, depth) {
    const r = scanJs(code, base);
    r.flags.forEach((f) => flagSet.add(f));
    r.urls.forEach((x) => {
      if (IGNORED_HOSTS.has(x.url.hostname)) return;
      if (x.url.origin === origin) return;
      if (jsSeen.has(x.url.href)) return;
      jsSeen.add(x.url.href);
      const tag = knownTag(x.url.hostname);
      // CDN, font e statistiche sono quasi sempre caricati davvero, non semplici link
      const strong = ['statistiche', 'statistiche/errori', 'Google Fonts', 'CDN', 'pubblicità'].includes(tag);
      out.jsUrls.push({ url: x.url.href, host: x.url.host, likely: x.likely || strong, tag, context: x.context, from });
    });
    // le chiamate con indirizzo relativo (new Audio('suono.mp3'), fetch('dati.json')) puntano alla stessa app: si controllano
    r.calls.forEach((c) => { if (c.url.origin === origin) addLoad(c.url, c.kind, from, depth + 1); });
  }

  function ingestCss(code, base, from, depth) {
    scanCss(code, base).forEach((x) => { if (!IGNORED_HOSTS.has(x.url.hostname)) addLoad(x.url, x.kind, from, depth + 1); });
  }

  // 1) elementi della pagina
  html.loads.forEach((l) => { const u = resolveUrl(l.raw, html.base); if (u) addLoad(u, l.kind, 'pagina', 1); });
  html.scripts.forEach((code) => ingestJs(code, html.base, 'pagina', 1));
  html.styles.forEach((code) => ingestCss(code, html.base, 'pagina', 1));
  const extLinks = new Set();
  html.links.forEach((raw) => { const u = resolveUrl(raw, html.base); if (u && u.origin !== origin) extLinks.add(u.href); });
  out.links = [...extLinks];
  html.forms.forEach((raw) => { const u = resolveUrl(raw, html.base); if (u && u.origin !== origin) out.forms.push(u.href); });

  // 2) risorse della stessa app
  while (queue.length) {
    const batch = queue.splice(0, 4);
    await Promise.all(batch.map(async (item) => {
      const isJs = item.kind === 'script' || /\.(m?js)(\?|$)/i.test(item.url);
      const isCss = item.kind === 'stylesheet' || item.kind === 'css-import' || /\.css(\?|$)/i.test(item.url);
      const readable = (isJs || isCss) && item.depth <= MAX_DEPTH;
      const r = readable ? await fetchRetry(item.url, 'GET', opts.timeout) : await headOrGet(item.url, opts.timeout);
      out.resources++;
      if (!r.ok) {
        out.broken.push({ url: item.url, kind: item.kind, from: item.from, status: r.status, error: r.error || '' });
        return;
      }
      if (readable && r.body !== null) {
        if (isCss) ingestCss(r.body, item.url, item.url, item.depth);
        else ingestJs(r.body, item.url, item.url, item.depth);
      }
    }));
  }

  out.flags = [...flagSet];

  // verdetto statico
  if (out.broken.length) out.verdict = 'ERRORE';
  else if (out.external.length || out.jsUrls.some((x) => x.likely) || out.forms.length) out.verdict = 'ESTERNE';
  else if (out.jsUrls.length) out.verdict = 'VERIFICA';
  return out;
}

function stripSlash(u) { return String(u).replace(/\/+$/, ''); }

/* ------------------------------------------------------------------ modalità browser (facoltativa) */

function loadPlaywright() {
  const tries = [() => require('playwright'), () => createRequire(path.join(process.cwd(), 'x.js'))('playwright'), () => createRequire(path.join(__dirname, 'x.js'))('playwright')];
  for (const t of tries) { try { return t(); } catch (e) { /* prossimo */ } }
  return null;
}

async function dynamicAudit(pw, results, opts) {
  let browser;
  try {
    browser = await pw.chromium.launch();
  } catch (e) {
    console.error('\nImpossibile avviare il browser per --browser: ' + errText(e));
    console.error('Provare:  npx playwright install chromium');
    return false;
  }
  for (const r of results) {
    if (r.status !== 200 || !r.finalUrl) continue;
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    const origin = new URL(r.finalUrl).origin;
    const external = new Map();
    const failed = [];
    const errors = [];
    page.on('request', (req) => {
      let u; try { u = new URL(req.url()); } catch (e) { return; }
      if (!/^https?:$/.test(u.protocol)) return;
      if (u.origin !== origin) external.set(u.href, { url: u.href, host: u.host, type: req.resourceType(), tag: knownTag(u.hostname) });
    });
    page.on('requestfailed', (req) => { failed.push(req.url() + ' — ' + ((req.failure() || {}).errorText || '')); });
    page.on('pageerror', (e) => errors.push(String(e.message || e).split('\n')[0]));
    try {
      await page.goto(r.finalUrl, { waitUntil: 'load', timeout: opts.timeout });
      await page.waitForTimeout(2500);
      r.dynamic = { external: [...external.values()], failed, errors, error: null };
    } catch (e) {
      r.dynamic = { external: [...external.values()], failed, errors, error: errText(e) };
    }
    await ctx.close();
    if (r.dynamic.external.length && r.verdict !== 'ERRORE') r.verdict = 'ESTERNE';
    if (r.dynamic.errors.length) r.notes.push('errori JavaScript al caricamento: ' + r.dynamic.errors.slice(0, 2).join(' | '));
  }
  await browser.close();
  return true;
}

/* ------------------------------------------------------------------ file del museo (--site) */

async function auditSiteFiles(siteUrl, reperti, opts) {
  const base = siteUrl.endsWith('/') ? siteUrl : siteUrl + '/';
  const files = ['reperti.json', 'fonts/cinzel-latin-500.woff2', 'img/og-image.png'];
  reperti.forEach((r) => { if (r.slug && r.stato === 'online') files.push('img/' + r.slug + '.webp'); });
  const res = await mapLimit(files, 4, async (f) => {
    const r = await headOrGet(base + f, opts.timeout);
    return { file: f, url: base + f, ok: r.ok, status: r.status, error: r.error || '', bytes: r.bytes, contentType: r.contentType || '' };
  });
  return res;
}

/* ------------------------------------------------------------------ report */

const TAGS = { OK: 'OK', VERIFICA: 'VERIFICA', ESTERNE: 'ESTERNE', ERRORE: 'ERRORE' };

function noteList(r) {
  return [
    r.broken.length ? r.broken.length + ' risorse mancanti' : '',
    r.external.length ? r.external.length + ' risorse esterne' : '',
    r.forms.length ? r.forms.length + ' moduli verso l\'esterno' : '',
    r.jsUrls.length ? r.jsUrls.length + ' URL negli script' : '',
    r.dynamic && r.dynamic.external.length ? r.dynamic.external.length + ' richieste esterne (browser)' : '',
  ].filter(Boolean);
}

function printTable(results) {
  const w = Math.max(...results.map((r) => r.nome.length), 8);
  console.log('\n' + 'Reperto'.padEnd(w) + '  HTTP  ms     Esito     Note');
  console.log('-'.repeat(w + 50));
  results.forEach((r) => {
    const note = r.error ? r.error
      : noteList(r).join(', ');
    console.log(r.nome.padEnd(w) + '  ' + String(r.status || '-').padEnd(4) + '  ' + String(r.ms || '-').padEnd(6) + ' ' + TAGS[r.verdict].padEnd(9) + ' ' + note);
  });
}

function buildMarkdown(allResults, siteFiles, meta) {
  const L = [];
  const now = new Date().toISOString().replace('T', ' ').slice(0, 16);
  // la pagina del museo (se controllata con --site) è in fondo alla sintesi, ma non conta come reperto
  const results = allResults.filter((r) => r.id !== '_sito');
  const site = allResults.find((r) => r.id === '_sito');
  L.push('# Controllo dei reperti — Calcolatorium', '', 'Eseguito il ' + now + ' (UTC). Modalità: analisi statica' + (meta.browser ? ' + browser' : '') + '.', '');
  const count = (v) => results.filter((r) => r.verdict === v).length;
  L.push('| Esito | Reperti |', '|---|---|');
  ['OK', 'VERIFICA', 'ESTERNE', 'ERRORE'].forEach((v) => L.push('| ' + v + ' | ' + count(v) + ' |'));
  L.push('');

  L.push('## Sintesi per reperto', '', '| Reperto | Esito | HTTP | Note |', '|---|---|---|---|');
  results.forEach((r) => {
    const note = r.error || noteList(r).join('; ');
    L.push('| ' + r.nome + ' | ' + r.verdict + ' | ' + (r.status || '-') + ' | ' + (note || '') + ' |');
  });
  L.push('');

  if (site) L.push('Pagina del museo: ' + site.verdict + (site.error ? ' (' + site.error + ')' : '') + ' — ' + site.url, '');

  allResults.filter((r) => r.verdict !== 'OK' || r.notes.length || r.flags.length || r.links.length).forEach((r) => {
    L.push('## ' + r.nome + ' — ' + r.verdict, '', r.url, '');
    if (r.error) L.push('- **Errore:** ' + r.error);
    r.broken.forEach((b) => L.push('- **Risorsa mancante** (' + b.kind + (b.from && b.from !== 'pagina' ? ', citata da ' + b.from : '') + '): ' + b.url + ' → ' + (b.status ? 'HTTP ' + b.status : b.error)));
    r.external.forEach((e) => L.push('- **Risorsa esterna** (' + e.kind + (e.tag ? ', ' + e.tag : '') + '): ' + e.url));
    r.forms.forEach((f) => L.push('- **Modulo che invia dati all\'esterno:** ' + f));
    r.jsUrls.forEach((j) => L.push('- **URL negli script** (' + (j.likely ? 'probabile richiesta' : 'da verificare a mano') + (j.tag ? ', ' + j.tag : '') + '): ' + j.url + ' — `' + j.context.replace(/`/g, "'") + '`'));
    if (r.dynamic) {
      r.dynamic.external.forEach((e) => L.push('- **Richiesta esterna effettiva (browser)** (' + e.type + (e.tag ? ', ' + e.tag : '') + '): ' + e.url));
      r.dynamic.failed.forEach((f) => L.push('- Richiesta fallita (browser): ' + f));
      if (r.dynamic.error) L.push('- Browser: ' + r.dynamic.error);
    }
    if (r.flags.length) L.push('- Usa: ' + r.flags.join(', ') + ' (informazione utile per la dichiarazione "nessun cookie")');
    r.notes.forEach((n) => L.push('- Nota: ' + n));
    if (r.links.length) L.push('- Collegamenti verso altri siti (navigazione, non richieste automatiche): ' + r.links.join(', '));
    L.push('');
  });

  if (siteFiles) {
    L.push('## File del museo', '', '| File | HTTP | Note |', '|---|---|---|');
    siteFiles.forEach((f) => L.push('| ' + f.file + ' | ' + (f.status || '-') + ' | ' + (f.ok ? '' : (f.error || 'non trovato')) + ' |'));
    L.push('');
  }

  L.push('## Cosa si può affermare', '');
  const clean = results.filter((r) => r.verdict === 'OK' || r.verdict === 'VERIFICA');
  const bad = results.filter((r) => r.verdict === 'ESTERNE');
  const err = results.filter((r) => r.verdict === 'ERRORE');
  if (!bad.length && !err.length && count('VERIFICA') === 0) {
    L.push('In nessuno dei ' + results.length + ' reperti controllati sono stati trovati riferimenti a servizi esterni' + (meta.browser ? ', né richieste di rete effettive verso altri domini' : '') + '.');
  } else {
    L.push('- Senza riferimenti esterni: ' + (clean.filter((r) => r.verdict === 'OK').map((r) => r.nome).join(', ') || 'nessuno') + '.');
    if (count('VERIFICA')) L.push('- Da controllare a mano: ' + results.filter((r) => r.verdict === 'VERIFICA').map((r) => r.nome).join(', ') + '.');
    if (bad.length) L.push('- Con risorse o richieste esterne: ' + bad.map((r) => r.nome).join(', ') + '.');
    if (err.length) L.push('- Con errori (da correggere prima): ' + err.map((r) => r.nome).join(', ') + '.');
  }
  L.push('', 'Limiti: ' + (meta.browser
    ? 'l\'analisi statica e quella con browser vedono ciò che la pagina fa al caricamento, per circa 2,5 secondi; non cliccano nulla, quindi non rilevano richieste che partono solo dopo certe azioni (per esempio un pulsante).'
    : 'l\'analisi è statica: legge il codice ma non lo esegue, quindi non vede indirizzi costruiti al volo né richieste fatte durante l\'uso. Per una verifica più forte usare l\'opzione --browser.'),
    'Gli indirizzi esterni elencati come "collegamenti" (link <a>) non sono richieste automatiche: partono solo se l\'utente li apre.');
  return L.join('\n') + '\n';
}

/* ------------------------------------------------------------------ principale */

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) { console.log(HELP); return 0; }

  const candidates = opts.json ? [opts.json] : [path.join(process.cwd(), 'reperti.json'), path.join(__dirname, 'reperti.json')];
  const jsonPath = candidates.find((p) => fs.existsSync(p));
  if (!jsonPath) fail('File dei reperti non trovato (cercato: ' + candidates.join(', ') + ').');
  let data;
  try { data = JSON.parse(fs.readFileSync(jsonPath, 'utf8')); } catch (e) { fail('reperti.json non è un JSON valido: ' + e.message); }
  if (!data || !Array.isArray(data.reperti)) fail('reperti.json non contiene la lista "reperti".');

  const targets = data.reperti.filter((r) => r.stato === 'online' && r.url).map((r) => ({ id: r.id, nome: r.nome, url: r.url }));
  const pending = data.reperti.filter((r) => !(r.stato === 'online' && r.url)).map((r) => r.nome);
  if (opts.site) targets.unshift({ id: '_sito', nome: 'Museo (pagina)', url: opts.site });

  console.log('Controllo di ' + targets.length + ' pagine' + (pending.length ? ' (non controllati, in arrivo: ' + pending.join(', ') + ')' : '') + '...');

  const results = await mapLimit(targets, 3, async (t) => {
    const r = await auditPage(t, opts);
    process.stdout.write('  ' + t.nome + ': ' + r.verdict + '\n');
    return r;
  });

  let browserUsed = false;
  if (opts.browser) {
    const pw = loadPlaywright();
    if (!pw) {
      console.error('\n--browser richiede Playwright, che non è installato. Per installarlo:\n  npm install playwright\n  npx playwright install chromium\nContinuo con la sola analisi statica.');
    } else {
      console.log('\nAnalisi con browser (circa 3 secondi per pagina)...');
      browserUsed = await dynamicAudit(pw, results, opts);
    }
  }

  let siteFiles = null;
  if (opts.site) siteFiles = await auditSiteFiles(opts.site, data.reperti, opts);

  printTable(results);
  if (siteFiles) {
    console.log('\nFile del museo:');
    siteFiles.forEach((f) => console.log('  ' + (f.ok ? 'OK    ' : 'ERRORE') + ' ' + f.file + (f.ok ? '' : '  (' + (f.status ? 'HTTP ' + f.status : f.error) + ')')));
  }

  fs.mkdirSync(opts.out, { recursive: true });
  const md = path.join(opts.out, 'report-controllo.md');
  const js = path.join(opts.out, 'report-controllo.json');
  fs.writeFileSync(md, buildMarkdown(results, siteFiles, { browser: browserUsed }), 'utf8');
  fs.writeFileSync(js, JSON.stringify({ data: new Date().toISOString(), browser: browserUsed, risultati: results, fileMuseo: siteFiles }, null, 2), 'utf8');

  const apps = results.filter((r) => r.id !== '_sito');
  const n = (v) => apps.filter((r) => r.verdict === v).length;
  const siteRes = results.find((r) => r.id === '_sito');
  const siteBad = siteRes && siteRes.verdict !== 'OK' && siteRes.verdict !== 'VERIFICA';
  const siteFilesBad = siteFiles && siteFiles.some((f) => !f.ok);
  console.log('\nRiepilogo (' + apps.length + ' reperti): ' + n('OK') + ' OK, ' + n('VERIFICA') + ' da verificare, ' + n('ESTERNE') + ' con riferimenti esterni, ' + n('ERRORE') + ' con errori.');
  if (siteRes) console.log('Pagina del museo: ' + siteRes.verdict + (siteFilesBad ? ' (e file mancanti, vedi sopra)' : '') + '.');
  console.log(browserUsed ? 'Analisi statica + browser.' : 'Analisi solo statica: non vede indirizzi costruiti al volo (usare --browser per una verifica più forte).');
  console.log('Report scritti in: ' + md + ' e ' + js);
  return (n('ERRORE') || n('ESTERNE') || siteBad || siteFilesBad) ? 1 : 0;
}

main().then((code) => process.exit(code), (e) => { console.error('Errore imprevisto: ' + (e && e.stack || e)); process.exit(3); });
