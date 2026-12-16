# Avaliação técnica: migração para Phaser 4 + TypeScript + Vite

Data: 16/12/2026 · Escopo: jogo **Desfile de Moda** (`desfile-de-moda.html`) · Branch: `claude/beautiful-pasteur-31xdn4`

## Resumo

- A prova de conceito em Phaser 4 **funciona e foi testada**. Ela reproduz a tela de vestir com as **imagens originais sem alteração**, mantém cada peça **na mesma posição do original** (diferença menor que 0,5%, medida automaticamente) e acrescenta pintura de cada peça, estampas recortadas no formato exato da roupa, layout para celular e computador e ferramentas de inspeção.
- **O Phaser não resolve o principal problema visual do jogo.** As roupas ficam "coladas" porque as imagens foram recortadas uma a uma e posicionadas com porcentagens ajustadas à mão. Isso continua igual em qualquer motor, e o que resolve é refazer as imagens como camadas alinhadas ao molde.
- **Em desempenho, a prova de conceito perdeu em todas as medições feitas aqui.** Esta máquina não tem placa de vídeo e o WebGL roda em software, então os números não representam um celular real. Mesmo assim, há custos concretos e independentes da máquina: +407 KB de JavaScript comprimido, o jogo redesenha a tela 60 vezes por segundo mesmo parado, e menus feitos no canvas exigem muito mais código e perdem acessibilidade.
- **Recomendação: opção 2, migrar gradualmente**, com uma arquitetura híbrida. A base profissional entra já: TypeScript, Vite, testes, assets em arquivos, catálogo e âncoras em dados, validador. O Phaser fica **só no palco** (personagem, passarela, efeitos), e os menus continuam em HTML/CSS. A adoção definitiva do Phaser depende de um teste num celular de verdade, que eu não consigo fazer daqui (veja a Fase 5).

---

## Fase 1 — Auditoria do projeto atual

### O repositório

| Item | Situação |
| --- | --- |
| Conteúdo | 36 páginas HTML: a página inicial e jogos educativos independentes. O Desfile de Moda é um deles |
| Código | JavaScript puro, sem build, sem `package.json`, sem testes, sem tipos. 44 arquivos JS (1,2 MB) em `assets/js` |
| Recursos | 11 MB de imagens, 27 MB de áudio (falas), 288 KB de CSS |
| Publicação | GitHub Pages servindo os arquivos estáticos do branch principal. Há `manifest.webmanifest` (PWA), sem service worker |
| Dependências externas | Nenhuma: fontes do sistema, emojis do aparelho |

**Não existe tela de manicure no projeto.** Procurei por "manicure" e "unha" em todos os arquivos e não há nada. Por isso, escolhi a tela de vestir do Desfile de Moda, que exige exatamente as mesmas capacidades: imagens em camadas, pintura de partes individuais, máscaras, acessórios posicionados e responsividade.

### O Desfile de Moda

- **Um único arquivo** de 880 KB, com 474 linhas. 831 KB disso são as 50 imagens WebP embutidas em base64 (624 KB de imagem real).
- **Recursos gráficos:** 2 personagens base (520 × 1049 e 520 × 1112), 42 peças e acessórios **recortados no contorno** (0% de margem, conferido pelo validador) e 6 cenários de 620 × 620.
- **Como desenha:** cada peça é um `<img>` posicionado por CSS com largura e topo em porcentagem do personagem. São 9 âncoras por gênero (blusa, calça, saia, shorts, vestido, sapato, cabeça, olhos, pescoço), mais lado e bolsa.

**Funcionalidades que precisam ser preservadas:**
- Escolha de menina ou menino.
- Categorias: blusas, partes de baixo, vestidos (só menina), sapatos e acessórios.
- Vestido substitui blusa + calça; tocar de novo tira o vestido.
- 6 cenários.
- Botões Surpresa, Recomeçar e Salvar (o Salvar guarda no `localStorage`, mas não há galeria).
- Desafios por tema e passarela animada com jurados e sons (Web Audio).
- Pontuação de no máximo 3 estrelas por desafio, com dicas; estrelas e moedas guardadas no `localStorage`.

**Problemas de renderização encontrados:**
1. **Encaixe das roupas.** As peças são recortadas e posicionadas por porcentagens ajustadas à mão. Isso faz elas parecerem adesivos e torna caro acertar cada peça nova. A personagem base já vem de legging cinza, que aparece embaixo de shorts e saias. É o principal problema visual, e ele vem das imagens, não do código.
2. **Imagens em base64.** O navegador não guarda as imagens em cache separadamente e precisa decodificar 831 KB de texto a cada visita. Qualquer mudança no código obriga a baixar tudo de novo.
3. Nenhuma forma de pintar peças ou aplicar estampas.
4. No computador, o jogo ocupa só uma coluna de 520 px no meio da tela.
5. Já corrigidos nesta mesma branch: o painel cobria os pés, a borda branca aparecia nos cenários e o personagem mudava de tamanho ao trocar de aba.

**Complexidade da migração:** baixa a média. A lógica tem cerca de 300 linhas e é bem delimitada (catálogo, regras, pontuação). O que dá trabalho é refazer a interface no canvas e a passarela.

---

## Fase 2 — Arquitetura e versões

| Pacote | Versão | Motivo |
| --- | --- | --- |
| phaser | **4.3.0** | Última estável (10/12/2026); a linha 4.x é estável desde 4.0.0 (10/04/2026). Toda a API usada foi conferida nos tipos e no guia oficial de migração que vem no pacote (`node_modules/phaser/skills`) |
| typescript | 7.0.2 | Estável; verificação de tipos completa com os tipos do Phaser, sem erros |
| vite | 8.4.4 | Build e servidor de desenvolvimento; `base: './'` para funcionar em subpasta do GitHub Pages |
| vitest | 5.1.2 | Compatível com Vite 8 (peer `^8.0.0`). Exige Node ≥ 22.12 |
| @playwright/test | 1.63.0 | Fixado para combinar com o navegador instalado neste ambiente. Na sua máquina dá para subir para 1.66 com `npx playwright install` |
| sharp | 0.35.6 | Só nas ferramentas de assets (Node), não vai para o jogo |

**Pontos de API do Phaser 4 que mudaram em relação ao Phaser 3** e foram usados do jeito novo:
- Máscara: `enableFilters()` + `filters.internal.addMask()`. O `BitmapMask` não existe mais.
- Pintura: `setTint(cor).setTintMode(Phaser.TintModes.MULTIPLY)`.
- Escala: `Scale.EXPAND`. O Phaser 4 não tem mais a opção `resolution`, então o tamanho interno é calculado pela densidade da tela.
- Importação com `import Phaser from 'phaser'` (válido a partir da 4.1).

**Separação de sistemas** (`phaser-poc/src`):

| Camada | Arquivos | Depende do Phaser? |
| --- | --- | --- |
| Dados | `data/catalog.ts`, `data/anchors.ts`, `data/asset-manifest.json`, `data/assets.ts` | Não |
| Regras de jogo | `systems/outfit.ts`, `systems/scoring.ts` | Não |
| Posicionamento e layout | `systems/placement.ts`, `systems/layout.ts` | Não |
| Renderização | `render/CharacterView.ts`, `render/palette.ts` | Sim |
| Interface | `ui/widgets.ts`, partes de `scenes/DressScene.ts` | Sim |
| Cenas | `scenes/BootScene.ts` (carregamento), `scenes/DressScene.ts` | Sim |

As regras e os dados não conhecem o Phaser. Por isso são testados sem navegador e podem ser reaproveitados com qualquer forma de desenhar a tela.

---

## Fase 3 — Sistema de game art

| Pedido | Como foi feito |
| --- | --- |
| Gerenciamento centralizado | `asset-manifest.json` gerado automaticamente, com chave, arquivo, dimensões, transparência, bytes e hash. Todo acesso passa por `data/assets.ts`. O carregamento tem barra de progresso e registra falhas e tamanhos inesperados |
| Imagens preservadas | `tools/extract-assets.mjs` copia as 50 imagens **byte a byte** e confere o hash. Imagens derivadas (versões em cinza para pintar) ficam em `cinza/` e nunca substituem as originais |
| Camadas | Profundidade (`z`) definida na âncora de cada tipo de peça |
| Coordenadas e âncoras | Uma tabela tipada (`anchors.ts`) com centro, topo e largura relativos ao personagem. Os mesmos números do CSS original, agora num só lugar |
| Escala e rotação | O personagem é um `Container` com o pivô no pé, o que permite girar, pular e escalar sem desmontar (usado na animação de vestir) |
| Transparência e máscaras | Estampa = `TileSprite` do tamanho da peça, recortado pela própria imagem da peça (filtro Mask). Encaixe exato, testado pixel a pixel |
| Pintura individual | Cada peça guarda a sua cor e a sua estampa (`pinturas[id]`) |
| Responsividade | Layout calculado em pixels CSS (retrato no celular, paisagem com painel lateral no computador) e convertido para pixels do jogo; refeito ao girar a tela |
| Spritesheets e animações | **Não implementados.** O jogo atual não tem nenhuma animação quadro a quadro. A estrutura de manifesto aceita atlas (`load.atlas`) quando houver arte animada |
| Inspeção e validação | `npm run assets:check` (veja abaixo) e o modo `?debug` dentro do jogo, que desenha os retângulos e as âncoras de cada camada e mostra o FPS |

O validador (`tools/check-assets.mjs`, sai com erro, pode rodar em CI) verifica:
- se o arquivo existe e o hash bate (protege as originais contra alteração);
- se o tamanho real é igual ao declarado;
- transparência obrigatória;
- margem transparente desperdiçada;
- orçamento de bytes por tipo de imagem;
- peças do catálogo sem imagem, imagens sem uso e acessórios sem âncora.

Resultado atual: 50 assets, 624 KB, **nenhum erro**.

---

## Fase 4 — Prova de conceito

O código está em `phaser-poc/` (1.476 linhas incluindo testes e ferramentas). O jogo original não foi alterado.

![Comparação no celular: original à esquerda, Phaser à direita](evidencias/comparacao-celular.webp)

![Comparação no computador: original à esquerda, Phaser à direita](evidencias/comparacao-computador.webp)

![Modo debug: âncoras, retângulos das camadas, pintura e estampas recortadas](evidencias/debug-ancoras-e-mascaras.webp)

**O que a prova demonstra:**
- Carregamento das 50 imagens originais mais 42 versões em cinza, com barra de progresso e checagem de tamanho.
- Pintura individual de cada peça com 8 cores ou a cor original.
- Estampas (bolinhas, estrelas, listras) recortadas exatamente no formato da peça.
- Acessórios nas 5 posições: cabeça, olhos, pescoço, lado e bolsa.
- Troca de personagem e de cenário, Surpresa, Recomeçar, Salvar, Desafio e Avaliar com a mesma pontuação da versão atual.
- Layout para celular em pé e computador ou tablet deitado.
- Animação ao vestir.

**O que ficou de fora** (faz parte do plano, não da prova): a passarela com jurados, os sons e a tela de looks salvos.

**Comparação com o original:**
- As peças estão nos mesmos lugares, porque os dados de posição são os mesmos. O encaixe também é o mesmo: continua "colado", como esperado.
- No computador, a versão Phaser usa a tela inteira.
- No celular, o personagem fica um pouco menor, porque o painel ganhou as linhas de cor e estampa.

---

## Fase 5 — Testes e evidências

| Verificação | Resultado |
| --- | --- |
| Tipos (`tsc --noEmit`, TypeScript 7) | sem erros |
| Testes de unidade (Vitest) | **25/25** passaram: regras do look, pontuação (incluindo "menino tira 3 estrelas em todos os temas"), âncoras, posicionamento e layout |
| Validador de assets | nenhum erro |
| Testes de interface (Playwright), perfis celular (Pixel 7) e computador (1366 × 768) | **24/24** passaram |

**O que os 24 testes de interface cobrem**, cada um rodado nos dois perfis:
- Carrega todas as texturas em WebGL, sem erro no console.
- Vestir, pintar e estampar com **cliques de verdade no canvas**.
- Pintura individual: só a peça escolhida muda de cor; a saia ao lado varia menos de 3 níveis de cor.
- **Máscara precisa:** menos de 0,2% dos pixels da estampa podem cair fora do formato da peça, comparando com a transparência da própria imagem. Passou no suéter e na saia.
- 5 tamanhos de tela (375 × 667 até 1920 × 1080): nenhum botão fora da tela, nenhum botão sobreposto, personagem inteiro visível.
- Girar a tela de paisagem para retrato refaz o layout sem erros.
- Sem WebGL (`?canvas`): o jogo abre sem erros e a peça pintada volta para a cor original.
- **Paridade de posição com o original:** 7 looks diferentes (incluindo menino, vestido e os 5 tipos de acessório), abrindo o jogo original no mesmo navegador. Todas as peças ficaram com menos de 0,5% de diferença em x, y, largura e altura.

### Desempenho

Medições feitas nas mesmas condições (cache vazio, mesmo navegador), com `npx playwright test metricas`. Dados brutos em `evidencias/metricas.json`.

> **Limitação importante:** este ambiente não tem placa de vídeo. O WebGL roda em software (SwiftShader), o que penaliza muito o Phaser e quase nada o HTML/CSS. Os números abaixo **não representam um celular real**. Eles servem para comparar variações entre si e para mostrar custos que existem em qualquer aparelho.

| Perfil | Versão | Pronto para jogar | Tempo por troca de roupa¹ | FPS trocando | FPS parado | Memória JS |
| --- | --- | --- | --- | --- | --- | --- |
| Celular | Original | 93 ms | 33 ms | 60 | 60 | 10 MB |
| Celular | Phaser, resolução da tela (2,5×) | 1.398 ms | 165 ms | 12 | 14 | 23 MB |
| Celular | Phaser, resolução 1× | 780 ms | 64 ms | 31 | 34 | 21 MB |
| Celular com CPU 4× mais lenta | Original | 304 ms | 33 ms | 60 | 60 | 10 MB |
| Celular com CPU 4× mais lenta | Phaser 2,5× | 3.570 ms | 224 ms | 9 | 12 | 22 MB |
| Computador | Original | 82 ms | 33 ms | 60 | 60 | 10 MB |
| Computador | Phaser | 673 ms | 67 ms | 35 | 38 | 22 MB |

¹ Medido esperando dois quadros desenhados, então 33 ms é o mínimo possível (equivale a "instantâneo").

| Tamanho de download, comprimido como o GitHub Pages entrega | Original | Phaser |
| --- | --- | --- |
| Código | (dentro do HTML) | 407 KB do Phaser + 12 KB do jogo |
| Imagens | 654 KB (o HTML inteiro com base64) | 624 KB originais + 301 KB em cinza² |
| Total na primeira visita | **~654 KB** | **~1.340 KB** |
| Visita seguinte, depois de mudar o código | ~654 KB de novo | só o JS que mudou (as imagens ficam em cache) |

² As versões em cinza poderiam ser carregadas só quando a criança escolhe uma cor.

**O que dá para concluir dos números:**
- O Phaser redesenha a tela **a cada quadro, mesmo parado**: "FPS parado" fica igual a "FPS trocando". O HTML só redesenha quando algo muda. Num celular real isso gasta mais bateria.
- O custo cresce com a resolução: de 14 para 34 FPS só reduzindo de 2,5× para 1×. Numa GPU real isso costuma ser folgado, mas **precisa ser medido num aparelho**.
- A reconstrução da interface a cada troca é cara porque recria todos os textos. Isso é otimizável, mas é trabalho que o HTML faz de graça.

### Vantagens medidas, uma a uma

| Critério | Resultado | Evidência |
| --- | --- | --- |
| Organização | **Melhor**, mas vem do TypeScript, dos módulos e da separação em dados, regras e desenho, não do Phaser | Estrutura da Fase 2; regras testadas sem navegador |
| Manutenção | **Melhor** com tipos, testes e validador de assets. O Phaser em si acrescenta uma API a dominar, que mudou bastante da v3 para a v4 | 25 + 24 testes; validador |
| Renderização | **Igual no encaixe** (paridade de 0,5%). **Melhor** em efeitos: pintura e máscara por GPU, animações. **Pior** em textos e menus: mais código, menos acessíveis, nitidez depende da resolução | Testes de paridade e de máscara |
| Desempenho | **Pior em tudo que foi medido aqui**; num celular real ainda não sei | Tabela acima |
| Qualidade visual | Igual com a mesma arte. O que melhora a qualidade é refazer as imagens em camadas alinhadas | Comparações lado a lado |
| Facilidade de expansão | **Melhor para coisas "de jogo"**: passarela animada, partículas, arrastar e soltar, cômodos, câmera. **Pior para menus e telas de texto** | Prova de conceito: os widgets de canvas foram uma parte grande do trabalho |
| Estabilidade | Boa: nenhum erro de console em nenhum teste. Mas a pilha depende de mais coisas (Node, build, WebGL). Sem WebGL, pintura e estampa não funcionam no Phaser 4: encontrado no teste com `?canvas` e contornado | Testes |

**Veredito da prova de conceito:** **aprovada na parte funcional** (todos os requisitos da Fase 4 cobertos por testes). **Não aprovada ainda na parte de desempenho em celular**, por falta de um teste em aparelho real. Não declaro a migração completa aprovada.

---

## Fase 6 — Plano de migração (gradual e híbrido)

### Arquitetura alvo
- Uma tela HTML.
- Um **canvas Phaser só para o palco**: personagem, cenário, passarela, partículas e transições.
- **Menus, abas e cartões em HTML/CSS**, por cima ou ao lado do canvas: nítidos, acessíveis e leves.
- Dados e regras em TypeScript, compartilhados pelos dois lados.
- O canvas pausa o desenho quando nada se move (`game.loop.sleep()` / `wake()`), para economizar bateria.

### O que é reaproveitado, reescrito e preservado

| Item | Destino |
| --- | --- |
| `phaser-poc/src/data/*`, `systems/*` (catálogo, âncoras, regras, pontuação, layout) | **Reaproveitados** como estão |
| `tools/*` (extração, validação, comparação), testes de unidade e de paridade | **Reaproveitados** |
| `render/CharacterView.ts` (camadas, tint, máscara) | **Reaproveitado** no palco |
| `ui/widgets.ts` e a parte de painel da `DressScene` | **Substituídos** por HTML/CSS (a interface original serve de base) |
| Passarela, jurados e sons do `desfile-de-moda.html` | **Reescritos** em Phaser (tweens, partículas) + Web Audio |
| As 50 imagens originais | **Preservadas** byte a byte; o validador acusa qualquer alteração |
| `desfile-de-moda.html` | **Mantido funcionando** até a nova versão ser aprovada; depois vira um redirecionamento |
| Os outros 35 jogos | **Fora do escopo.** Não há motivo técnico para migrá-los |

### Etapas e esforço estimado

O esforço está em dias de trabalho de uma pessoa, aproximado. Cada etapa termina com os testes passando.

| # | Etapa | Esforço |
| --- | --- | --- |
| 0 | **Teste num celular real** da prova atual: FPS, bateria, aquecimento, nitidez. Decide se segue com Phaser no palco | 0,5 |
| 1 | Projeto Vite + TS definitivo; assets em arquivos com nomes versionados; CI com tipos, Vitest, validador e Playwright | 1 |
| 2 | Painel e menus em HTML/CSS ligados às regras em TS; palco Phaser com o `CharacterView` | 2 |
| 3 | Passarela, jurados e sons no palco Phaser; desenho pausado quando parado | 2 |
| 4 | Tela de looks salvos; migração das chaves de `localStorage` (estrelas, moedas e looks do original) | 1 |
| 5 | **Arte em camadas alinhadas ao molde** (prompts já entregues), com âncora única por personagem | 2 a 4, mais o tempo de gerar as imagens |
| 6 | Carregamento sob demanda das versões em cinza, ajuste de orçamento de bytes, teste em 3 aparelhos | 1 |
| | **Total** | **~10 a 12 dias** |

### Riscos

| Risco | Mitigação |
| --- | --- |
| Desempenho ou bateria ruins em celulares simples | Etapa 0 antes de tudo; resolução limitada; pausa do desenho; plano B com palco em Canvas 2D/DOM, que reaproveita dados e regras |
| Aparelho sem WebGL: no modo Canvas do Phaser 4 **nem a pintura (tint) nem as máscaras funcionam** (testado com `?canvas`: a peça ficava cinza) | Já tratado: sem WebGL a peça aparece na cor original e sem estampa. Para pintar também nesses aparelhos, pré-pintar a textura em Canvas 2D (técnica do `prototipo-vestir.html`) |
| API do Phaser 4 ainda mudando (4.0 → 4.3 em 8 meses) | Versão fixa no `package.json`; atualizar só com os testes passando |
| Build quebra a publicação simples de hoje | Publicar o `dist/` numa pasta própria; o resto do site continua estático |
| Progresso das crianças perdido | Ler as chaves antigas (`moda-estrelas`, `moda-moedas`, `moda-looks`) na primeira abertura |
| Download maior (+407 KB) | Cache longo nos arquivos com hash; Phaser em arquivo separado, baixado uma vez só |

### Estratégia de testes
- **Unidade (Vitest):** regras, pontuação, layout, âncoras e catálogo, sem navegador, em menos de 1 s.
- **Validador de assets** antes de cada build.
- **Playwright:** fluxos com cliques reais, máscara pixel a pixel, 5 tamanhos de tela, rotação, paridade com o original (enquanto ele existir) e métricas.
- **Aparelhos reais** a cada etapa de renderização: um Android simples, um Android médio e um iPhone.

### Estratégia de publicação
- O GitHub Pages serve arquivos estáticos. O `npm run build` gera `dist/` com caminhos relativos.
- Publicar em `desfile/` (pasta nova), commitando o `dist/` gerado, ou com uma GitHub Action de deploy, que exige ajustar a configuração do Pages.
- A página inicial continua apontando para o original até a aprovação. Depois, troca o link e o `desfile-de-moda.html` vira um redirecionamento.

---

## Decisão final

**Opção 2 — migrar gradualmente, com Phaser só no palco e menus em HTML, condicionada ao teste em celular real.**

**Por que não a opção 1 (migrar tudo para Phaser):**
- Os testes mostraram que o Phaser não melhora o encaixe das roupas, que é o defeito visual mais visível.
- Ele piorou todas as medições de desempenho e tamanho feitas aqui.
- Menus feitos no canvas custam mais código e perdem acessibilidade e nitidez.
- Não há evidência suficiente para justificar refazer tudo nele.

**Por que não a opção 3 (manter como está):**
- Assets em base64, nenhuma tipagem, nenhum teste e posições espalhadas no CSS limitam o crescimento.
- Os planos de evolução (passarela mais rica, cômodos, arrastar e soltar, efeitos, como nos jogos de vestir comerciais) são justamente o que um motor de jogo faz bem e o HTML faz mal.
- A prova mostrou que o Phaser entrega pintura e máscaras por GPU com precisão testada.

**Por que a opção 2:**
- Cada ganho medido fica com a ferramenta que o produziu: tipos, testes, assets e dados para a organização; Phaser para animação e efeitos; HTML para a interface.
- O risco de desempenho fica isolado e é verificado antes de investir: a etapa 0 custa meio dia.
- Se o teste em celular for ruim, as etapas 1, 2, 4, 5 e 6 continuam valendo com o palco em Canvas 2D ou DOM, sem perder o trabalho.

**O que mais melhora a qualidade visual, com qualquer tecnologia:** refazer as roupas como camadas do tamanho do molde (etapa 5).
