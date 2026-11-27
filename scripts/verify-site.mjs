#!/usr/bin/env node
// Independent publication-surface checks against the generated HTML, original
// preservation package, and explicit public-file allowlist. No network access.
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';

const site = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const packageRoot = path.dirname(site);
const repository = path.resolve(packageRoot, '..', '..');
const client = path.join(site, 'dist', 'client');
const archive = path.join(repository, '90_Excluded_and_Reference', 'Professional_Reference', 'GovCIO_Operating_BEAT_Page_Review_20261013_R2');
const expectedPages = ['index.html', 'work/index.html', 'about/index.html', 'writing/index.html', 'resume/index.html', 'contact/index.html', 'work/operating-beat/index.html', 'work/servicenow/index.html', 'work/learning-hub/index.html', 'writing/operating-beat/index.html', 'privacy/index.html', '404.html'];
const permittedFixedFiles = new Set([
  ...expectedPages, '_headers', 'no-script.css', 'media/dustin-ford.jpg', 'media/presentation.jpg',
  'media/conversation.jpg', 'media/servicenow.png', 'media/learning-hub.png',
  'downloads/operating-beat-presentation.pdf', 'downloads/operating-beat-author-paper.pdf',
  'fonts/fonts.css', 'fonts/font-0.ttf', 'fonts/font-1.ttf', 'fonts/font-2.ttf',
  'fonts/font-3.ttf', 'fonts/dmsans-OFL.txt', 'fonts/dmserifdisplay-OFL.txt',
]);
const checks = [];
const warnings = [];
function check(name, pass, details = null) {checks.push({name, pass: Boolean(pass), ...(details === null ? {} : {details})});}
function warn(name, details) {warnings.push({name, details});}
const normalize = value => value.replace(/\s+/g, ' ').trim();
function decode(value) {
  const named = {amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0'};
  return value.replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi, (whole, entity) => {
    if (entity[0] !== '#') return named[entity.toLowerCase()] ?? whole;
    return String.fromCodePoint(entity[1].toLowerCase() === 'x' ? parseInt(entity.slice(2), 16) : parseInt(entity.slice(1), 10));
  });
}
function parse(html) {
  const root = {tag: '#document', attrs: {}, children: []};
  const stack = [root];
  const voidTags = new Set(['area','base','br','col','embed','hr','img','input','link','meta','param','source','track','wbr']);
  const tokenPattern = /<!--[\s\S]*?-->|<![^>]*>|<\/?(?:[^>"']|"[^"]*"|'[^']*')*>|[^<]+/g;
  for (const match of html.matchAll(tokenPattern)) {
    const token = match[0];
    if (token.startsWith('<!--') || token.startsWith('<!')) continue;
    if (token.startsWith('</')) {
      const tag = token.match(/^<\/\s*([\w:-]+)/)?.[1]?.toLowerCase();
      for (let i = stack.length - 1; i > 0; i--) if (stack[i].tag === tag) {stack.length = i; break;}
      continue;
    }
    if (!token.startsWith('<')) {stack.at(-1).children.push({text: decode(token)}); continue;}
    const opening = token.match(/^<\s*([\w:-]+)([\s\S]*?)\/?\s*>$/);
    if (!opening) continue;
    const tag = opening[1].toLowerCase();
    const attrs = {};
    const attrPattern = /([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
    for (const a of opening[2].matchAll(attrPattern)) attrs[a[1].toLowerCase()] = decode(a[2] ?? a[3] ?? a[4] ?? '');
    const node = {tag, attrs, children: [], parent: stack.at(-1)};
    stack.at(-1).children.push(node);
    if (!voidTags.has(tag) && !token.endsWith('/>')) stack.push(node);
  }
  return root;
}
function all(node, test) {
  const found = [];
  function visit(current) {if (current.tag && test(current)) found.push(current); for (const child of current.children ?? []) visit(child);}
  visit(node); return found;
}
function rawText(node) {if (node.tag === 'br') return ' '; return (node.children ?? []).map(child => child.text ?? rawText(child)).join('');}
function textContent(node) {return normalize(rawText(node));}
function hasClass(node, name) {return (node.attrs.class ?? '').split(/\s+/).includes(name);}
function sameJson(a, b) {return JSON.stringify(a) === JSON.stringify(b);}
async function hash(file) {return createHash('sha256').update(await fs.readFile(file)).digest('hex');}
async function inventory(directory) {
  const files = [];
  async function walk(dir) {for (const entry of await fs.readdir(dir, {withFileTypes: true})) {const file = path.join(dir, entry.name); if (entry.isDirectory()) await walk(file); else if (entry.isFile()) files.push(path.relative(directory, file).replaceAll(path.sep, '/')); else throw new Error('Unexpected non-file entry: ' + file);}}
  await walk(directory); return files.sort();
}
function resolveLocal(url, fromFile) {
  if (/^(?:https?:|mailto:|tel:|data:)/i.test(url) || url.startsWith('//')) return null;
  const fromRoute = fromFile === 'index.html' ? '/' : fromFile.replace(/index\.html$/, '');
  const parsed = new URL(url, 'https://portfolio.invalid/' + fromRoute.replace(/^\//, ''));
  const pathname = decodeURIComponent(parsed.pathname);
  let relative = pathname.replace(/^\/+/, '');
  if (pathname.endsWith('/')) relative += 'index.html';
  else if (!path.posix.extname(relative)) relative += '/index.html';
  const full = path.resolve(client, relative);
  if (!full.startsWith(client + path.sep)) throw new Error('Local reference escapes public directory: ' + url);
  return {relative, full, fragment: parsed.hash.slice(1)};
}

const files = await inventory(client);
const unexpected = files.filter(file => !permittedFixedFiles.has(file) && !/^assets\/[a-zA-Z0-9_-]+\.(?:js|css)$/.test(file));
check('public output contains only explicitly selected page, font, image, PDF and compiled files', unexpected.length === 0, unexpected);
const entireBuildFiles = await inventory(path.join(site, 'dist'));
const unexpectedBuildFiles = entireBuildFiles.filter(file => {
  if (file.startsWith('client/')) return !files.includes(file.slice('client/'.length));
  if (['server/index.js', '.openai/hosting.json', 'ssr/entry-server.js'].includes(file)) return false;
  if (file.startsWith('ssr/')) return !permittedFixedFiles.has(file.slice('ssr/'.length));
  return true;
});
check('entire build contains no unselected source, private record, trace or evidence file', unexpectedBuildFiles.length === 0, unexpectedBuildFiles);
check('all twelve expected documents were generated', expectedPages.every(file => files.includes(file)), expectedPages.filter(file => !files.includes(file)));
const pages = new Map();
const uniqueTitles = new Set();
for (const file of expectedPages) {
  const html = await fs.readFile(path.join(client, file), 'utf8');
  const tree = parse(html);
  const nodes = all(tree, () => true);
  const ids = nodes.filter(node => Object.hasOwn(node.attrs, 'id')).map(node => node.attrs.id);
  const titles = all(tree, node => node.tag === 'title').map(textContent);
  uniqueTitles.add(titles[0]);
  check(file + ': one nonempty document title and h1', titles.length === 1 && titles[0]?.length > 0 && all(tree, node => node.tag === 'h1').length === 1);
  check(file + ': English language and viewport', all(tree, node => node.tag === 'html' && node.attrs.lang === 'en').length === 1 && all(tree, node => node.tag === 'meta' && node.attrs.name === 'viewport').length === 1);
  check(file + ': IDs are unique', new Set(ids).size === ids.length);
  const brokenAria = [];
  for (const node of nodes) for (const attr of ['aria-controls', 'aria-labelledby', 'aria-describedby']) for (const target of (node.attrs[attr] ?? '').split(/\s+/).filter(Boolean)) if (!ids.includes(target)) brokenAria.push({tag: node.tag, attr, target});
  check(file + ': ARIA references resolve to existing elements', brokenAria.length === 0, brokenAria);
  check(file + ': every image has an alt attribute', all(tree, node => node.tag === 'img').every(node => Object.hasOwn(node.attrs, 'alt')));
  check(file + ': skip link points to a focusable main landmark', all(tree, node => node.tag === 'a' && node.attrs.href === '#content').length === 1 && all(tree, node => node.tag === 'main' && node.attrs.id === 'content' && node.attrs.tabindex === '-1').length === 1);
  check(file + ': no inline event handlers or external script requests', nodes.every(node => !Object.keys(node.attrs).some(attr => /^on[a-z]/i.test(attr))) && all(tree, node => node.tag === 'script').every(node => node.attrs.src?.startsWith('/assets/') && textContent(node) === ''));
  check(file + ': every page subresource is local', all(tree, node => ['script', 'link', 'img'].includes(node.tag)).every(node => (node.attrs.src ?? node.attrs.href ?? '').startsWith('/')));
  check(file + ': no forms, embedded third-party content or private local paths', !all(tree, node => ['form', 'iframe', 'object', 'embed'].includes(node.tag)).length && !/C:\\Users\\|(?:01_Canonical|02_Sources|03_Derived_Career_Data|05_Applications|ledger_dispositions|USR-20260920-10|NAR-CNF-)/.test(html));
  check(file + ': new-tab links prevent opener access', all(tree, node => node.tag === 'a' && node.attrs.target === '_blank').every(node => /(?:^|\s)(?:noopener|noreferrer)(?:\s|$)/.test(node.attrs.rel ?? '')));
  const headings = all(tree, node => /^h[1-6]$/.test(node.tag));
  const skips = [];
  for (let i = 1; i < headings.length; i++) if (Number(headings[i].tag[1]) > Number(headings[i - 1].tag[1]) + 1) skips.push({after: textContent(headings[i - 1]), heading: textContent(headings[i])});
  if (skips.length) warn(file + ': heading levels skip an intermediate level', skips);
  pages.set(file, {html, tree, nodes, ids});
}
check('each generated document has a distinct title', uniqueTitles.size === expectedPages.length);
const brokenReferences = [];
for (const [file, {nodes}] of pages) for (const node of nodes) for (const attr of ['href', 'src']) {
  if (!Object.hasOwn(node.attrs, attr)) continue;
  const value = node.attrs[attr];
  if (/^(?:javascript|vbscript):/i.test(value)) {brokenReferences.push({file, value, reason: 'unsafe link scheme'}); continue;}
  const local = resolveLocal(value, file);
  if (!local) continue;
  if (!files.includes(local.relative)) brokenReferences.push({file, value, reason: 'missing local destination'});
  if (local.fragment && !pages.get(local.relative)?.ids.includes(decodeURIComponent(local.fragment))) brokenReferences.push({file, value, reason: 'missing fragment target'});
}
for (const file of files.filter(file => file.endsWith('.css'))) {
  const css = await fs.readFile(path.join(client, file), 'utf8');
  for (const match of css.matchAll(/url\(\s*["']?([^\s"')]+)["']?\s*\)/g)) {
    if (match[1].startsWith('data:')) continue;
    const local = resolveLocal(match[1], file);
    if (!local || !files.includes(local.relative)) brokenReferences.push({file, value: match[1], reason: 'missing or remote CSS resource'});
  }
}
check('every emitted local link, fragment, image, script, stylesheet and font resolves', brokenReferences.length === 0, brokenReferences);

const originals = [
  {source: 'source/resources/601ea85cb24726b07441.pdf', public: 'downloads/operating-beat-presentation.pdf', sha256: '601ea85cb24726b07441551d9d05a4c74c0ca1aa224d1a5571b295274ae10ff9'},
  {source: 'source/resources/b02081f8f86e6f40fa1c.pdf', public: 'downloads/operating-beat-author-paper.pdf', sha256: 'b02081f8f86e6f40fa1c4212013e787108fa2f9966f924ddabc8feed399f3840'},
];
for (const original of originals) {
  const sourceHash = await hash(path.join(archive, original.source));
  const publicHash = await hash(path.join(client, original.public));
  check(original.public + ': source and served PDF are byte-identical to preserved baseline', sourceHash === original.sha256 && publicHash === original.sha256, {expected: original.sha256, source: sourceHash, public: publicHash});
}
check('preserved original article HTML remains unchanged', await hash(path.join(archive, 'source/r1/source.html')) === '9c3a84847c94bb5d3850ac28e33c4b4b0103e49841753aa08d58b292e80eb070');
const preserved = JSON.parse(await fs.readFile(path.join(archive, 'article_content.json'), 'utf8'));
const articlePage = pages.get('writing/operating-beat/index.html');
const body = all(articlePage.tree, node => node.tag === 'article' && hasClass(node, 'article-body'))[0];
const allowedArticleTags = new Set(['article', 'h2', 'p', 'ul', 'ol', 'li', 'a', 'strong', 'em', 'div']);
check('archived article HTML contains only inert, reviewed text/list/link markup', all(body, () => true).every(node => allowedArticleTags.has(node.tag) && Object.keys(node.attrs).every(attr => ['class', 'id', 'href'].includes(attr)) && (node.tag !== 'a' || /^(?:https:\/\/|\/downloads\/)/.test(node.attrs.href ?? ''))));
const reproduced = [{tag: 'h1', text: textContent(all(articlePage.tree, node => node.tag === 'h1')[0])}];
for (const child of body.children.filter(node => node.tag)) {
  if (child.tag === 'div' && hasClass(child, 'article-end')) continue;
  if (['ul', 'ol'].includes(child.tag)) for (const li of child.children.filter(node => node.tag === 'li')) reproduced.push({tag: 'li', text: textContent(li)});
  else if (child.tag === 'p' && textContent(child) === 'Download the Presentation') continue;
  else reproduced.push({tag: child.tag, text: textContent(child)});
}
const originalBlocks = preserved.raw_server_blocks.map(block => ({tag: block.tag, text: normalize(block.text)}));
check('all thirty-eight preserved raw article blocks match generated text in order', sameJson(reproduced, originalBlocks), {expectedBlocks: originalBlocks.length, renderedBlocks: reproduced.length});
const capturedTree = parse(await fs.readFile(path.join(archive, 'source/r1/source.html'), 'utf8'));
const capturedMain = all(capturedTree, node => node.tag === 'main' && hasClass(node, 'post-single'))[0];
const independentlyExtracted = all(capturedMain, node => ['h1', 'h2', 'p', 'li'].includes(node.tag)).map(node => ({tag: node.tag, text: textContent(node)}));
check('generated article also matches blocks independently extracted from captured source HTML', sameJson(reproduced, independentlyExtracted), {sourceHtmlBlocks: independentlyExtracted.length, renderedBlocks: reproduced.length});
const archivedLists = body.children.filter(node => ['ul', 'ol'].includes(node.tag));
check('article category, clock, benefit, numbered-framework and session lists preserve grouping', sameJson(archivedLists.map(node => ({tag: node.tag, items: node.children.filter(child => child.tag === 'li').length})), [{tag:'ul',items:3},{tag:'ul',items:2},{tag:'ul',items:6},{tag:'ol',items:3},{tag:'ul',items:5}]));
const articleChildren = body.children.filter(node => node.tag && !hasClass(node, 'article-end'));
check('both standalone presentation downloads retain their source positions', sameJson(articleChildren.flatMap((node, index) => node.tag === 'p' && textContent(node) === 'Download the Presentation' ? [index] : []), [5, 22]));
const archiveNotice = all(articlePage.tree, node => hasClass(node, 'archive-notice'))[0];
check('historical article starts with the current ownership/lifecycle clarification', archiveNotice && textContent(archiveNotice).includes('belongs to Dustin Ford') && textContent(archiveNotice).includes('never been actualized or piloted') && articlePage.html.indexOf('archive-notice') < articlePage.html.indexOf('article-body'));
check('current framework page retains never-actualized-or-piloted status', pages.get('work/operating-beat/index.html').html.includes('Operating BEAT is my personal framework. It has never been actualized or piloted.'));
check('resume page provides an intentional LinkedIn request and no private resume download', pages.get('resume/index.html').html.includes('Request my résumé on LinkedIn') && !all(pages.get('resume/index.html').tree, node => node.tag === 'a' && (node.attrs.href ?? '').endsWith('.pdf')).length);

const failed = checks.filter(item => !item.pass);
const report = {
  checked_at_utc: new Date().toISOString(), status: failed.length ? 'FAIL' : 'PASS_STATIC_CHECKS',
  totals: {checks: checks.length, passed: checks.length - failed.length, failed: failed.length, warnings: warnings.length, generatedDocuments: pages.size, publicFiles: files.length},
  scope: 'Generated publication surface, source preservation and structural checks. Does not certify runtime interactions, visual design, PDF accessibility, deployment, ownership law, or candidate facts.',
  checks, warnings,
};
const reportFile = path.join(packageRoot, 'review', 'static-verification.json');
await fs.writeFile(reportFile, JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({status: report.status, totals: report.totals, failures: failed, warnings, report: reportFile}, null, 2));
process.exitCode = failed.length ? 1 : 0;
