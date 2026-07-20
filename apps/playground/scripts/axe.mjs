#!/usr/bin/env node
/**
 * Runs axe-core on the built playground in headless Chrome, before and after
 * stepping through a flow and selecting a component. Needs a build (pnpm build)
 * and Chrome; set CHROME_PATH and PLAYWRIGHT_CORE (a playwright-core module path) if not found.
 */
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const dist = fileURLToPath(new URL('../dist', import.meta.url));
if (!existsSync(join(dist, 'index.html'))) {
  console.error('Build the playground first: pnpm --filter playground build');
  process.exit(1);
}
const { chromium } = require(process.env.PLAYWRIGHT_CORE ?? 'playwright-core');
const axeSource = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };
const server = createServer((req, res) => {
  const path = join(dist, req.url === '/' ? 'index.html' : decodeURIComponent(req.url.split('?')[0]));
  if (!path.startsWith(dist) || !existsSync(path)) return res.writeHead(404).end();
  res.writeHead(200, { 'content-type': types[extname(path)] ?? 'application/octet-stream' }).end(readFileSync(path));
}).listen(0);
const url = `http://127.0.0.1:${server.address().port}/`;

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome', args: ['--no-sandbox'] });
let total = 0;
const errors = [];

async function audit(page, label) {
  await page.addScriptTag({ content: axeSource });
  const { violations } = await page.evaluate(() => window.axe.run(document, { resultTypes: ['violations'] }));
  total += violations.length;
  console.log(`${violations.length ? 'FAIL' : 'PASS'} ${label}: ${violations.length} violations`);
  for (const v of violations) console.log(`  ${v.id} (${v.impact}): ${v.help} — ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`);
}

/** Replaces the editor's text the way a reader would: select all, type. */
async function typeSpec(page, text) {
  await page.locator('.cm-content').click();
  await page.keyboard.press('Control+A');
  await page.keyboard.press('Delete');
  await page.locator('.cm-content').evaluate((el, t) => {
    // Paste in one go (typing a whole spec key by key is slow and auto-closes brackets).
    const data = new DataTransfer();
    data.setData('text/plain', t);
    el.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
  }, text);
  await page.waitForTimeout(250);
}

const ROUTES = ['#/', '#/docs/quick-start', '#/docs/spec', '#/docs/flows', '#/docs/theming', '#/docs/3d', '#/docs/accessibility', '#/docs/why-not'];

for (const width of [1280, 390]) {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  page.on('pageerror', (e) => errors.push(`${width}px: ${e.message}`));
  for (const r of ROUTES) {
    await page.goto(url + r, { waitUntil: 'networkidle' });
    await audit(page, `${width}px ${r}`);
  }

  await page.goto(url + '#/all', { waitUntil: 'networkidle' });
  await audit(page, `${width}px #/all`);
  await page.getByRole('button', { name: 'Start' }).first().click();
  await page.getByRole('button', { name: 'Next' }).first().click();
  await audit(page, `${width}px #/all, flow step 2`);
  await page.locator('.pg-parts button').nth(2).click();
  await audit(page, `${width}px #/all, component selected`);
  await page.getByRole('button', { name: 'Load the 3D model' }).click();
  await page.waitForTimeout(1500);
  await audit(page, `${width}px #/all, 3D model requested`);

  await page.goto(url + '#/play', { waitUntil: 'networkidle' });
  await page.locator('.cm-content').waitFor();
  await audit(page, `${width}px #/play`);
  const good = await page.locator('.cm-content').innerText();
  const broken = ['{', '[]', 'null', '{"id": 1}', good.replace('"tier": 1', '"tier": "one"'), good.replace('"to": "api"', '"to": "ghost"')];
  for (const text of broken) {
    await typeSpec(page, text);
    const problems = await page.locator('.pg-issues .pg-error').count();
    const drawn = await page.locator('.pg-frame svg[role="img"]').count();
    const ok = problems === 1 && drawn === 1;
    if (!ok) total++;
    console.log(`${ok ? 'PASS' : 'FAIL'} ${width}px #/play with ${JSON.stringify(text.slice(0, 24))}…: problems listed=${problems === 1}, figure still drawn=${drawn === 1}`);
  }
  await audit(page, `${width}px #/play with problems`);
  await page.close();
}
await browser.close();
server.close();
if (errors.length) console.log('Page errors:', errors);
process.exit(total || errors.length ? 1 : 0);
