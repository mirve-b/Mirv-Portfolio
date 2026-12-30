// Screenshots the DOSIS site (after its intro) at each section, through headless Chrome.
// usage: node shots.mjs http://localhost:3100/ outDir
import { spawn } from 'node:child_process';
import { writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
const [URL, OUT] = process.argv.slice(2);
const W = 1440, H = 900, PORT = 9338;
const prof = mkdtempSync(path.join(tmpdir(), 'dosis-shots-'));
const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', `--remote-debugging-port=${PORT}`,
  `--window-size=${W},${H}`, '--hide-scrollbars', '--force-device-scale-factor=1', '--force-color-profile=srgb', `--user-data-dir=${prof}`, 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let tab;
for (let i = 0; i < 50 && !tab; i++) { await sleep(200); try { tab = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find((x) => x.type === 'page'); } catch {} }
const ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise((r) => ws.addEventListener('open', r));
let id = 0; const wait = new Map();
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (wait.has(m.id)) { wait.get(m.id)(m); wait.delete(m.id); } });
const send = (method, params = {}) => new Promise((r) => { const i = ++id; wait.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expression) => (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result?.result?.value;
await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
await send('Page.enable');
await send('Page.navigate', { url: URL });
await sleep(9000);
const shot = async (name) => writeFileSync(path.join(OUT, name + '.png'), Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).result.data, 'base64'));
if (process.env.AT) {
  for (const [name, y] of process.env.AT.split(',').map((x) => x.split(':'))) {
    await ev(`window.scrollTo(0, ${y}); 1`); await sleep(3500);
    await ev(`window.scrollTo(0, ${y} + 1); 1`); await sleep(2500);
    await shot(name);
  }
  ws.close(); chrome.kill(); await sleep(300); rmSync(prof, { recursive: true, force: true }); process.exit(0);
}
await shot('site-0');
const total = await ev('document.documentElement.scrollHeight');
console.log('height', total);
for (let y = 450, n = 1; y < total - H / 2; y += 450, n++) {
  await ev(`window.scrollTo(0, ${y}); window.dispatchEvent(new Event('scroll')); 1`);
  await sleep(1400);
  await shot('site-' + n);
}
ws.close(); chrome.kill(); await sleep(300); rmSync(prof, { recursive: true, force: true });
