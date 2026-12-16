import { describe, expect, it } from 'vitest';
import { CATALOG, type Genero } from '../../src/data/catalog';
import { ANCORAS } from '../../src/data/anchors';
import { ASSETS, info } from '../../src/data/assets';
import { chaveAncora, retanguloCamada, retanguloPersonagem } from '../../src/systems/placement';
import { calcularLayout } from '../../src/systems/layout';

describe('âncoras e assets', () => {
  it('toda peça do catálogo tem âncora e imagem no manifesto', () => {
    for (const g of ['menina', 'menino'] as Genero[])
      for (const grupo of Object.values(CATALOG[g]))
        for (const item of grupo!.items) {
          if (item.id === 'nenhum') continue;
          expect(ANCORAS[g][chaveAncora(item)], item.id).toBeDefined();
          expect(() => info(item.id), item.id).not.toThrow();
        }
  });
  it('manifesto: personagens e peças têm transparência', () => {
    for (const a of ASSETS) if (a.tipo !== 'cenario') expect(a.alfa, a.key).toBe(true);
  });
});

describe('posicionamento', () => {
  const palco = { x: 0, y: 100, w: 400, h: 600 };
  it('personagem ocupa 95% da altura do palco, centralizado e encostado embaixo', () => {
    const r = retanguloPersonagem('menina', palco);
    expect(r.h).toBeCloseTo(570);
    expect(r.x + r.w / 2).toBeCloseTo(200);
    expect(r.y + r.h).toBeCloseTo(100 + 600 * 0.985);
  });
  it('palco estreito limita pela largura', () => {
    const r = retanguloPersonagem('menina', { x: 0, y: 0, w: 200, h: 900 });
    expect(r.w).toBeCloseTo(180);
  });
  it('camada segue a âncora: largura relativa e proporção da imagem preservada', () => {
    const pers = { x: 100, y: 0, w: 200, h: 400 };
    const item = CATALOG.menina.blusa!.items[0];
    const r = retanguloCamada('menina', item, pers, 340, 249);
    expect(r.w).toBeCloseTo(200 * 0.7);
    expect(r.h / r.w).toBeCloseTo(249 / 340);
    expect(r.x + r.w / 2).toBeCloseTo(200);
    expect(r.y).toBeCloseTo(400 * 0.265);
  });
  it('acessório de lado usa centro em 76% da largura', () => {
    const mochila = CATALOG.menina.acessorio!.items.find((i) => i.id === 'mochila-vermelha')!;
    const r = retanguloCamada('menina', mochila, { x: 0, y: 0, w: 100, h: 200 }, 288, 266);
    expect(r.x + r.w / 2).toBeCloseTo(76);
  });
});

describe('layout responsivo', () => {
  it.each([[390, 844], [375, 667], [412, 915]])('celular %ix%i em retrato, sem sobreposição', (w, h) => {
    const L = calcularLayout(w, h);
    expect(L.modo).toBe('retrato');
    expect(L.palco.y + L.palco.h).toBeLessThanOrEqual(L.painel.y);
    expect(L.painel.y + L.painel.h).toBe(h);
    expect(L.palco.h).toBeGreaterThan(h * 0.35);
  });
  it.each([[1366, 768], [1920, 1080], [1024, 768]])('tela %ix%i em paisagem, painel à direita', (w, h) => {
    const L = calcularLayout(w, h);
    expect(L.modo).toBe('paisagem');
    expect(L.palco.x + L.palco.w).toBe(L.painel.x);
    expect(L.painel.x + L.painel.w).toBe(w);
  });
});
