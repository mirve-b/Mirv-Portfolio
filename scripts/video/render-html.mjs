// Records an HTML animation that exposes window.render(t) to an MP4, frame by frame, through headless Chrome.
// usage: node render-html.mjs FFMPEG /abs/page.html out.mp4 seconds [stillTimes,...]   (with stills, writes out-<t>.png instead)
import { spawn } from 'node:child_process';
import { writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const [FF, PAGE, OUT, DUR, STILLS] = process.argv.slice(2);
const W = +(process.env.W || 1440), H = +(process.env.H || 900), FPS = 30, PORT = +(process.env.CDP_PORT || 9337);
const prof = mkdtempSync(path.join(tmpdir(), 'render-html-'));
const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', `--remote-debugging-port=${PORT}`,
  `--window-size=${W},${H}`, '--hide-scrollbars', '--force-device-scale-factor=1', '--force-color-profile=srgb', `--user-data-dir=${prof}`, 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let tab;
for (let i = 0; i < 50 && !tab; i++) {
  await sleep(200);
  try { tab = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find((x) => x.type === 'page'); } catch {}
}
const ws = new WebSocket(tab.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r));
let id = 0; const wait = new Map();
ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (wait.has(m.id)) { wait.get(m.id)(m); wait.delete(m.id); } });
const send = (method, params = {}) => new Promise((r) => { const i = ++id; wait.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });

await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
await send('Page.enable');
await send('Page.navigate', { url: 'file://' + PAGE });
for (let i = 0; i < 50; i++) {
  await sleep(100);
  const r = await send('Runtime.evaluate', { expression: 'window.ready === true' });
  if (r.result?.result?.value) break;
}
const shot = async (t) => {
  await send('Runtime.evaluate', { expression: `render(${t}); new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))`, awaitPromise: true });
  const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 96 });
  return Buffer.from(r.result.data, 'base64');
};

if (STILLS && STILLS.startsWith('eval:')) {
  const r = await send('Runtime.evaluate', { expression: STILLS.slice(5), returnByValue: true });
  console.log(JSON.stringify(r.result.result.value ?? r.result, null, 0));
} else if (STILLS) {
  for (const t of STILLS.split(',')) writeFileSync(`${OUT}-${t}.jpg`, await shot(Number(t)));
} else {
  const enc = spawn(FF, ['-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(FPS), '-i', '-', '-an', '-c:v', 'libx264',
    '-preset', 'slow', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', OUT], { stdio: ['pipe', 'inherit', 'inherit'] });
  const n = Math.round(Number(DUR) * FPS);
  for (let f = 0; f < n; f++) {
    const buf = await shot(f / FPS);
    if (!enc.stdin.write(buf)) await new Promise((r) => enc.stdin.once('drain', r));
  }
  enc.stdin.end();
  await new Promise((r) => enc.on('close', r));
  console.log(`${OUT}: ${n} frames`);
}
ws.close(); chrome.kill(); await sleep(300); rmSync(prof, { recursive: true, force: true });
