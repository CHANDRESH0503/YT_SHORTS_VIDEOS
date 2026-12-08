// node render.mjs  ->  banner.png (2560x1440) next to this file.
// logo.png is NOT drawn here any more: it is the user's channel logo, YT_VIDEOS/brand/icon_whatsin.jpeg (800x800), copied in.
// Add 'logo' to the list below only if the user asks to go back to the code-drawn logo.

import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.dirname(fileURLToPath(import.meta.url));
const CHROME = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe'].find((p) => fs.existsSync(p));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.otf': 'font/otf', '.ttf': 'font/ttf', '.png': 'image/png' };
const srv = http.createServer((q, r) => {
  const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
await new Promise((res) => srv.listen(0, '127.0.0.1', res));
const port = srv.address().port;
for (const [mode, w, h] of [['banner', 2560, 1440]]) {
  const out = path.join(ROOT, `${mode}.png`), prof = fs.mkdtempSync(path.join(os.tmpdir(), 'brand-'));
  await new Promise((res) => {
    import('node:child_process').then(({ spawn }) => {
      const c = spawn(CHROME, ['--headless=new', `--user-data-dir=${prof}`, '--hide-scrollbars', '--force-device-scale-factor=1', `--window-size=${w},${h}`,
        '--virtual-time-budget=6000', `--screenshot=${out}`, `http://127.0.0.1:${port}/brand.html?mode=${mode}`], { stdio: 'ignore' });
      c.on('exit', res);
    });
  });
  console.log(mode, fs.existsSync(out) ? `${out} ${fs.statSync(out).size} bytes` : 'FAILED');
}
srv.close();
