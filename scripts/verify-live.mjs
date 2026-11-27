import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
const origin = process.argv[2];
if (!origin || new URL(origin).protocol !== 'https:') throw new Error('Supply the published HTTPS origin.');
const root = path.resolve('dist/client');
const files = [];
async function walk(dir) {
  for (const entry of await fs.readdir(dir, {withFileTypes: true})) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) await walk(p);
    else files.push(p);
  }
}
await walk(root);
const checks = [];
const hash = b => createHash('sha256').update(b).digest('hex');
for (const file of files.sort()) {
  const relative = path.relative(root, file).replaceAll(path.sep, '/');
  if (relative === '_headers') continue;
  const route = relative === '404.html' ? '/verification-nonexistent-page/' : '/' + relative.replace(/index\.html$/, '');
  const response = await fetch(new URL(route, origin), {signal: AbortSignal.timeout(30000)});
  const bytes = Buffer.from(await response.arrayBuffer());
  const expected = hash(await fs.readFile(file));
  const actual = hash(bytes);
  const expectedStatus = relative === '404.html' ? 404 : 200;
  checks.push({file: relative, route, status: response.status, expectedStatus, bytes: bytes.length, sha256: actual, expectedSha256: expected, pass: response.status === expectedStatus && actual === expected});
  if (relative === 'index.html') {
    const headers = Object.fromEntries(response.headers.entries());
    checks.push({name: 'Content Security Policy', value: headers['content-security-policy'], pass: headers['content-security-policy']?.includes("default-src 'self'") === true});
    checks.push({name: 'No MIME sniffing', value: headers['x-content-type-options'], pass: headers['x-content-type-options'] === 'nosniff'});
    checks.push({name: 'No injected Cloudflare analytics', pass: !bytes.toString().includes('static.cloudflareinsights.com')});
  }
}
for (const route of ['/package.json','/wrangler.jsonc','/src/App.jsx','/_headers']) {
  const response = await fetch(new URL(route, origin), {signal: AbortSignal.timeout(30000)});
  await response.arrayBuffer();
  checks.push({name: 'Unpublished file not exposed', route, status: response.status, pass: response.status === 404});
}
const result = {checkedAt: new Date().toISOString(), origin, passed: checks.filter(x=>x.pass).length, failed: checks.filter(x=>!x.pass).length, checks};
await fs.mkdir('../review', {recursive: true});
await fs.writeFile('../review/live-verification.json', JSON.stringify(result, null, 2)+'\n');
console.log(JSON.stringify({origin, passed: result.passed, failed: result.failed, failures: checks.filter(x=>!x.pass)}, null, 2));
if (result.failed) process.exitCode = 1;
