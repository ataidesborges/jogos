# Desfile de Moda — prova de conceito em Phaser 4

Reconstrução da tela de vestir do `../desfile-de-moda.html` em **Phaser 4 + TypeScript + Vite**,
para avaliar uma migração. O jogo original continua intacto na raiz do repositório.
O relatório completo está em [`docs/RELATORIO.md`](docs/RELATORIO.md).

## Requisitos

- Node.js 22.12 ou mais novo (exigência do Vitest 5)
- Para os testes de interface: navegadores do Playwright (`npx playwright install chromium`)

## Comandos

| Comando | O que faz |
| --- | --- |
| `npm install` | instala as dependências (versões fixas no `package.json`) |
| `npm run dev` | servidor de desenvolvimento com recarga automática |
| `npm run build` | confere os tipos e gera `dist/` (site estático) |
| `npm run preview` | serve o `dist/` em http://localhost:4173 |
| `npm test` | testes de unidade (Vitest) |
| `npm run test:e2e` | testes de interface e comparação com o original (Playwright; rode `npm run build` antes) |
| `npm run assets:extract` | copia as imagens de dentro do HTML original para `public/assets/desfile/` (bytes idênticos) e gera as versões em cinza |
| `npm run assets:check` | valida os assets: arquivos, hashes, tamanhos, transparência, catálogo, orçamento de bytes |

Com `?debug` na URL (ou a tecla **D**) o jogo mostra os retângulos e as âncoras de cada camada e o FPS.

## Estrutura

```
src/
  main.ts              configuração do Phaser (escala EXPAND, resolução pela tela)
  data/                dados puros: catálogo, âncoras, manifesto de assets
  systems/             regras sem renderização: look, pontuação, posicionamento, layout
  render/              personagem em camadas (tint, estampa com máscara), paleta
  ui/                  botões e cartões desenhados no canvas
  scenes/              Boot (carregamento) e Dress (tela de vestir)
tools/                 extração, validação de assets e imagens de comparação
tests/unit/            Vitest
tests/e2e/             Playwright (inclui comparação de posições com o jogo original)
docs/                  relatório e evidências
```
