import {createRequire} from 'node:module';
import path from 'node:path';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';

const require = createRequire(import.meta.url);
const puppeteer = require('puppeteer-core');
const root = path.resolve('dist/client');
const types = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.txt': 'text/plain', '.xml': 'application/xml'};

const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1');
  let file = decodeURIComponent(url.pathname);
  if (file.endsWith('/')) file += 'index.html';
  try {
    const body = await readFile(path.join(root, file));
    res.writeHead(200, {'content-type': types[path.extname(file)] || 'application/octet-stream'});
    res.end(body);
  } catch {
    res.writeHead(404);
    res.end('missing');
  }
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME || '/usr/bin/google-chrome-stable',
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});
try {
  const page = await browser.newPage();
  await page.setViewport({width: 1440, height: 900});
  await page.goto(`http://127.0.0.1:${port}/`, {waitUntil: 'networkidle0'});
  await page.focus('#tab-pro');
  const before = await page.$eval('#tab-pro', (el) => el.getAttribute('aria-selected'));
  await page.keyboard.press('ArrowRight');
  const after = await page.evaluate(() => ({
    selected: document.activeElement?.id,
    lab: document.getElementById('tab-lab')?.getAttribute('aria-selected'),
    pro: document.getElementById('tab-pro')?.getAttribute('aria-selected'),
    controls: document.activeElement?.getAttribute('aria-controls'),
  }));
  const filled = 'rgb(94, 230, 255)';
  async function assertSwitch(expectedId) {
    const tabs = await page.evaluate(() => [...document.querySelectorAll('.switch [role="tab"]')].map((el) => {
      const bg = getComputedStyle(el).backgroundColor;
      return {id: el.id, selected: el.getAttribute('aria-selected'), bg};
    }));
    const problems = [];
    for (const tab of tabs) {
      const on = tab.id === expectedId;
      if ((tab.selected === 'true') !== on) problems.push(`${tab.id} aria-selected=${tab.selected}`);
      if ((tab.bg === filled) !== on) problems.push(`${tab.id} fill=${tab.bg}`);
    }
    return problems;
  }
  const problems = [];
  if (before !== 'true' || after.lab !== 'true' || after.pro !== 'false' || after.selected !== 'tab-lab' || after.controls !== 'lab') {
    problems.push(JSON.stringify({before, after}));
  }
  problems.push(...(await assertSwitch('tab-lab')).map((item) => `after right: ${item}`));
  await page.keyboard.press('ArrowLeft');
  const back = await page.$eval('#tab-pro', (el) => el.getAttribute('aria-selected'));
  if (back !== 'true') problems.push('left arrow did not return to Professional');
  problems.push(...(await assertSwitch('tab-pro')).map((item) => `after left: ${item}`));
  for (const width of [1440, 390]) {
    await page.setViewport({width, height: width === 1440 ? 900 : 844});
    await page.click('#tab-pro');
    problems.push(...(await assertSwitch('tab-pro')).map((item) => `${width} pro: ${item}`));
    await page.click('#tab-lab');
    problems.push(...(await assertSwitch('tab-lab')).map((item) => `${width} lab: ${item}`));
  }
  if (problems.length) {
    console.error(problems.join('\n'));
    process.exitCode = 1;
  } else console.log('tablist keyboard check passed');
} finally {
  await browser.close();
  server.close();
}
if (process.exitCode) process.exit(process.exitCode);
