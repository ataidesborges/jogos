// Servidor estático mínimo para abrir o jogo ORIGINAL (raiz do repositório) nos testes de comparação.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = fileURLToPath(new URL('../../../', import.meta.url));
const tipos = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.mp3': 'audio/mpeg' };
const porta = Number(process.argv[2] || 4174);
createServer(async (req, res) => {
  const caminho = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^([/\\])+/, '');
  try {
    const dados = await readFile(join(raiz, caminho || 'index.html'));
    res.writeHead(200, { 'content-type': tipos[extname(caminho)] || 'application/octet-stream' }).end(dados);
  } catch { res.writeHead(404).end('não encontrado'); }
}).listen(porta, () => console.log(`original em http://localhost:${porta}`));
