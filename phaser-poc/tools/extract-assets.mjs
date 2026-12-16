// Extrai as imagens embutidas (base64) do jogo original para arquivos, SEM alterar os bytes,
// e gera o manifesto de assets. Também gera cópias em tons de cinza (derivadas, nunca substituem
// as originais) para as peças que podem ser pintadas pelo jogador.
//
// Uso: npm run assets:extract
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const raiz = dirname(dirname(fileURLToPath(import.meta.url)));
const ORIGEM = join(raiz, '..', 'desfile-de-moda.html');
const DESTINO = join(raiz, 'public', 'assets', 'desfile');
const MANIFESTO = join(raiz, 'src', 'data', 'asset-manifest.json');

const html = readFileSync(ORIGEM, 'utf8');
const re = /"([a-z0-9-]+)": "data:image\/(webp|png|jpeg);base64,([^"]+)"/g;
mkdirSync(join(DESTINO, 'cinza'), { recursive: true });

// Converte para cinza e ajusta o brilho médio para ~0,8 (gamma por imagem): assim peças escuras
// (jeans, legging) também aceitam cores vivas na pintura MULTIPLY, sem perder sombras e contornos.
async function paraCinza(bytes) {
  const { data, info } = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const lum = new Float32Array(info.width * info.height);
  let soma = 0, n = 0;
  for (let i = 0, p = 0; i < data.length; i += 4, p++) {
    lum[p] = (0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]) / 255;
    if (data[i + 3] > 128) { soma += lum[p]; n++; }
  }
  const media = Math.min(Math.max(soma / Math.max(n, 1), 0.02), 0.98);
  const gamma = Math.log(0.8) / Math.log(media);
  for (let i = 0, p = 0; i < data.length; i += 4, p++) {
    const v = Math.round(255 * Math.pow(lum[p], gamma));
    data[i] = data[i + 1] = data[i + 2] = v;
  }
  return sharp(data, { raw: info }).webp({ quality: 90, alphaQuality: 100 }).toBuffer();
}

const sha = (b) => createHash('sha256').update(b).digest('hex');
const assets = [];
for (const [, key, ext, b64] of html.matchAll(re)) {
  const bytes = Buffer.from(b64, 'base64');
  const arquivo = `${key}.${ext}`;
  writeFileSync(join(DESTINO, arquivo), bytes);
  // confere que o arquivo gravado é idêntico ao que estava embutido
  if (sha(readFileSync(join(DESTINO, arquivo))) !== sha(bytes)) throw new Error(`cópia diferente: ${arquivo}`);
  const meta = await sharp(bytes).metadata();
  const tipo = key === 'menina' || key === 'menino' ? 'personagem' : key.startsWith('bg-') ? 'cenario' : 'peca';
  const entrada = { key, arquivo, tipo, largura: meta.width, altura: meta.height, alfa: !!meta.hasAlpha, bytes: bytes.length, sha256: sha(bytes) };
  if (tipo === 'peca') {
    // versão em cinza: dessatura e estica o brilho para a pintura (tint MULTIPLY) sair viva
    const cinza = await paraCinza(bytes);
    writeFileSync(join(DESTINO, 'cinza', arquivo), cinza);
    entrada.cinza = `cinza/${arquivo}`;
  }
  assets.push(entrada);
}
if (!assets.length) throw new Error('nenhuma imagem encontrada no HTML original');
writeFileSync(MANIFESTO, JSON.stringify({ origem: 'desfile-de-moda.html', geradoEm: new Date().toISOString().slice(0, 10), assets }, null, 2) + '\n');
console.log(`${assets.length} imagens extraídas (bytes idênticos aos originais) -> public/assets/desfile`);
console.log(`${assets.filter((a) => a.cinza).length} versões em cinza geradas para pintura`);
