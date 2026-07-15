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
for (const width of [1280, 390]) {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  await page.goto(url, { waitUntil: 'networkidle' });
  const states = {
    initial: async () => {},
    'flow step 2': async () => {
      await page.getByRole('button', { name: 'Start' }).first().click();
      await page.getByRole('button', { name: 'Next' }).first().click();
    },
    'component selected': async () => {
      await page.locator('.pg-parts button').nth(2).click();
    },
    '3D model requested': async () => {
      await page.getByRole('button', { name: 'Load the 3D model' }).click();
      await page.waitForTimeout(1500);
    },
  };
  for (const [name, act] of Object.entries(states)) {
    await act();
    await page.addScriptTag({ content: axeSource });
    const { violations } = await page.evaluate(() => window.axe.run(document, { resultTypes: ['violations'] }));
    total += violations.length;
    console.log(`${violations.length ? 'FAIL' : 'PASS'} ${width}px, ${name}: ${violations.length} violations`);
    for (const v of violations) console.log(`  ${v.id} (${v.impact}): ${v.help} — ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(', ')}`);
  }
  await page.close();
}
await browser.close();
server.close();
process.exit(total ? 1 : 0);
