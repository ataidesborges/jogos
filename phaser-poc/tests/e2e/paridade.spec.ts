import { expect, test } from '@playwright/test';
import { abrirPoc, camadasCss } from './ajuda';

// Compara a posição de cada peça na prova de conceito com o jogo ORIGINAL aberto no mesmo navegador.
// Medidas normalizadas pelo retângulo do personagem: independe do tamanho da tela.
const LOOKS = [
  { genero: 'menina', blusa: 'sueter-creme', baixo: 'saia-jeans', vestido: null, sapato: 'tenis-vermelho', acessorio: 'bolsa-lilas' },
  { genero: 'menina', blusa: 'sueter-creme', baixo: 'saia-jeans', vestido: 'vestido-festa', sapato: 'sapatilha', acessorio: 'oculos' },
  { genero: 'menina', blusa: 'camiseta-rosa', baixo: 'jeans', vestido: null, sapato: 'galocha', acessorio: 'mochila-vermelha' },
  { genero: 'menina', blusa: 'regata-amarela', baixo: 'shorts-laranja', vestido: null, sapato: 'sandalia-azul', acessorio: 'cachecol' },
  { genero: 'menina', blusa: 'blusa-brilho', baixo: 'saia-rodada', vestido: null, sapato: 'bota-marrom', acessorio: 'laco' },
  { genero: 'menino', blusa: 'b-camiseta-azul', baixo: 'b-bermuda', vestido: null, sapato: 'tenis-azul', acessorio: 'bone-verde' },
  { genero: 'menino', blusa: 'b-moletom-vermelho', baixo: 'legging', vestido: null, sapato: 'bota-marrom', acessorio: 'mochila-azul' },
];
type N = { id: string; x: number; y: number; w: number; h: number };

test('cada peça fica no mesmo lugar que no jogo original (tolerância 0,5%)', async ({ page, browser }) => {
  await abrirPoc(page);
  const orig = await browser.newPage({ viewport: page.viewportSize()! });
  await orig.goto('http://localhost:4174/desfile-de-moda.html');
  for (const look of LOOKS) {
    const o: N[] = await orig.evaluate(async (l) => {
      const w = window as any;
      // eslint-disable-next-line no-eval
      const imgs = eval('A'), lk = eval('look');
      Object.assign(lk, l); eval('render()');
      const lista = [...document.querySelectorAll('#charwrap img')] as HTMLImageElement[];
      await Promise.all(lista.map((i) => i.decode().catch(() => {})));   // espera as imagens novas terem tamanho
      const cw = document.getElementById('charwrap')!.getBoundingClientRect();
      return [...document.querySelectorAll('#charwrap img:not(.base)')].map((img) => {
        const r = img.getBoundingClientRect();
        const id = Object.keys(imgs).find((k) => imgs[k] === (img as HTMLImageElement).src)!;
        return { id, x: (r.left - cw.left) / cw.width, y: (r.top - cw.top) / cw.height, w: r.width / cw.width, h: r.height / cw.height };
      });
      void w;
    }, look);
    await page.evaluate((l) => (window as any).__poc.definirLook(l), look);
    const cs = await camadasCss(page);
    const base = cs.find((c) => c.c === 'base')!;
    const p: N[] = cs.filter((c) => c.c !== 'base').map((c) => ({ id: c.id, x: (c.x - base.x) / base.w, y: (c.y - base.y) / base.h, w: c.w / base.w, h: c.h / base.h }));
    expect(p.map((c) => c.id).sort(), `${look.genero}/${look.blusa}`).toEqual(o.map((c) => c.id).sort());
    for (const a of o) {
      const b = p.find((c) => c.id === a.id)!;
      for (const k of ['x', 'y', 'w', 'h'] as const) expect(Math.abs(a[k] - b[k]), `${a.id}.${k}`).toBeLessThan(0.005);
    }
  }
  await orig.close();
});
