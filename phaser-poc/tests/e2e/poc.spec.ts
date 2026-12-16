import { expect, test } from '@playwright/test';
import sharp from 'sharp';
import { abrirPoc, alvos, camadasCss, estado, tocar, type Alvo } from './ajuda';

test('carrega todas as imagens em WebGL, sem erros', async ({ page }) => {
  const erros = await abrirPoc(page);
  const r = await page.evaluate(() => {
    const p = (window as any).__poc, cena = p.cena;
    const keys = Object.values(p.catalogo).flatMap((g: any) => Object.values(g).flatMap((c: any) => c.items.map((i: any) => i.id))).filter((id: string) => id !== 'nenhum');
    return { erros: p.debug.errosDeCarga, renderer: p.estado().renderer, faltando: keys.filter((k: string) => !cena.textures.exists(k)) };
  });
  expect(r.erros).toEqual([]);
  expect(r.faltando).toEqual([]);
  expect(r.renderer).toBe('webgl');
  expect(erros).toEqual([]);
});

test('vestir, pintar e estampar com toques reais no canvas', async ({ page }) => {
  await abrirPoc(page);
  await tocar(page, (a) => a.rotulo.startsWith('👗'));                    // aba Vestidos
  await tocar(page, (a) => a.rotulo === 'Vestido de festa');
  let s = await estado(page);
  expect(s.look.vestido).toBe('vestido-festa');
  expect((await camadasCss(page)).map((c) => c.id)).toContain('vestido-festa');
  await tocar(page, (a) => a.rotulo === 'cor:3a86ff');
  await tocar(page, (a) => a.rotulo === 'Bolinhas');
  s = await estado(page);
  expect(s.pinturas['vestido-festa']).toEqual({ cor: 0x3a86ff, estampa: 'bolinhas' });
  // tocar no vestido de novo tira o vestido (regra do original)
  await tocar(page, (a) => a.rotulo === 'Vestido de festa');
  expect((await estado(page)).look.vestido).toBeNull();
});

test('pintura individual: só a peça escolhida muda de cor', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 900 });
  await abrirPoc(page);
  const box = (await page.locator('canvas').boundingBox())!;
  const centro = async (id: string) => {
    const c = (await camadasCss(page)).find((x) => x.id === id)!;
    const clip = { x: c.x + c.w * 0.35, y: c.y + c.h * 0.45, width: c.w * 0.3, height: c.h * 0.15 };
    const { data, info } = await sharp(await page.screenshot({ clip })).raw().toBuffer({ resolveWithObject: true });
    const m = [0, 0, 0];
    for (let i = 0; i < data.length; i += info.channels) { m[0] += data[i]; m[1] += data[i + 1]; m[2] += data[i + 2]; }
    return m.map((v) => v / (data.length / info.channels));
  };
  void box;
  const saiaAntes = await centro('saia-jeans');
  await page.evaluate(() => (window as any).__poc.pintar('sueter-creme', 0x3a86ff));
  await page.waitForTimeout(100);
  const [r, , b] = await centro('sueter-creme');
  expect(b - r).toBeGreaterThan(60);                       // suéter ficou azul
  const saiaDepois = await centro('saia-jeans');
  saiaDepois.forEach((v, i) => expect(Math.abs(v - saiaAntes[i])).toBeLessThan(3));  // saia não mudou
});

test('máscara precisa: a estampa só aparece dentro do formato da peça', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 900 });
  await abrirPoc(page);
  const pecas = ['sueter-creme', 'saia-jeans'];
  for (const id of pecas) {
    await page.evaluate((i) => (window as any).__poc.pintar(i, 0xff6b8b, 'nenhuma'), id);
    await page.waitForTimeout(80);
    const c = (await camadasCss(page)).find((x) => x.id === id)!;
    const clip = { x: Math.floor(c.x), y: Math.floor(c.y), width: Math.ceil(c.w), height: Math.ceil(c.h) };
    const lisa = await sharp(await page.screenshot({ clip })).raw().toBuffer({ resolveWithObject: true });
    await page.evaluate((i) => (window as any).__poc.pintar(i, 0xff6b8b, 'bolinhas'), id);
    await page.waitForTimeout(80);
    const comEstampa = await sharp(await page.screenshot({ clip })).raw().toBuffer();
    // alfa da peça, redimensionado para o mesmo recorte (a mesma imagem que o jogo usa como máscara)
    const W = lisa.info.width, H = lisa.info.height, ch = lisa.info.channels;   // em pixels do aparelho (celular = 2,6x)
    const alfa = await sharp(`public/assets/desfile/${id}.webp`).ensureAlpha().extractChannel('alpha')
      .resize(W, H, { fit: 'fill' }).raw().toBuffer();
    let mudou = 0, fora = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = (y * W + x) * ch;
      const d = Math.abs(lisa.data[i] - comEstampa[i]) + Math.abs(lisa.data[i + 1] - comEstampa[i + 1]) + Math.abs(lisa.data[i + 2] - comEstampa[i + 2]);
      if (d < 30) continue;
      mudou++;
      let dentro = false;   // tolerância de 1 px CSS na borda (suavização)
      const t = Math.ceil(W / clip.width);
      for (let dy = -t; dy <= t && !dentro; dy++) for (let dx = -t; dx <= t; dx++) {
        const xx = Math.min(W - 1, Math.max(0, x + dx)), yy = Math.min(H - 1, Math.max(0, y + dy));
        if (alfa[yy * W + xx] > 0) { dentro = true; break; }
      }
      if (!dentro) fora++;
    }
    expect(mudou, `${id}: a estampa foi desenhada`).toBeGreaterThan(W * H * 0.03);
    expect(fora / mudou, `${id}: pixels de estampa fora da peça`).toBeLessThan(0.002);
  }
});

const TELAS = [
  { nome: 'celular pequeno', w: 375, h: 667 },
  { nome: 'celular grande', w: 412, h: 915 },
  { nome: 'tablet deitado', w: 1024, h: 768 },
  { nome: 'notebook', w: 1366, h: 768 },
  { nome: 'monitor full HD', w: 1920, h: 1080 },
];
for (const t of TELAS) {
  test(`responsivo: ${t.nome} ${t.w}x${t.h}`, async ({ page }) => {
    await page.setViewportSize({ width: t.w, height: t.h });
    const erros = await abrirPoc(page);
    const lista = await alvos(page);
    const box = (await page.locator('canvas').boundingBox())!;
    for (const a of lista) {     // nada tocável fora da tela
      expect(box.x + a.x, a.rotulo).toBeGreaterThanOrEqual(-1);
      expect(box.y + a.y, a.rotulo).toBeGreaterThanOrEqual(-1);
      expect(box.x + a.x + a.w, a.rotulo).toBeLessThanOrEqual(t.w + 1);
      expect(box.y + a.y + a.h, a.rotulo).toBeLessThanOrEqual(t.h + 1);
    }
    const sobrepoe = (a: Alvo, b: Alvo) => Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > 2 && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 2;
    for (let i = 0; i < lista.length; i++) for (let j = i + 1; j < lista.length; j++)
      expect(sobrepoe(lista[i], lista[j]), `${lista[i].rotulo} x ${lista[j].rotulo}`).toBe(false);
    // personagem inteiro visível, acima do painel
    const s = await estado(page);
    const base = (await camadasCss(page)).find((c) => c.c === 'base')!;
    const painelY = box.y + s.layout.painel.y / s.k, painelX = box.x + s.layout.painel.x / s.k;
    expect(base.y).toBeGreaterThanOrEqual(box.y + s.layout.palco.y / s.k - 1);
    if (s.layout.modo === 'retrato') expect(base.y + base.h).toBeLessThanOrEqual(painelY + 1);
    else expect(base.x + base.w).toBeLessThanOrEqual(painelX + 1);
    expect(base.h).toBeGreaterThan(t.h * 0.3);
    expect(erros).toEqual([]);
  });
}

test('girar a tela (paisagem -> retrato) refaz o layout sem erros', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  const erros = await abrirPoc(page);
  expect((await estado(page)).layout.modo).toBe('paisagem');
  await page.setViewportSize({ width: 412, height: 915 });
  await page.waitForTimeout(400);
  expect((await estado(page)).layout.modo).toBe('retrato');
  const box = (await page.locator('canvas').boundingBox())!;
  for (const a of await alvos(page)) expect(box.x + a.x + a.w).toBeLessThanOrEqual(413);
  expect(erros).toEqual([]);
});

test('sem WebGL (?canvas): abre sem erros e a peça pintada mantém a cor original', async ({ page }) => {
  const erros = await abrirPoc(page, '?canvas');
  expect((await estado(page)).renderer).toBe('canvas');
  await page.evaluate(() => (window as any).__poc.pintar('sueter-creme', 0x3a86ff, 'estrelas'));
  const c = (await page.evaluate(() => (window as any).__poc.camadas())).find((x: any) => x.id === 'sueter-creme');
  expect(c.textura).toBe('sueter-creme');     // usa a textura original, não a versão em cinza
  expect(erros).toEqual([]);
});
