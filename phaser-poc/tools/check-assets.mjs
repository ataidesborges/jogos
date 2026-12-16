// Inspeção e validação dos assets. Sai com código 1 se houver erro (pode rodar em CI).
// Verifica: arquivo existe, hash bate com o manifesto, tamanho declarado = tamanho real,
// transparência, margem transparente desperdiçada, orçamento de bytes, peças do catálogo
// sem imagem, imagens que ninguém usa, e acessórios sem posição de âncora.
// Uso: npm run assets:check   (ou: node tools/check-assets.mjs --json)
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const raiz = dirname(dirname(fileURLToPath(import.meta.url)));
const pasta = join(raiz, 'public', 'assets', 'desfile');
const { assets } = JSON.parse(readFileSync(join(raiz, 'src', 'data', 'asset-manifest.json'), 'utf8'));
const catalogo = readFileSync(join(raiz, 'src', 'data', 'catalog.ts'), 'utf8');
const ORCAMENTO = { personagem: 120_000, cenario: 60_000, peca: 30_000 };

const erros = [], avisos = [], linhas = [];
const sha = (b) => createHash('sha256').update(b).digest('hex');

for (const a of assets) {
  const arq = join(pasta, a.arquivo);
  if (!existsSync(arq)) { erros.push(`${a.key}: arquivo ausente (${a.arquivo})`); continue; }
  const bytes = readFileSync(arq);
  if (sha(bytes) !== a.sha256) erros.push(`${a.key}: conteúdo diferente do manifesto (imagem original alterada?)`);
  const img = sharp(bytes);
  const meta = await img.metadata();
  if (meta.width !== a.largura || meta.height !== a.altura) erros.push(`${a.key}: tamanho ${meta.width}x${meta.height}, manifesto diz ${a.largura}x${a.altura}`);
  if (a.tipo !== 'cenario' && !meta.hasAlpha) erros.push(`${a.key}: precisa de transparência`);
  let margem = 0;
  if (meta.hasAlpha) {
    const { data, info } = await img.clone().extractChannel('alpha').raw().toBuffer({ resolveWithObject: true });
    let x0 = info.width, y0 = info.height, x1 = -1, y1 = -1;
    for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++)
      if (data[y * info.width + x] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) erros.push(`${a.key}: imagem totalmente transparente`);
    else margem = 1 - ((x1 - x0 + 1) * (y1 - y0 + 1)) / (info.width * info.height);
    if (margem > 0.25) avisos.push(`${a.key}: ${(margem * 100).toFixed(0)}% de margem transparente`);
  }
  if (a.bytes > ORCAMENTO[a.tipo]) avisos.push(`${a.key}: ${(a.bytes / 1024).toFixed(0)} KB acima do orçamento de ${ORCAMENTO[a.tipo] / 1000} KB`);
  if (a.cinza && !existsSync(join(pasta, a.cinza))) erros.push(`${a.key}: versão em cinza ausente`);
  linhas.push({ key: a.key, tipo: a.tipo, tamanho: `${a.largura}x${a.altura}`, kb: +(a.bytes / 1024).toFixed(1), margem: `${(margem * 100).toFixed(0)}%`, cinza: a.cinza ? 'sim' : '-' });
}

// coerência catálogo <-> imagens
const ids = new Set([...catalogo.matchAll(/I\('([a-z0-9-]+)'/g)].map((m) => m[1]).filter((id) => id !== 'nenhum'));
const keys = new Set(assets.map((a) => a.key));
for (const id of ids) if (!keys.has(id)) erros.push(`catálogo usa "${id}", mas não há imagem`);
for (const a of assets) if (a.tipo === 'peca' && !ids.has(a.key)) avisos.push(`${a.key}: imagem sem uso no catálogo`);
for (const m of catalogo.matchAll(/I\('([a-z0-9-]+)', '[^']*', 'acc', \[[^\]]*\](, '([a-z]+)')?\)/g))
  if (m[1] !== 'nenhum' && !m[3]) erros.push(`acessório "${m[1]}" sem posição de âncora`);

if (process.argv.includes('--json')) console.log(JSON.stringify({ linhas, erros, avisos }, null, 2));
else {
  console.table(linhas);
  console.log(`\n${assets.length} assets · ${(assets.reduce((s, a) => s + a.bytes, 0) / 1024).toFixed(0)} KB originais`);
  avisos.forEach((t) => console.log('AVISO ', t));
  erros.forEach((t) => console.log('ERRO  ', t));
  console.log(erros.length ? `\n${erros.length} erro(s).` : '\nNenhum erro.');
}
process.exit(erros.length ? 1 : 0);
