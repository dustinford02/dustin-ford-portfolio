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
  const text = await readFile(file, 'utf8');
  for (const needle of needles) {
    if (needle.re.test(text)) hits.push(`${path.relative(root, file)}: ${needle.label}`);
  }
}
if (hits.length) {
  console.error(hits.join('\n'));
  process.exit(1);
}
console.log(`copy check passed, ${needles.length} patterns, no hits`);
