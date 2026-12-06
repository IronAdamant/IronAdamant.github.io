#!/usr/bin/env node
/**
 * Build script. Iron Adamant site
 *
 * - Concatenates modular CSS → css/bundle.css
 * - Injects critical CSS, header/footer partials
 * - Renders work cards from data/work.json
 * - Marks active nav
 * - Bumps manifest version (not with --css-only)
 * - Content-hash cache busting: ?v= on local CSS/JS, CACHE_VERSION in sw.js
 * - Writes sitemap.xml (lastmod from git) for canonical indexable URLs
 *
 * Usage:
 *   node build.js              # patch bump + full rebuild
 *   node build.js minor|major  # version bump
 *   node build.js 1.2.3        # explicit version
 *   node build.js --css-only   # full rebuild, no manifest version bump
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');

const ROOT = __dirname;
const CRITICAL_CSS_PATH = path.join(ROOT, 'css', 'critical.css');
const MANIFEST_PATH = path.join(ROOT, 'manifest.json');
const SW_PATH = path.join(ROOT, 'sw.js');
const WORK_DATA_PATH = path.join(ROOT, 'data', 'work.json');
const BUNDLE_CSS_PATH = path.join(ROOT, 'css', 'bundle.css');

const CSS_SOURCES = [
  'css/base.css',
  'css/layout.css',
  'css/components.css',
  'css/accessibility.css'
];

const PRIMARY_HTML = ['index.html', 'work.html', 'case-studies.html', 'case-study.html', 'atlas-workshop.html', 'contact.html', 'checklist.html', 'sample-report.html', 'privacy.html', '404.html'];
const ALL_HTML = [...PRIMARY_HTML, 'projects.html', 'apps.html', 'small-business.html'];

const MARKERS = {
  critical: '<!-- CRITICAL_CSS -->',
  header: '<!-- INJECT_HEADER -->',
  footer: '<!-- INJECT_FOOTER -->',
  featured: '<!-- INJECT_FEATURED_WORK -->',
  workList: '<!-- INJECT_WORK_LIST -->',
  products: '<!-- INJECT_PRODUCTS -->'
};

const arg = process.argv[2] || 'patch';
const cssOnly = arg === '--css-only';

function read(rel) {
  return fs.readFileSync(path.join(ROOT, rel), 'utf8');
}

function write(rel, content) {
  fs.writeFileSync(path.join(ROOT, rel), content);
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function iconSvg(id) {
  return `<svg class="icon" aria-hidden="true"><use href="/images/icons.svg#${id}"/></svg>`;
}

function badgeHtml(type) {
  if (type === 'product') {
    return `<span class="badge badge-product">${iconSvg('lock')} Product</span>`;
  }
  if (type === 'app') {
    return `<span class="badge badge-app">${iconSvg('external-link')} Web app</span>`;
  }
  return `<span class="badge badge-oss">${iconSvg('github')} Open source</span>`;
}

function linksHtml(links) {
  return (links || [])
    .map(
      (link) =>
        `<a href="${escapeHtml(link.url)}" class="btn btn-link" target="_blank" rel="noopener noreferrer">${iconSvg(
          link.icon || 'external-link'
        )} ${escapeHtml(link.text)}</a>`
    )
    .join('\n');
}

function tagsHtml(tags) {
  return `<div class="tag-list">${(tags || [])
    .map((t) => `<span class="tag">${escapeHtml(t)}</span>`)
    .join('')}</div>`;
}

function imageBlock(item) {
  if (!item.imageSrc) return '';
  return `<div class="work-card-image">
    <img src="${escapeHtml(item.imageSrc)}" alt="${escapeHtml(item.imageAlt || item.title)}" loading="lazy" decoding="async" width="640" height="400">
  </div>`;
}

function featuredCard(item) {
  return `<article class="work-card" data-category="${escapeHtml(item.category)}" id="${escapeHtml(item.id)}">
  ${imageBlock(item)}
  <div class="work-card-body">
    <div class="work-card-header">
      <h3>${escapeHtml(item.title)}</h3>
      ${badgeHtml(item.type)}
    </div>
    <p>${escapeHtml(item.summary)}</p>
    ${tagsHtml(item.techTags)}
    ${linksBlock(item.links)}
  </div>
</article>`;
}

function linksBlock(links) {
  if (!links || links.length === 0) return '';
  return `<div class="work-links">${linksHtml(links)}</div>`;
}

function workItem(item) {
  const body = `<div class="work-item-body">
    <div class="work-card-header">
      <h2>${escapeHtml(item.title)}</h2>
      ${badgeHtml(item.type)}
    </div>
    <p>${escapeHtml(item.description || item.summary)}</p>
    ${tagsHtml(item.techTags)}
    ${linksBlock(item.links)}
  </div>`;

  return `<article class="work-item" data-category="${escapeHtml(item.category)}" id="${escapeHtml(item.id)}">
  ${imageBlock(item)}
  ${body}
</article>`;
}

function productCard(item) {
  return `<article class="product-card" id="${escapeHtml(item.id)}">
  ${imageBlock(item)}
  <div class="product-card-body">
    <div class="work-card-header">
      <h3>${escapeHtml(item.title)}</h3>
      ${badgeHtml('product')}
    </div>
    <p>${escapeHtml(item.summary)}</p>
    ${tagsHtml(item.techTags)}
    ${linksBlock(item.links)}
  </div>
</article>`;
}

// ── CSS bundle ──────────────────────────────────────────────
const bundleParts = CSS_SOURCES.map((rel) => {
  const css = read(rel);
  return `/* === ${rel} === */\n${css}`;
});
write(
  'css/bundle.css',
  `/* Auto-generated by build.js. Edit source files in css/, not this file. */\n\n${bundleParts.join('\n\n')}\n`
);
console.log('✅ Wrote css/bundle.css');

// ── Critical CSS ────────────────────────────────────────────
const rawCSS = fs.readFileSync(CRITICAL_CSS_PATH, 'utf8');
const PAGE_MARKER_RE = /\/\*\s*page:(\S+)\s*\*\//g;
const sections = rawCSS.split(PAGE_MARKER_RE);
const sharedCSS = sections[0].trim();
const pageCSS = {};
for (let i = 1; i < sections.length; i += 2) {
  pageCSS[sections[i].trim()] = sections[i + 1].trim();
}

function buildStyleBlock(htmlFile) {
  let css = sharedCSS;
  if (pageCSS[htmlFile]) css += '\n\n' + pageCSS[htmlFile];
  const indented = css.replace(/^(.)/gm, '        $1');
  return `<style>\n${indented}\n    </style>`;
}

// ── Partials & data ─────────────────────────────────────────
const headerPartial = read('partials/header.html').trim();
const footerPartial = read('partials/footer.html').trim();
const workData = JSON.parse(fs.readFileSync(WORK_DATA_PATH, 'utf8'));
const byId = Object.fromEntries(workData.items.map((i) => [i.id, i]));
const featured = (workData.featuredIds || [])
  .map((id) => byId[id])
  .filter(Boolean);
const products = workData.items.filter((i) => i.type === 'product');
const workList = workData.items;

function navKeyFor(file) {
  if (file === 'index.html') return 'home';
  if (file === 'work.html') return 'work';
  if (file === 'case-studies.html' || file === 'case-study.html' || file === 'atlas-workshop.html') return 'case-studies';
  if (file === 'checklist.html') return 'checklist';
  if (file === 'contact.html') return 'contact';
  return '';
}

function applyNavActive(headerHtml, file) {
  const key = navKeyFor(file);
  if (!key) return headerHtml;
  return headerHtml.replace(
    new RegExp(`(data-nav="${key}")`, 'g'),
    `$1 class="active" aria-current="page"`
  );
}

function injectBlock(html, marker, block) {
  if (!html.includes(marker)) return html;
  const escaped = marker.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // Replace marker + previously generated region up to the END marker
  const endMarker = marker.replace('INJECT_', 'END_INJECT_');
  if (html.includes(endMarker)) {
    const re = new RegExp(
      escaped + '[\\s\\S]*?' + endMarker.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    );
    return html.replace(re, `${marker}\n${block}\n    ${endMarker}`);
  }
  return html.replace(marker, `${marker}\n${block}`);
}

function injectCritical(html, file) {
  if (!html.includes(MARKERS.critical)) return html;
  const escaped = MARKERS.critical.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const injectRE = new RegExp(escaped + '(\\s*<style>[\\s\\S]*?<\\/style>)?');
  return html.replace(injectRE, MARKERS.critical + '\n    ' + buildStyleBlock(file));
}

function localToday() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// Page's last real change: today if it has uncommitted edits, else its last commit date.
function lastModified(file) {
  try {
    const opts = { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] };
    if (execFileSync('git', ['status', '--porcelain', '--', file], opts).trim()) return localToday();
    return execFileSync('git', ['log', '-1', '--format=%cs', '--', file], opts).trim() || localToday();
  } catch {
    return localToday();
  }
}

function writeSitemap() {
  const urls = [
    { loc: 'https://ironadamant.com/', file: 'index.html', changefreq: 'weekly', priority: '1.0' },
    { loc: 'https://ironadamant.com/work.html', file: 'work.html', changefreq: 'weekly', priority: '0.9' },
    { loc: 'https://ironadamant.com/case-studies.html', file: 'case-studies.html', changefreq: 'monthly', priority: '0.8' },
    { loc: 'https://ironadamant.com/case-study.html', file: 'case-study.html', changefreq: 'monthly', priority: '0.8' },
    { loc: 'https://ironadamant.com/atlas-workshop.html', file: 'atlas-workshop.html', changefreq: 'monthly', priority: '0.7' },
    { loc: 'https://ironadamant.com/contact.html', file: 'contact.html', changefreq: 'monthly', priority: '0.8' },
    { loc: 'https://ironadamant.com/checklist.html', file: 'checklist.html', changefreq: 'monthly', priority: '0.7' },
    { loc: 'https://ironadamant.com/sample-report.html', file: 'sample-report.html', changefreq: 'monthly', priority: '0.6' },
    { loc: 'https://ironadamant.com/privacy.html', file: 'privacy.html', changefreq: 'yearly', priority: '0.3' },
    // Live tool page, not generated from a file in this repo. Fixed lastmod so rebuilds stay stable.
    { loc: 'https://ironadamant.com/auspex/', lastmod: '2026-10-01', changefreq: 'monthly', priority: '0.5' }
  ];
  const body = urls
    .map((u) => {
      const lastmod = u.lastmod || lastModified(u.file);
      return `  <url>
    <loc>${u.loc}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`;
    })
    .join('\n');
  write(
    'sitemap.xml',
    `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${body}
</urlset>
`
  );
  console.log('✅ Wrote sitemap.xml');
}

function processHtml(file) {
  const filePath = path.join(ROOT, file);
  if (!fs.existsSync(filePath)) return;
  let html = fs.readFileSync(filePath, 'utf8');

  // Header / footer (primary pages only)
  if (PRIMARY_HTML.includes(file) && html.includes(MARKERS.header)) {
    const header = applyNavActive(headerPartial, file);
    html = injectBlock(html, MARKERS.header, header);
  }
  if (PRIMARY_HTML.includes(file) && html.includes(MARKERS.footer)) {
    html = injectBlock(html, MARKERS.footer, footerPartial);
  }

  // Work content
  if (html.includes(MARKERS.featured)) {
    const block = featured.map(featuredCard).join('\n');
    html = injectBlock(html, MARKERS.featured, block);
  }
  if (html.includes(MARKERS.workList)) {
    const block = workList.map(workItem).join('\n');
    html = injectBlock(html, MARKERS.workList, block);
  }
  if (html.includes(MARKERS.products)) {
    const block = products.map(productCard).join('\n');
    html = injectBlock(html, MARKERS.products, block);
  }

  html = injectCritical(html, file);
  fs.writeFileSync(filePath, html);
  console.log(`✅ Processed ${file}`);
}

for (const file of ALL_HTML) {
  processHtml(file);
}

// ── Version bump (skipped with --css-only) ──────────────────
const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
const currentVersion = manifest.version || '1.0.0';
let newVersion = currentVersion;

if (!cssOnly) {
  const parts = currentVersion.split('.').map(Number);
  if (/^\d+\.\d+\.\d+$/.test(arg)) {
    newVersion = arg;
  } else {
    switch (arg.toLowerCase()) {
      case 'major':
        newVersion = `${parts[0] + 1}.0.0`;
        break;
      case 'minor':
        newVersion = `${parts[0]}.${parts[1] + 1}.0`;
        break;
      case 'patch':
      default:
        newVersion = `${parts[0]}.${parts[1]}.${parts[2] + 1}`;
        break;
    }
  }

  manifest.version = newVersion;
  manifest.build_timestamp = new Date().toISOString();
  manifest.name = 'Iron Adamant';
  manifest.short_name = 'Iron Adamant';
  manifest.description =
    'Open-source tools for AI coding agents: memory that survives compaction, a shared board, and stamps on their work. Also web app testing and WCAG 2.2 AA checks. Western Sydney, NSW.';
  manifest.theme_color = '#3d9a7a';
  manifest.background_color = '#0c0e12';
  manifest.orientation = 'any';
  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2) + '\n');
  console.log(`\n📦 Version: ${currentVersion} → ${newVersion}`);
} else {
  console.log(`\n--css-only: version stays ${currentVersion}.`);
}

// ── Content hashes ──────────────────────────────────────────
// Stamps and cache names change only when file contents change, so a rebuild with
// no edits produces no diff (deploy.yml relies on this).
function contentHash(...absPaths) {
  const hash = crypto.createHash('sha256');
  for (const p of absPaths) {
    hash.update(path.relative(ROOT, p).split(path.sep).join('/')); // same hash on Windows and CI
    hash.update(fs.readFileSync(p));
  }
  return hash.digest('hex').slice(0, 10);
}

// ── SW cache version ────────────────────────────────────────
// The SW serves static assets cache-first, so its cache name must change whenever
// any precached asset changes, including on --css-only builds.
let swContent = fs.readFileSync(SW_PATH, 'utf8');
const precacheList = (swContent.match(/const PRECACHE = \[([\s\S]*?)\];/) || [, ''])[1];
const precacheAssets = [...precacheList.matchAll(/'([^']+)'/g)]
  .map((m) => m[1])
  .filter((url) => url !== '/' && !url.endsWith('.html'))
  .map((url) => path.join(ROOT, url))
  .filter((p) => fs.existsSync(p));
const cacheVersion = `v${newVersion}-${contentHash(...precacheAssets)}`;
const nextSw = swContent.replace(
  /const CACHE_VERSION = '[^']+';?/,
  `const CACHE_VERSION = '${cacheVersion}';`
);
if (nextSw !== swContent) {
  fs.writeFileSync(SW_PATH, nextSw);
  console.log(`🔧 sw.js CACHE_VERSION → ${cacheVersion}`);
}

// ── Cache-bust HTML assets ──────────────────────────────────
for (const file of ALL_HTML) {
  const filePath = path.join(ROOT, file);
  if (!fs.existsSync(filePath)) continue;
  const html = fs.readFileSync(filePath, 'utf8');

  const stamped = html.replace(
    /(<(?:link|script)[^>]+(?:href|src)=")(?!https?:\/\/)([^"?]*\.(?:css|js))(\?v=[^"]*)?(")/g,
    (match, open, url, _v, close) => {
      const assetPath = url.startsWith('/')
        ? path.join(ROOT, url)
        : path.join(ROOT, path.dirname(file), url);
      if (!fs.existsSync(assetPath)) return match;
      return `${open}${url}?v=${contentHash(assetPath)}${close}`;
    }
  );

  if (stamped !== html) {
    fs.writeFileSync(filePath, stamped);
    console.log(`✅ Version stamps → ${file}`);
  }
}

// Last, so lastmod sees pages changed by this build.
writeSitemap();

console.log('\n🚀 Build complete!');
