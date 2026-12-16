// Gera imagens lado a lado (original x Phaser) com o mesmo look e o mesmo tamanho de tela.
// Pré-requisito: preview (4173) e servidor estático do original (4174) rodando.
import { chromium } from 'playwright';
import sharp from 'sharp';

const b = await chromium.launch();
const LOOK = { genero: 'menina', blusa: 'camiseta-rosa', baixo: 'saia-rodada', vestido: null, sapato: 'sapatilha', acessorio: 'laco', cenario: 'festa' };
async function par(nome, viewport) {
  const o = await b.newPage({ viewport, deviceScaleFactor: 1 });
  await o.goto('http://localhost:4174/desfile-de-moda.html');
  await o.evaluate(async (l) => { Object.assign(eval('look'), l); eval('render()'); eval('renderGrid()'); await Promise.all([...document.images].map((i) => i.decode().catch(() => {}))); }, LOOK);
  const a = await o.screenshot();
  const p = await b.newPage({ viewport, deviceScaleFactor: 1 });
  await p.goto('http://localhost:4173/?dpr=1');
  await p.waitForFunction(() => window.__poc?.debug?.pronto);
  await p.evaluate((l) => window.__poc.definirLook(l), LOOK);
  await p.waitForTimeout(300);
  const c = await p.screenshot();
  const w = viewport.width, h = viewport.height, gap = 16;
  await sharp({ create: { width: w * 2 + gap, height: h, channels: 4, background: '#ffffff' } })
    .composite([{ input: a, left: 0, top: 0 }, { input: c, left: w + gap, top: 0 }]).png({ compressionLevel: 9 }).toFile(`docs/evidencias/${nome}.png`);
  await o.close(); await p.close();
}
await par('comparacao-celular', { width: 390, height: 844 });
await par('comparacao-computador', { width: 1366, height: 768 });
const d = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
await d.goto('http://localhost:4173/?dpr=1&debug');
await d.waitForFunction(() => window.__poc?.debug?.pronto);
await d.evaluate(() => { window.__poc.pintar('sueter-creme', 0x3a86ff, 'estrelas'); window.__poc.pintar('saia-jeans', 0xff6b8b, 'bolinhas'); });
await d.waitForTimeout(300);
await d.screenshot({ path: 'docs/evidencias/debug-ancoras-e-mascaras.png' });
await b.close();
console.log('ok');
