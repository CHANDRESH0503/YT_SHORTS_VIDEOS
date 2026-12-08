// Frame-exact capture through headless Chrome. No npm packages (Node 22+). Run from the project folder.
//   node tools/capture.mjs check                         boot, list shots + captions, report errors
//   node tools/capture.mjs cues                          write data/cues.json (the sound cues, for tools/mix.py)
//   node tools/capture.mjs sheet review/all.jpg [step=0.5] [cols=9]   contact sheet, a frame every `step` s, time-stamped
//   node tools/capture.mjs frames review/full "1.2,8.4"  full-size JPEGs of those times
//   node tools/capture.mjs video renders/out.mp4 [start end] [--draft]   the film (30 fps) with data/mix.wav if it exists
//   node tools/capture.mjs thumb 99.55 "HOW DOES A" "BIKE RUN?" "It starts with a firecracker!" [out.jpg] [--shift=170] [--zoom=1.3] [--dx=0]
//     (also writes <out>-phone.jpg, the cover at Shorts-feed size, to judge whether it makes people tap)
//                                                        the Shorts cover: that frame (no subtitles) + title + hook tag + channel badge
//   node tools/capture.mjs gpu                           which graphics card Chrome draws on + which video encoder is used
//   node tools/capture.mjs preview                       serve the project and print a URL to watch it in a browser
// CHROME=/path/to/chrome overrides the browser.
import { spawn, spawnSync } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const FPS = +(process.env.FPS || 30);
const CHROME = [process.env.CHROME, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge', '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium',
  '/usr/bin/chromium-browser', '/snap/bin/chromium', 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe'].find((p) => p && fs.existsSync(p));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const args = process.argv.slice(2), flags = new Set(args.filter((a) => a.startsWith('--')));
const [mode, ...rest] = args.filter((a) => !a.startsWith('--'));

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.otf': 'font/otf',
  '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.png': 'image/png', '.jpg': 'image/jpeg' };
function serve(port = 0) {
  return new Promise((res) => {
    const srv = http.createServer((req, r) => {
      const u = decodeURIComponent(req.url.split('?')[0]), f = path.join(ROOT, u === '/' ? 'index.html' : u);
      if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
      r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      fs.createReadStream(f).pipe(r);
    });
    srv.listen(port, '127.0.0.1', () => res(srv));
  });
}

async function openPage(port) {
  if (!CHROME) throw new Error('Chrome not found: install Google Chrome or set CHROME=/path/to/chrome');
  const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'fs-chrome-'));
  const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${prof}`, '--no-first-run', '--no-default-browser-check',
    '--hide-scrollbars', '--window-size=1080,1920', '--ignore-gpu-blocklist', '--force_high_performance_gpu', '--enable-gpu-rasterization', '--enable-accelerated-2d-canvas', '--enable-unsafe-swiftshader', ...(process.env.SOFTWARE_GL ? ['--use-angle=swiftshader'] : []), ...(process.getuid?.() === 0 ? ['--no-sandbox'] : []), '--disable-background-timer-throttling', '--disable-renderer-backgrounding', 'about:blank'], { stdio: 'ignore' });
  let dbg;
  for (let i = 0; i < 200 && !dbg; i++) { try { dbg = fs.readFileSync(path.join(prof, 'DevToolsActivePort'), 'utf8').split('\n')[0].trim(); } catch { await sleep(100); } }
  if (!dbg) throw new Error('Chrome did not start');
  const r = await fetch(`http://127.0.0.1:${dbg}/json/new?${encodeURIComponent(`http://127.0.0.1:${port}/index.html?capture=1${process.env.QS || ''}`)}`, { method: 'PUT' });
  const target = await r.json();
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0; const pend = new Map(), logs = [];
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pend.has(m.id)) { const p = pend.get(m.id); pend.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); }
    else if (m.method === 'Runtime.exceptionThrown') logs.push('EXCEPTION ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text));
    else if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') logs.push('ERROR ' + m.params.args.map((a) => a.value ?? a.description).join(' '));
  };
  const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pend.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (expr) => { const x = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (x.exceptionDetails) throw new Error(x.exceptionDetails.exception?.description || x.exceptionDetails.text); return x.result.value; };
  await send('Runtime.enable');
  for (let i = 0; ; i++) {
    const st = await ev('window.OP ? (OP.bootError ? "ERR:" + OP.bootError : OP.ready) : false').catch(() => false);
    if (st === true) break;
    if (typeof st === 'string') throw new Error('boot failed: ' + st + '\n' + logs.join('\n'));
    if (i > 1200) throw new Error('boot timeout\n' + logs.join('\n'));
    await sleep(100);
  }
  const close = () => { try { ws.close(); } catch {} chrome.kill('SIGKILL'); setTimeout(() => { try { fs.rmSync(prof, { recursive: true, force: true }); } catch {} }, 300); };
  return { ev, logs, close };
}
const jpg = (d) => Buffer.from(d.slice(d.indexOf(',') + 1), 'base64');
// the video encoder: NVIDIA NVENC on the graphics card when ffmpeg has it (NVENC=0 forces the CPU x264 path)
let NV = null;
function videoCodec(draft) {
  if (NV === null) {   // a real 0.1 s test encode: listing h264_nvenc is not enough (an old NVIDIA driver can't open it)
    NV = process.env.NVENC !== '0' && spawnSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'color=c=black:s=256x256:d=0.1', '-c:v', 'h264_nvenc', '-f', 'null', '-'], { encoding: 'utf8' }).status === 0;
    if (!NV && process.env.NVENC !== '0' && /h264_nvenc/.test(spawnSync('ffmpeg', ['-hide_banner', '-encoders'], { encoding: 'utf8' }).stdout || ''))
      console.log('note: ffmpeg has NVENC but it would not start (usually the NVIDIA driver is older than this ffmpeg needs): encoding on the CPU');
  }
  if (NV) return ['-c:v', 'h264_nvenc', '-preset', draft ? 'p2' : 'p6', '-tune', 'hq', '-rc', 'vbr', '-cq', draft ? '28' : '19', '-b:v', '0', '-spatial-aq', '1'];
  return ['-c:v', 'libx264', '-preset', draft ? 'ultrafast' : 'veryfast', '-crf', draft ? '28' : '18'];
}
const FRAME = (t, q, label) => `(() => { const d = OP.frame(${t}, ${q}); ${label ? `const cv = document.getElementById('cv'), c = cv.getContext('2d'); c.setTransform(1,0,0,1,0,0); c.fillStyle = '#000'; c.fillRect(0, 0, 250, 86); c.fillStyle = '#fff'; c.font = '700 60px sans-serif'; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillText('${(+t).toFixed(2)}', 14, 64); return cv.toDataURL('image/jpeg', ${q});` : 'return d;'} })()`;

const srv = await serve(mode === 'preview' ? 8765 : 0), port = srv.address().port;
if (mode === 'preview') { console.log(`open http://127.0.0.1:${port}/  (Ctrl+C to stop)`); }
else {
  const P = await openPage(port);
  try {
    const dur = await P.ev('OP.duration()');
    if (mode === 'check') {
      console.log(`duration ${dur.toFixed(2)} s`);
      for (const s of await P.ev('OP.shots()')) console.log(`${s.id.padEnd(5)} ${s.at.toFixed(2).padStart(6)} → ${s.end.toFixed(2).padStart(6)}  (${(s.end - s.at).toFixed(2)} s)  ${s.note}`);
      console.log('captions:'); for (const c of await P.ev('OP.captions()')) console.log(`  ${c.s.toFixed(2).padStart(6)}–${c.e.toFixed(2).padEnd(6)} ${c.text}`);
      let bad = 0; for (let t = 0; t < dur; t += 0.25) { try { await P.ev(`OP.draw(${t})`); } catch (e) { bad++; console.log(`ERROR at ${t.toFixed(2)}: ${e.message.split('\n')[0]}`); } }
      if (P.logs.length) console.log(P.logs.join('\n'));
      // pacing rule: the hook (line 0) is spoken and its big moment (the silent beat after it) starts inside ~3 s
      const sh = await P.ev('OP.shots()'), l1 = sh.find((s) => s.id === 'L01'), hk = sh.find((s) => s.id === 'HOOK');
      if (l1 && sh.find((s) => s.id === 'L00')) { const sc = JSON.parse(fs.readFileSync(path.join(ROOT, 'script.json'), 'utf8')), beat = sc.lines[0].beat || 0, bang = l1.at - beat - (sc.gap ?? 0.24);
        if (bang > 3.2) console.log(`PACING WARNING: the hook line ends at ${bang.toFixed(2)} s; its big moment must land before 3 s (shorten line 0, or give it a "beat")`); }
      if (hk && hk.end - hk.at > 3.6) console.log(`PACING WARNING: the hook shot runs ${(hk.end - hk.at).toFixed(2)} s; its big moment must land before 3 s`);
      // length rule: every video is 2-3 minutes
      const lenBad = dur < 120 || dur > 180;
      if (lenBad) console.log(`LENGTH ERROR: the video runs ${dur.toFixed(1)} s; it must be 120-180 s (2-3 minutes). Fix the script (add or merge a step), never pad with beats.`);
      console.log(bad || P.logs.length || lenBad ? 'CHECK FAILED' : 'CHECK OK');
    } else if (mode === 'cues') {
      const cues = await P.ev('OP.cues()');
      fs.mkdirSync(path.join(ROOT, 'data'), { recursive: true });
      fs.writeFileSync(path.join(ROOT, 'data/cues.json'), JSON.stringify({ duration: dur, cues }, null, 1));
      console.log(`data/cues.json: ${cues.length} cues, ${dur.toFixed(2)} s`);
    } else if (mode === 'frames') {
      const dir = path.resolve(ROOT, rest[0] || 'review/frames'); fs.mkdirSync(dir, { recursive: true });
      for (const t of (rest[1] || '0').split(',').map(Number)) { fs.writeFileSync(path.join(dir, `t${t.toFixed(2)}.jpg`), jpg(await P.ev(FRAME(t, 0.92)))); }
      console.log(dir);
    } else if (mode === 'sheet') {
      const out = path.resolve(ROOT, rest[0] || 'review/all.jpg'), step = +(rest[1] || 0.5), cols = +(rest[2] || 9);
      const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fs-sheet-')); let n = 0;
      for (let t = step / 2; t < dur; t += step) fs.writeFileSync(path.join(tmp, `f${String(n++).padStart(4, '0')}.jpg`), jpg(await P.ev(FRAME(t, 0.8, true))));
      const rows = Math.ceil(n / cols); fs.mkdirSync(path.dirname(out), { recursive: true });
      const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-framerate', '1', '-i', path.join(tmp, 'f%04d.jpg'), '-vf', `scale=216:384,tile=${cols}x${rows}:padding=4:color=black`, '-frames:v', '1', '-q:v', '3', out]);
      fs.rmSync(tmp, { recursive: true, force: true });
      if (r.status) throw new Error('ffmpeg: ' + r.stderr); console.log(`${out} (${n} frames, every ${step} s)`);
    } else if (mode === 'video') {
      const out = path.resolve(ROOT, rest[0] || 'renders/video.mp4'); fs.mkdirSync(path.dirname(out), { recursive: true });
      const mix = path.join(ROOT, 'data/mix.wav'), hasMix = fs.existsSync(mix), a0 = rest[1] ? +rest[1] : 0, a1 = rest[2] ? Math.min(+rest[2], dur) : dur, n = Math.round((a1 - a0) * FPS);
      const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-',
        ...(hasMix ? ['-ss', String(a0), '-t', String(a1 - a0), '-i', mix] : ['-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo']), '-map', '0:v', '-map', '1:a',
        ...videoCodec(flags.has('--draft')), '-pix_fmt', 'yuv420p',
        '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
      const t0 = Date.now();
      for (let i = 0; i < n; i++) {
        const b = jpg(await P.ev(FRAME(a0 + i / FPS, flags.has('--draft') ? 0.8 : 0.93)));
        if (!ff.stdin.write(b)) await new Promise((r) => ff.stdin.once('drain', r));
        if (i % 150 === 0) process.stdout.write(`\r${i}/${n} frames`);
      }
      ff.stdin.end(); await new Promise((r) => ff.on('close', r));
      console.log(`\r${out} (${n} frames, ${NV ? 'NVENC on the GPU' : 'x264 on the CPU'}, ${hasMix ? 'with data/mix.wav' : 'SILENT: no data/mix.wav'}, ${((Date.now() - t0) / 1000).toFixed(0)} s)`);
    } else if (mode === 'gpu') {
      console.log('Chrome draws on:', await P.ev(`(() => { const g = document.createElement('canvas').getContext('webgl'); const e = g && g.getExtension('WEBGL_debug_renderer_info'); return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'no WebGL'; })()`));
      videoCodec(false); console.log('video encoder:', NV ? 'h264_nvenc (NVIDIA GPU)' : 'libx264 (CPU)');
    } else if (mode === 'thumb') {
      // the Shorts cover: frame at t WITHOUT subtitles, shifted down under a two-line title + hook tag + channel badge (thumb/cover.html)
      const t = +(rest[0] || 0), out = path.resolve(ROOT, rest[4] || 'renders/thumbnail.jpg'), flag = (k, d) => ([...flags].find((f) => f.startsWith(`--${k}=`)) || `--${k}=${d}`).slice(k.length + 3);
      const shift = flag('shift', 170), zoom = flag('zoom', 1), dx = flag('dx', 0);
      await P.ev('OP.noCaptions = true'); fs.mkdirSync(path.join(ROOT, 'thumb'), { recursive: true });
      fs.writeFileSync(path.join(ROOT, 'thumb/frame.jpg'), jpg(await P.ev(FRAME(t, 0.95))));
      const sc = JSON.parse(fs.readFileSync(path.join(ROOT, 'script.json'), 'utf8'));
      const CH = { ta: { name: "What's In", tag: 'தமிழ்', logo: 'assets/logo.png' }, en: { name: 'How is this', tag: '', logo: 'assets/logo-en.png' } };   // = CHANNELS in lib.js
      const b = { ...(CH[sc.lang] || CH.en), ...(sc.brand || {}) };
      const qs = new URLSearchParams({ img: 'frame.jpg', l1: rest[1] || '', l2: rest[2] || sc.title || '', tag: rest[3] || '', shift, zoom, dx, brand: b.name, btag: b.tag || '', logo: '../' + b.logo });
      const png = path.join(os.tmpdir(), `cover-${process.pid}.png`), prof = fs.mkdtempSync(path.join(os.tmpdir(), 'fs-cover-'));
      await new Promise((res) => spawn(CHROME, ['--headless=new', `--user-data-dir=${prof}`, '--hide-scrollbars', '--window-size=1080,1920', '--virtual-time-budget=5000', `--screenshot=${png}`,
        `http://127.0.0.1:${port}/thumb/cover.html?${qs}`], { stdio: 'ignore' }).on('close', res));
      fs.mkdirSync(path.dirname(out), { recursive: true });
      const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', png, '-q:v', '2', out]); fs.rmSync(png, { force: true }); fs.rmSync(prof, { recursive: true, force: true });
      if (r.status) throw new Error('ffmpeg: ' + r.stderr);
      // how it looks in the Shorts feed / search grid on a phone (~270 px wide): judge the tap-appeal on THIS, not the full size
      const small = out.replace(/\.jpe?g$/i, '') + '-phone.jpg'; spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', out, '-vf', 'scale=270:-2', '-q:v', '3', small]);
      console.log(`${out} (1080x1920 cover, frame ${t.toFixed(2)} s, zoom ${zoom}) + ${path.basename(small)} (phone-feed size)`);
    } else console.log('modes: check · cues · sheet · frames · video · thumb · gpu · preview');
  } finally { P.close(); srv.close(); }
}
