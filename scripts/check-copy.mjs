import {readdir, readFile} from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve('dist/client');
const textExt = new Set(['.html', '.css', '.js', '.svg', '.txt', '.xml', '.json']);
const needles = [
  {label: 'Key West', re: /key west/i},
  {label: '409,000', re: /409,000|409000/},
  {label: 'JDTA', re: /jdta/i},
  {label: '96%', re: /96%/},
  {label: '3.90', re: /3\.90/},
  {label: 'GPA', re: /\bGPA\b/},
  {label: 'Debit Card', re: /debit card/i},
  {label: 'Retired', re: /\bretired\b/i},
  {label: 'Sigenex', re: /sigenex|singenix/i},
  {label: 'Program Manager', re: /program manager/i},
  {label: 'active clearance', re: /active clearance/i},
  {label: 'Navy Chief heading', re: /Navy Chief Air Traffic Controller, 2002/},
  {label: 'instructor tour', re: /instructor tour/i},
  {label: 'Source:', re: /Source:/},
  {label: '.jsx', re: /(?:^|[^A-Za-z])(?![A-Za-z]{1,2}\.jsx\b)[\w./-]*\.jsx\b/},
  {label: '.md', re: /\.md/},
  {label: 'adbe352', re: /adbe352/},
  {label: 'Status chips', re: /Status chips/},
  {label: 'Link check pending', re: /Link check pending/i},
  {label: 'Beacon', re: /Beacon/},
  {label: 'ask me', re: /ask me/i},
  {label: 'Ask NOVA', re: /Ask NOVA/},
  {label: 'I am NOVA', re: /I am NOVA/},
  {label: 'threat map line', re: /That big wall is the threat map/},
  {label: 'speech bubble', re: /speech bubble/i},
  {label: 'rejected Prime drawing', re: /qfPlate|qfLeg|qfGold/},
  {label: 'rejected NOVA drawing', re: /nfBody|nfGlowBand/},
  {label: 'rejected VERA drawing', re: /vfHalo|vfCore/},
  {label: 'unverified NOVA model', re: /nova_azure_rigged|rigged_q/},
];

async function files(dir) {
  const found = [];
  for (const entry of await readdir(dir, {withFileTypes: true})) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) found.push(...await files(full));
    else if (textExt.has(path.extname(entry.name))) found.push(full);
  }
  return found;
}

const hits = [];
for (const file of await files(root)) {
  if (path.basename(file).includes('model-viewer')) continue;
  const text = await readFile(file, 'utf8');
  for (const needle of needles) {
    if (needle.re.test(text)) hits.push(`${path.relative(root, file)}: ${needle.label}`);
  }
  if (path.extname(file) !== '.html') continue;
  const heads = [...text.matchAll(/<title[^>]*>[\s\S]*?<\/title>|<meta\b[^>]*>/gi)].map((match) => match[0]);
  const headText = heads.join('\n');
  if (/Complex missions/.test(headText)) hits.push(`${path.relative(root, file)}: Complex missions in title or meta`);
  if (/\u2014/.test(headText)) hits.push(`${path.relative(root, file)}: em dash in title or meta`);
  const govcio = text.match(/2023 – 2026[\s\S]{0,500}?<\/article>/);
  if (govcio && /<h3>\s*Project Manager\s*<\/h3>/.test(govcio[0])) {
    hits.push(`${path.relative(root, file)}: GovCIO card heading is Project Manager`);
  }
  if (text.includes('id="prime-body"') || text.includes('id="nova-body"') || text.includes('id="vera-core"')) {
    hits.push(`${path.relative(root, file)}: invented robot drawing is on the page`);
  }
}
async function pdfsUnder(dir) {
  const found = [];
  let entries;
  try {
    entries = await readdir(dir, {withFileTypes: true});
  } catch (error) {
    if (error.code === 'ENOENT') return found;
    throw error;
  }
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) found.push(...await pdfsUnder(full));
    else if (entry.name.toLowerCase().endsWith('.pdf')) found.push(full);
  }
  return found;
}
for (const file of [...await pdfsUnder('public/downloads'), ...await pdfsUnder(path.join(root, 'downloads'))]) {
  hits.push(file);
}
if (hits.length) {
  console.error(hits.join('\n'));
  process.exit(1);
}
console.log(`copy check passed, ${needles.length} patterns, no hits`);
