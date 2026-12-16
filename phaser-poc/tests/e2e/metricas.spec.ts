import { test } from '@playwright/test';
import { writeFileSync, mkdirSync, existsSync, readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';

// Mede o jogo original e a prova de conceito nas mesmas condições (cache vazio, mesmo navegador).
// Grava docs/evidencias/metricas.json. Não reprova nada: é evidência para o relatório.
const ARQ = 'docs/evidencias/metricas.json';   // fora de test-results, que o Playwright limpa a cada execução

async function medir(page: Page, url: string, tipo: 'original' | 'poc') {
  const t0 = Date.now();
  await page.goto(url);
  if (tipo === 'poc') await page.waitForFunction(() => (window as any).__poc?.debug?.pronto, null, { timeout: 60_000 });
  else await page.waitForFunction(() => [...document.images].every((i) => i.complete), null, { timeout: 60_000 });
  const pronto = await page.evaluate((t) => (t === 'poc' ? (window as any).__poc.debug.prontoEm : performance.now()), tipo);
  const rede = await page.evaluate(() => {
    const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
    const res = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
    return { requisicoes: res.length + 1, bytes: nav.transferSize + res.reduce((s, r) => s + r.transferSize, 0) };
  });
  // custo de trocar de roupa: 40 trocas seguidas, cada uma esperando o próximo quadro desenhado
  const troca = await page.evaluate(async (t) => {
    const w = window as any;
    const looks = ['camiseta-rosa', 'moletom-lilas', 'regata-amarela', 'blusa-brilho'];
    const aplicar = (i: number) => (t === 'poc' ? w.__poc.definirLook({ blusa: looks[i % 4], vestido: null }) : (Object.assign(eval('look'), { blusa: looks[i % 4], vestido: null }), eval('render()')));
    const quadro = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const ini = performance.now();
    for (let i = 0; i < 40; i++) { aplicar(i); await quadro(); }
    return (performance.now() - ini) / 40;
  }, tipo);
  // quadros por segundo com o personagem sendo trocado a cada 100 ms durante 3 s
  const fps = await page.evaluate(async (t) => {
    const w = window as any;
    let quadros = 0, rodando = true;
    const conta = () => { quadros++; if (rodando) requestAnimationFrame(conta); };
    requestAnimationFrame(conta);
    const id = setInterval(() => (t === 'poc' ? w.__poc.cena.acao?.call(w.__poc.cena, w.__poc.estado().look) : eval('render()')), 100);
    await new Promise((r) => setTimeout(r, 3000));
    rodando = false; clearInterval(id);
    return quadros / 3;
  }, tipo);
  // quadros por segundo PARADO (sem trocar nada): isola o custo de desenhar do custo de reconstruir
  const fpsParado = await page.evaluate(async () => {
    let q = 0, rodando = true;
    const conta = () => { q++; if (rodando) requestAnimationFrame(conta); };
    requestAnimationFrame(conta);
    await new Promise((r) => setTimeout(r, 2000));
    rodando = false;
    return q / 2;
  });
  const gpu = await page.evaluate(() => {
    const gl = document.createElement('canvas').getContext('webgl');
    const ext = gl?.getExtension('WEBGL_debug_renderer_info');
    return ext ? String(gl!.getParameter(ext.UNMASKED_RENDERER_WEBGL)).slice(0, 40) : 'desconhecida';
  });
  const memoria = await page.evaluate(() => Math.round(((performance as any).memory?.usedJSHeapSize ?? 0) / 1048576));
  return { tipo, prontoMs: Math.round(pronto), totalMs: Date.now() - t0, ...rede, kb: Math.round(rede.bytes / 1024), trocaMs: +troca.toFixed(1), fps: Math.round(fps), fpsParado: Math.round(fpsParado), memoriaMB: memoria, gpu };
}

test('métricas: original x Phaser (mesmas condições)', async ({ browser }, info) => {
  test.setTimeout(240_000);
  const resultados: unknown[] = [];
  for (const cpu of [1, 4]) {
    for (const [tipo, url] of [['original', 'http://localhost:4174/desfile-de-moda.html'], ['poc', 'http://localhost:4173/'], ['poc', 'http://localhost:4173/?dpr=1']] as const) {
      const ctx = await browser.newContext(info.project.use);
      const page = await ctx.newPage();
      if (cpu > 1) { const cdp = await ctx.newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu }); }
      resultados.push({ projeto: info.project.name, cpuMaisLenta: `${cpu}x`, ...(await medir(page, url, tipo)), url: url.replace(/http:\/\/localhost:\d+\//, '/') });
      await ctx.close();
    }
  }
  mkdirSync('docs/evidencias', { recursive: true });
  const antigos = existsSync(ARQ) ? JSON.parse(readFileSync(ARQ, 'utf8')).filter((r: any) => r.projeto !== info.project.name) : [];
  writeFileSync(ARQ, JSON.stringify([...antigos, ...resultados], null, 2));
  console.table(resultados);
});
