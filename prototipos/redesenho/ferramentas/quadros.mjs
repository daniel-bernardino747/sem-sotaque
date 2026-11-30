// Opens the prototype's boards, each at its own width, in a throwaway headless
// Chrome, and reports errors, sideways scroll, clipped text and small targets.
// node quadros.mjs <site dir with project files> <out dir> <board,board…|page:id>
import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const [, , SITE, OUT, QUAIS] = process.argv;
const BASE = 'http://127.0.0.1:3011/';
mkdirSync(OUT, { recursive: true });
const indice = JSON.parse(readFileSync(path.join(SITE, 'canvas.json'), 'utf8'));
const nomes = QUAIS.startsWith('page:')
  ? indice.order.filter((n) => indice.boards[n].page === QUAIS.slice(5))
  : QUAIS.split(',').map((n) => `${n}.dc.html`);

const servidor = spawn('python', ['-I', '-m', 'http.server', '3011', '--bind', '127.0.0.1', '--directory', SITE], { stdio: 'ignore' });
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', [
  '--headless=new', '--remote-debugging-port=9334', `--user-data-dir=${mkdtempSync(path.join(tmpdir(), 'cdp-'))}`,
  '--no-first-run', '--hide-scrollbars', 'about:blank',
], { stdio: 'ignore' });
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

// Runs in the page.
const medir = `(() => {
  const visivel = (e) => { const r = e.getBoundingClientRect(); const c = getComputedStyle(e); return r.width > 1 && r.height > 1 && c.visibility !== 'hidden' && c.display !== 'none' && !e.closest('.so-leitor'); };
  const nome = (e) => (e.getAttribute('aria-label') || e.textContent || e.className || e.tagName).trim().replace(/\\s+/g, ' ').slice(0, 40);
  const largura = document.documentElement.clientWidth;
  const app = document.querySelector('.app');
  const pequenos = [...document.querySelectorAll('button, a[href], summary, textarea')].filter(visivel)
    .filter((e) => !e.closest('.faixa-troca') && getComputedStyle(e).display !== 'inline')
    .map((e) => [nome(e), e.getBoundingClientRect()]).filter(([, r]) => r.height < 43.5 || r.width < 43.5)
    .map(([n, r]) => n + ' ' + Math.round(r.width) + 'x' + Math.round(r.height));
  const saindo = [...document.querySelectorAll('.app *')].filter(visivel).filter((e) => !e.closest('svg'))
    .filter((e) => { const r = e.getBoundingClientRect(); return r.right > largura + 1 || r.left < -1; }).map(nome);
  const cortados = [...document.querySelectorAll('.app button, .app p, .app h1, .app h2, .app h3, .app span, .app small, .app b')].filter(visivel)
    .filter((e) => e.scrollWidth > e.clientWidth + 1 && e.clientWidth > 0 && getComputedStyle(e).display !== 'inline' && !e.querySelector('.so-leitor')).map((e) => nome(e) + ' ' + e.scrollWidth + '>' + e.clientWidth);
  // The ink of neighbouring point names must not touch, and no name may break inside a word.
  const tinta = (e) => { const g = document.createRange(); g.selectNodeContents(e); return [...g.getClientRects()]; };
  const nomesDePontos = [...document.querySelectorAll('.cv-rotulo')].filter(visivel);
  nomesDePontos.forEach((a, i) => {
    const b = nomesDePontos[i + 1];
    if (b && a.closest('.cv-trilho') === b.closest('.cv-trilho') && tinta(a).some((x) => tinta(b).some((y) => x.right > y.left - 2 && x.left < y.right + 2 && x.top < y.bottom && y.top < x.bottom))) cortados.push('TOUCHING ' + nome(a) + ' | ' + nome(b));
    const palavras = a.textContent.split(/\\s+/);
    const medidor = document.createElement('span'); medidor.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;font:' + getComputedStyle(a).font; document.body.append(medidor);
    palavras.forEach((p) => { medidor.textContent = p; if (medidor.getBoundingClientRect().width > a.parentElement.clientWidth - 4 + 0.5) cortados.push('BROKEN WORD ' + p); });
    medidor.remove();
  });
  const vazados =/\\{\\{|undefined|\\[object/.test(document.body.innerText);
  return { tem: Boolean(app), alto: document.documentElement.scrollHeight, lado: document.documentElement.scrollWidth > largura + 1, pequenos: [...new Set(pequenos)].slice(0, 8), saindo: [...new Set(saindo)].slice(0, 5), cortados: [...new Set(cortados)].slice(0, 8), vazados };
})()`;

try {
  let alvo;
  for (let i = 0; i < 40 && !alvo; i++) {
    await dormir(250);
    try { alvo = (await (await fetch('http://127.0.0.1:9334/json')).json()).find((t) => t.type === 'page'); } catch {}
  }
  const ws = new WebSocket(alvo.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let id = 0;
  let erros = [];
  const espera = new Map();
  ws.onmessage = ({ data }) => {
    const m = JSON.parse(data);
    if (m.id) { espera.get(m.id)?.(m.result ?? m.error); espera.delete(m.id); return; }
    if (m.method === 'Runtime.exceptionThrown') erros.push(m.params.exceptionDetails.exception?.description?.slice(0, 220));
    if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(m.params.type)) erros.push(m.params.args.map((a) => a.value ?? a.description).join(' ').slice(0, 220));
    if (m.method === 'Network.responseReceived' && m.params.response.status >= 400 && !m.params.response.url.endsWith('favicon.ico')) erros.push(`${m.params.response.status} ${m.params.response.url}`);
  };
  const cdp = (method, params = {}) => new Promise((r) => { espera.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
  await cdp('Runtime.enable'); await cdp('Page.enable'); await cdp('Network.enable');
  await cdp('Network.setCacheDisabled', { cacheDisabled: true });

  for (const n of nomes) {
    const { w, h } = indice.boards[n];
    erros = [];
    await cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 600 });
    await cdp('Page.navigate', { url: BASE + n });
    await dormir(2600);
    const r = (await cdp('Runtime.evaluate', { expression: medir, returnByValue: true })).result?.value ?? { tem: false };
    const { data } = await cdp('Page.captureScreenshot', { format: 'jpeg', quality: 82, captureBeyondViewport: true, clip: { x: 0, y: 0, width: w, height: Math.min(Math.max(r.alto || h, 300), 3000), scale: 1 } });
    writeFileSync(path.join(OUT, n.replace('.dc.html', '.jpg')), Buffer.from(data, 'base64'));
    const avisos = [];
    if (!r.tem) avisos.push('DID NOT RENDER');
    if (r.vazados) avisos.push('LEAKED TEMPLATE TEXT');
    if (r.lado) avisos.push('SIDEWAYS SCROLL');
    if (r.saindo?.length) avisos.push('outside: ' + r.saindo.join(' / '));
    if (r.cortados?.length) avisos.push('clipped: ' + r.cortados.join(' / '));
    if (r.pequenos?.length) avisos.push('small: ' + r.pequenos.join(' / '));
    if (erros.length) avisos.push('errors: ' + [...new Set(erros)].slice(0, 3).join(' / '));
    console.log(`${n.replace('.dc.html', '').padEnd(18)} ${w}x${h} content ${r.alto}${r.alto > h + 2 ? ' (taller than the board)' : ''}  ${avisos.length ? avisos.join('\n      ') : 'ok'}`);
  }
  ws.close();
} finally {
  chrome.kill();
  servidor.kill();
}
