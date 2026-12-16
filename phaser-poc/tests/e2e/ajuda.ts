import { expect, type Page } from '@playwright/test';

export interface Alvo { rotulo: string; ativo: boolean; x: number; y: number; w: number; h: number }
export interface Rect { x: number; y: number; w: number; h: number }

/** abre a prova de conceito e espera o jogo ficar pronto, coletando erros do console */
export async function abrirPoc(page: Page, query = '') {
  const erros: string[] = [];
  page.on('pageerror', (e) => erros.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') erros.push(m.text()); });
  await page.goto('/' + query);
  await page.waitForFunction(() => (window as any).__poc?.debug?.pronto, null, { timeout: 30_000 });
  return erros;
}
export const alvos = (page: Page) => page.evaluate(() => (window as any).__poc.alvos() as Alvo[]);
export const estado = (page: Page) => page.evaluate(() => (window as any).__poc.estado());

/** toca num alvo do canvas com um clique de verdade (eventos de ponteiro reais) */
export async function tocar(page: Page, filtro: (a: Alvo) => boolean) {
  const a = (await alvos(page)).find(filtro);
  expect(a, 'alvo não encontrado').toBeTruthy();
  const box = (await page.locator('canvas').boundingBox())!;
  await page.mouse.click(box.x + a!.x + a!.w / 2, box.y + a!.y + a!.h / 2);
  await page.waitForTimeout(60);
}

/** retângulos das camadas do personagem em pixels CSS da página */
export async function camadasCss(page: Page) {
  const box = (await page.locator('canvas').boundingBox())!;
  return page.evaluate((b) => {
    const p = (window as any).__poc, k = p.estado().k;
    return (p.camadas() as { id: string; c: string; rect: { x: number; y: number; w: number; h: number } }[])
      .map((c) => ({ id: c.id, c: c.c, x: b.x + c.rect.x / k, y: b.y + c.rect.y / k, w: c.rect.w / k, h: c.rect.h / k }));
  }, box);
}
