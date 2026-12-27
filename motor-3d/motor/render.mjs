// Motor de render quadro a quadro.
// Uso:
//   node motor/render.mjs <cena.html relativo à raiz> <pasta_saida> --w 1080 --h 1920 --fps 30 [--de 0 --ate N] [--tempos 1.2,3.5]
// Sem --tempos: renderiza os quadros [de, ate) e pula os PNG que já existem (retomada).
// Com --tempos: fotos rápidas nos instantes pedidos (segundos), nome foto_<t>.png.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const cena = args[0];
const saida = path.resolve(args[1]);
const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 ? args[i + 1] : d; };
const W = +opt('w', 1080), H = +opt('h', 1920), FPS = +opt('fps', 30);
const tempos = opt('tempos', null);

const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.css': 'text/css', '.woff2': 'font/woff2', '.ttf': 'font/ttf' };
const srv = http.createServer((req, res) => {
  const p = path.join(RAIZ, decodeURIComponent(req.url.split('?')[0]));
  if (!p.startsWith(RAIZ) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TIPOS[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const porta = srv.address().port;
fs.mkdirSync(saida, { recursive: true });

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
page.on('console', m => { if (m.type() === 'error') console.error('[pagina]', m.text()); });
page.on('pageerror', e => console.error('[pagina]', e.message));
await page.goto(`http://127.0.0.1:${porta}/${cena}?w=${W}&h=${H}`);
await page.waitForFunction(() => window.__pronto === true, null, { timeout: 120000 });
const dur = await page.evaluate(() => window.__duracao);
// A cena pode publicar a lista de efeitos sonoros (window.__sons = [{t, id, db}]): grava ao lado da saída.
const sons = await page.evaluate(() => window.__sons || null);
if (sons) fs.writeFileSync(path.join(saida, '..', 'sons_eventos.json'), JSON.stringify(sons, null, 1));

async function foto(t, arq) {
  await page.evaluate(t => window.__setT(t), t);
  await page.screenshot({ path: arq, type: 'png' });
}

const t0 = Date.now();
if (tempos) {
  for (const t of tempos.split(',').map(Number)) {
    await foto(t, path.join(saida, `foto_${t.toFixed(2)}.png`));
    console.log('foto', t);
  }
} else {
  const total = Math.ceil(dur * FPS);
  const de = +opt('de', 0), ate = Math.min(+opt('ate', total), total);
  let feitos = 0;
  for (let f = de; f < ate; f++) {
    const arq = path.join(saida, `q_${String(f).padStart(5, '0')}.png`);
    if (fs.existsSync(arq) && fs.statSync(arq).size > 0) continue;
    await foto(f / FPS, arq);
    feitos++;
    if (feitos % 30 === 0) console.log(`quadro ${f + 1}/${ate}  ${((Date.now() - t0) / 1000 / feitos).toFixed(2)} s/quadro`);
  }
  console.log(`fim: ${feitos} quadros em ${((Date.now() - t0) / 1000).toFixed(0)} s`);
}
await browser.close();
srv.close();
