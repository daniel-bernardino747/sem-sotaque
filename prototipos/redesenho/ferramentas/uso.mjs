// Uses the main prototype like a person would, on a phone-sized screen.
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const [, , SITE, OUT] = process.argv;
const servidor = spawn('python', ['-I', '-m', 'http.server', '3011', '--bind', '127.0.0.1', '--directory', SITE], { stdio: 'ignore' });
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--remote-debugging-port=9334', `--user-data-dir=${mkdtempSync(path.join(tmpdir(), 'cdp-'))}`, '--no-first-run', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
let falhas = 0;
const conferir = (nome, ok, extra = '') => { if (!ok) falhas += 1; console.log(`${ok ? 'ok  ' : 'FAIL'} ${nome}${ok ? '' : '  ' + extra}`); };

try {
  let alvo;
  for (let i = 0; i < 40 && !alvo; i++) { await dormir(250); try { alvo = (await (await fetch('http://127.0.0.1:9334/json')).json()).find((t) => t.type === 'page'); } catch {} }
  const ws = new WebSocket(alvo.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let id = 0; const erros = []; const espera = new Map();
  ws.onmessage = ({ data }) => {
    const m = JSON.parse(data);
    if (m.id) { espera.get(m.id)?.(m.result ?? m.error); espera.delete(m.id); return; }
    if (m.method === 'Runtime.exceptionThrown') erros.push(m.params.exceptionDetails.exception?.description?.slice(0, 200));
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') erros.push(m.params.args.map((a) => a.value ?? a.description).join(' ').slice(0, 200));
  };
  const cdp = (method, params = {}) => new Promise((r) => { espera.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
  const js = async (expression) => (await cdp('Runtime.evaluate', { expression, returnByValue: true })).result?.value;
  const texto = () => js("document.querySelector('.app').innerText");
  // The nth visible button whose text is, or starts with, `rotulo`.
  const tocar = async (rotulo, n = 0) => {
    const ok = await js(`(() => { const b = [...document.querySelectorAll('button')].filter((e) => e.offsetParent && (e.innerText.trim() === ${JSON.stringify(rotulo)} || e.innerText.trim().replace(/\\s+/g, ' ').includes(${JSON.stringify(rotulo)}))); b.sort((x, y) => Number(y.innerText.trim() === ${JSON.stringify(rotulo)}) - Number(x.innerText.trim() === ${JSON.stringify(rotulo)})); if (!b[${n}]) return false; b[${n}].click(); return true; })()`);
    if (!ok) conferir(`button "${rotulo}" exists`, false);
    await dormir(350);
  };
  const tem = async (nome, ...trechos) => { const t = await texto(); const falta = trechos.filter((x) => !t.includes(x)); conferir(nome, !falta.length, 'missing: ' + falta.join(' | ')); };
  const naoTem = async (nome, trecho) => conferir(nome, !(await texto()).includes(trecho), 'found: ' + trecho);
  const foto = async (nome) => writeFileSync(path.join(OUT, nome + '.jpg'), Buffer.from((await cdp('Page.captureScreenshot', { format: 'jpeg', quality: 82 })).data, 'base64'));

  await cdp('Runtime.enable'); await cdp('Page.enable');
  await cdp('Emulation.setDeviceMetricsOverride', { width: 360, height: 780, deviceScaleFactor: 1, mobile: true });
  await cdp('Page.navigate', { url: 'http://127.0.0.1:3011/Main.dc.html' });
  await dormir(2600);

  await tocar('Currículo');
  await tem('menu opens the career', 'Sua carreira', 'Fintech Maracatu', 'pulada');
  await tocar('Fintech Maracatu');
  const exp = await texto();
  conferir('strongest first, fixed numbers', exp.indexOf('Conciliação de boletos') < exp.indexOf('Fraude no Pix') && exp.indexOf('Fraude no Pix') < exp.indexOf('Mentoria'));
  await tem('a story with no bullet says so', 'Ainda sem bullet');
  await tocar('Conciliação de boletos');
  await tem('a line opens its trip', 'Como era', 'O que você fez', 'O que mudou', 'Como você sabe', '4 de 4 paradas contadas', 'Mais contexto');
  await tocar('Pedir para usar');
  await tem('asking for a point shows 1 request', '1 pedido para a próxima versão.', 'Gerar de novo', 'Tirar o pedido');
  conferir('one "Gerar de novo" only', ((await texto()).match(/Gerar de novo/g) || []).length === 1);
  await tocar('Pedir para usar');
  await tem('a second one adds up', '2 pedidos para a próxima versão.');
  await tocar('Tirar o pedido');
  await tem('a request can be taken back', '1 pedido para a próxima versão.');

  await tocar('Fintech Maracatu');
  await tocar('Mentoria');
  await tem('what is missing is under construction', '1 de 4 paradas contadas', 'Em obras');
  await tocar('Responder', 1);
  await tem('"Responder" opens that question', 'O que você fazia com eles no dia a dia?', 'Mentored 2 junior developers', 'Voltar para o currículo');
  await foto('uso-conversa');
  await tocar('Voltar para o currículo');
  await tem('back to the same story, requests kept', '1 de 4 paradas contadas', 'Você me contou coisas novas', '1 pedido para a próxima versão.');
  await foto('uso-volta');

  await tocar('Fintech Maracatu');
  await tocar('Fraude no Pix');
  await tocar('Pedir um bullet');
  await tem('a bullet can be asked for', '2 pedidos para a próxima versão.', 'Tirar o pedido');
  await naoTem('its points are not asked for one by one', 'Pedir para usar');
  await tocar('Carreira');
  await tocar('Agência Frevo Digital');
  await tem('a skipped experience explains itself', 'Você pulou esta experiência', 'Contar algo sobre ela');
  await tocar('Currículo');
  await tem('the menu goes back to the career', 'Sua carreira');

  await tocar('Conta');
  await tocar('EN');
  await tocar('Résumé');
  await tocar('Fintech Maracatu');
  await tocar('Conciliação de boletos');
  await tem('English interface, Portuguese material', 'How it was', 'What changed', '4 of 4 stops covered', 'O serviço antigo era em PHP', '2 requests for the next version.');
  await naoTem('no Portuguese interface left', 'Alterar');

  // Keyboard: the first Tab stops show a focus ring.
  await cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
  await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
  await dormir(150);
  conferir('keyboard focus is visible', await js("(() => { const e = document.activeElement; return e !== document.body && getComputedStyle(e).outlineStyle === 'solid' && parseFloat(getComputedStyle(e).outlineWidth) >= 2; })()"));
  conferir('no errors', !erros.length, erros.join(' / '));
  console.log(falhas ? `\n${falhas} FAILED` : '\nall passed');
  ws.close();
} finally {
  chrome.kill();
  servidor.kill();
}
