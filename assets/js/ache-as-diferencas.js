// ============================================================
// Ache as Diferenças — atenção e percepção visual
// Cenas SVG desenhadas pelo código (Praia, Fazenda, Espaço) e
// cena por IMAGEM (Casa na Árvore, enviada pelo usuário): a
// segunda imagem é a versão com as diferenças, e o jogo confere
// os acertos por coordenadas na imagem, com o mesmo raio
// generoso das cenas SVG.
// (depende de shared-utils.js, ta-personagens.js e turma.js)
//
// Correções (2026-12-04):
//  - O seletor de nível era "engolido" pelo primeiro toque: o
//    shared-utils coloca o jogo em tela cheia no primeiro toque
//    dentro da janela e anula esse toque; os botões de nível não
//    estavam na lista de exceções dele. Ver a guarda em "botões".
//  - As diferenças da cena B agora dependem do nível: no Fácil
//    só as 5 primeiras valem (as 2 últimas ficam idênticas).
// Cena Casa na Árvore (2026-12-06):
//  - A imagem enviada tinha 10 diferenças visíveis; a cena B
//    foi editada para ter 7 (B7) e 5 (B5), como as cenas SVG,
//    para o Fácil não mostrar diferença visível que não vale.
//  - Revertidas em B7 e B5: medalha do cachorro, cogumelo e
//    margarida (iguais à cena A). Revertidas só em B5: estrela
//    do boné e vaso de planta (só valem no Médio/Difícil).
// ============================================================

const dSvgA = document.getElementById('dSvgA');
const dSvgB = document.getElementById('dSvgB');
const dProgressText = document.getElementById('dProgressText');
const dScoreText = document.getElementById('dScoreText');
const dTimerText = document.getElementById('dTimerText');
const dHintBtn = document.getElementById('dHintBtn');
const dNewBtn = document.getElementById('dNewBtn');
const dAgainBtn = document.getElementById('dAgainBtn');
const dNextBtn = document.getElementById('dNextBtn');
const dCongrats = document.getElementById('dCongrats');
const dCongratsMsg = document.getElementById('dCongratsMsg');
const dCongratsSub = document.getElementById('dCongratsSub');
const dCongratsStars = document.getElementById('dCongratsStars');
const dSceneName = document.getElementById('dSceneName');
const dTargetText = document.getElementById('dTargetText');

const LEVELS = {
  facil:   { n: 5, time: 0,  label: 'Fácil' },
  medio:   { n: 7, time: 0,  label: 'Médio' },
  dificil: { n: 7, time: 90, label: 'Difícil' },
};
const SCENES = ['praia', 'fazenda', 'espaco', 'casa-arvore'];
const SCENE_NAMES = { praia: 'Praia', fazenda: 'Fazenda', espaco: 'Espaço', 'casa-arvore': 'Casa na Árvore' };

// Cenas por imagem: a cena A é a imagem original e a cena B é a
// imagem editada (b5 no Fácil, b7 no Médio/Difícil). w/h são as
// dimensões em pixels das imagens — e o espaço de coordenadas
// das diferenças desta cena (ver dVW/dVH em svgPoint).
const IMG_SCENES = {
  'casa-arvore': {
    w: 582, h: 585,
    a: 'assets/images/ache-diferencas/casa-arvore-a.jpg',
    b5: 'assets/images/ache-diferencas/casa-arvore-b5.jpg',
    b7: 'assets/images/ache-diferencas/casa-arvore-b7.jpg',
  },
};

// Cada diferença: posição no viewBox 400x300, raio do toque e nome.
// Na cena por imagem (Casa na Árvore) a posição é em pixels da
// imagem (582x585), e o raio segue a mesma proporção.
// A ORDEM IMPORTA: no Fácil só as 5 primeiras valem; as 2 últimas de cada
// cena são as mais difíceis (miúdas, no alto ou isoladas) e só aparecem
// no Médio e no Difícil.
//   Praia:   Fácil = nuvem, raios do sol, balde, estrela-do-mar, bola.
//            Fora no Fácil = caranguejo (isolado no canto) e coco (miúdo, no alto).
//   Fazenda: Fácil = galinha, telhado, fardo de feno, flor, tábua da cerca.
//            Fora no Fácil = mancha da vaca (miúda) e maçã (miúda, no alto).
//   Espaço:  Fácil = anel de Saturno, planetinha, janelinha, chama, estrela cadente.
//            Fora no Fácil = estrelinha (miúda, no alto) e cratera da Lua (miúda, no alto).
//   Casa na Árvore: Fácil = arara, balanço de pneu, tênis, estrela da camiseta, janela.
//            Fora no Fácil = estrela do boné (miúda, no alto) e vaso de planta (miúdo, no alto).
//            (A imagem enviada tinha ainda medalha, cogumelo e margarida —
//            revertidas nas imagens B5 e B7 para não virarem diferenças que não valem.)
const DIFFS = {
  praia: [
    { x: 196, y: 30,  r: 26, label: 'a nuvem' },
    { x: 332, y: 52,  r: 30, label: 'os raios do sol' },
    { x: 205, y: 253, r: 24, label: 'a cor do balde' },
    { x: 322, y: 266, r: 22, label: 'a estrela-do-mar' },
    { x: 272, y: 256, r: 22, label: 'a bola' },
    { x: 62,  y: 266, r: 24, label: 'o caranguejo' },
    { x: 356, y: 131, r: 14, label: 'o coco do coqueiro' },
  ],
  fazenda: [
    { x: 168, y: 238, r: 20, label: 'a galinha' },
    { x: 292, y: 122, r: 26, label: 'a cor do telhado' },
    { x: 33,  y: 252, r: 22, label: 'o fardo de feno' },
    { x: 232, y: 272, r: 14, label: 'a flor' },
    { x: 90,  y: 215, r: 20, label: 'a tábua da cerca' },
    { x: 82,  y: 182, r: 14, label: 'a mancha da vaca' },
    { x: 372, y: 132, r: 12, label: 'a maçã da árvore' },
  ],
  espaco: [
    { x: 292, y: 92,  r: 30, label: 'o anel de Saturno' },
    { x: 150, y: 142, r: 18, label: 'o planetinha' },
    { x: 200, y: 172, r: 14, label: 'a janelinha do foguete' },
    { x: 200, y: 214, r: 18, label: 'a cor da chama' },
    { x: 118, y: 86,  r: 20, label: 'a estrela cadente' },
    { x: 300, y: 30,  r: 12, label: 'a estrelinha' },
    { x: 54,  y: 54,  r: 10, label: 'a cratera da Lua' },
  ],
  // Coordenadas em pixels da imagem 582x585 (medidas na imagem B7).
  // O balanço de pneu só existe na cena A: a coordenada é a dele na A.
  'casa-arvore': [
    { x: 109, y: 91,  r: 42, label: 'a cor da arara' },
    { x: 69,  y: 342, r: 40, label: 'o balanço de pneu' },
    { x: 258, y: 512, r: 42, label: 'a cor dos tênis' },
    { x: 232, y: 352, r: 26, label: 'a estrela da camiseta' },
    { x: 417, y: 168, r: 34, label: 'a janela da casa na árvore' },
    { x: 174, y: 176, r: 24, label: 'a estrela do boné' },
    { x: 500, y: 192, r: 28, label: 'o vaso de planta da varanda' },
  ],
};

let dLevel = 'facil';
let dScene = 'praia';
let dVW = 400, dVH = 300; // espaço de coordenadas do toque: 400x300 nas cenas SVG, 582x585 na imagem
let dTarget = [];      // diferenças ativas da rodada
let dFound = [];       // índices já achados
let dHintsLeft = 3;
let dHintsUsed = 0;
let dScore = 0;        // pontos da rodada
let dTimerId = null;
let dTimeLeft = 0;
let dOver = false;

// ---------- util: estrela de 5 pontas ----------
function starPts(cx, cy, rO, rI){
  const pts = [];
  for(let i = 0; i < 10; i++){
    const r = i % 2 === 0 ? rO : rI;
    const a = -Math.PI / 2 + i * Math.PI / 5;
    pts.push((cx + r * Math.cos(a)).toFixed(1) + ',' + (cy + r * Math.sin(a)).toFixed(1));
  }
  return pts.join(' ');
}

// ---------- CENAS (SVG 400x300) ----------
// Estilo cartoon: contorno grosso e arredondado, gradientes suaves,
// sombras leves no chão, carinhas simpáticas e cores vivas.
// Cada construtor recebe (side, u, active):
//   side 'A' = cena original · 'B' = cena com as diferenças
//   u = sufixo único para os ids (clipPath, gradientes) de cada SVG
//   active = quantas diferenças aplicar na cena B (5 no Fácil, 7 no resto)
// Dentro do construtor, act(i) diz se a diferença i está aplicada na cena B.
// Cada elemento de diferença leva data-diff="i" para facilitar o teste.
// As posições dos elementos NÃO mudam: são as mesmas de DIFFS.

// ---------- PRAIA ----------
// Diffs: 0 nuvem · 1 raios do sol · 2 cor do balde · 3 estrela-do-mar ·
//        4 bola · 5 caranguejo · 6 coco do coqueiro
function scenePraia(side, u, active){
  const B = side === 'B';
  const n = active === undefined ? 7 : active;
  const act = i => B && i < n;
  let rays = '';
  for(let i = 0; i < 8; i++){
    const a = i * Math.PI / 4;
    const x1 = 332 + 34 * Math.cos(a), y1 = 52 + 34 * Math.sin(a);
    const x2 = 332 + 46 * Math.cos(a), y2 = 52 + 46 * Math.sin(a);
    rays += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#F5B81D" stroke-width="6" stroke-linecap="round"/>`;
  }
  return `
  <defs>
    <linearGradient id="sky-${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6FCBF5"/><stop offset="1" stop-color="#C9F0FF"/></linearGradient>
    <linearGradient id="sea-${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1E9BE0"/><stop offset="1" stop-color="#5CC4F2"/></linearGradient>
    <linearGradient id="sand-${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F9DE9C"/><stop offset="1" stop-color="#F2C97A"/></linearGradient>
  </defs>
  <rect width="400" height="195" fill="url(#sky-${u})"/>
  <rect y="195" width="400" height="48" fill="url(#sea-${u})"/>
  <path d="M0 210 Q50 203 100 210 T200 210 T300 210 T400 210" stroke="#D6F2FF" stroke-width="4" fill="none" stroke-linecap="round" opacity=".85"/>
  <path d="M0 227 Q50 220 100 227 T200 227 T300 227 T400 227" stroke="#D6F2FF" stroke-width="4" fill="none" stroke-linecap="round" opacity=".7"/>
  <rect y="243" width="400" height="57" fill="url(#sand-${u})"/>
  <ellipse cx="112" cy="247" rx="56" ry="7" fill="#000" opacity=".08"/>
  <ellipse cx="205" cy="271" rx="24" ry="5" fill="#000" opacity=".08"/>
  <ellipse cx="62" cy="279" rx="24" ry="5" fill="#000" opacity=".08"/>
  <ellipse cx="272" cy="275" rx="20" ry="5" fill="#000" opacity=".08"/>
  <ellipse cx="358" cy="247" rx="32" ry="6" fill="#000" opacity=".08"/>
  <g>${act(1) ? '' : `<g data-diff="1">${rays}</g>`}<circle cx="332" cy="52" r="30" fill="#FFD93D" stroke="#E8A90C" stroke-width="3"/><circle cx="323" cy="48" r="3" fill="#8A5A2B"/><circle cx="341" cy="48" r="3" fill="#8A5A2B"/><path d="M324 60 Q332 67 340 60" stroke="#8A5A2B" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="317" cy="56" r="3.5" fill="#FF9F1C" opacity=".55"/><circle cx="347" cy="56" r="3.5" fill="#FF9F1C" opacity=".55"/></g>
  <g fill="#fff" stroke="#D8F0FF" stroke-width="2"><circle cx="55" cy="48" r="16"/><circle cx="72" cy="40" r="20"/><circle cx="90" cy="48" r="15"/></g>
  ${act(0) ? '' : '<g data-diff="0" fill="#fff" stroke="#D8F0FF" stroke-width="2"><circle cx="182" cy="32" r="12"/><circle cx="196" cy="26" r="15"/><circle cx="210" cy="32" r="11"/></g>'}
  <g fill="#fff" stroke="#D8F0FF" stroke-width="2"><circle cx="243" cy="95" r="12"/><circle cx="256" cy="89" r="14"/><circle cx="269" cy="95" r="11"/></g>
  <line x1="112" y1="150" x2="112" y2="245" stroke="#8A5A2B" stroke-width="6" stroke-linecap="round"/>
  <clipPath id="umb-${u}"><path d="M57 150 A55 55 0 0 1 167 150 Z"/></clipPath>
  <g clip-path="url(#umb-${u})"><rect x="57" y="95" width="28" height="55" fill="#E84B3C"/><rect x="85" y="95" width="27" height="55" fill="#FFC93D"/><rect x="112" y="95" width="28" height="55" fill="#E84B3C"/><rect x="140" y="95" width="27" height="55" fill="#FFC93D"/></g>
  <path d="M57 150 A55 55 0 0 1 167 150" stroke="#B03A2E" stroke-width="3.5" fill="none" stroke-linecap="round"/>
  <circle cx="112" cy="95" r="4.5" fill="#B03A2E"/>
  <path d="M352 245 C348 200 350 160 358 125" stroke="#8A5A2B" stroke-width="8" fill="none" stroke-linecap="round"/>
  <g stroke="#2FA84F" stroke-width="7" fill="none" stroke-linecap="round"><path d="M358 125 Q330 105 305 118"/><path d="M358 125 Q340 100 315 100"/><path d="M358 125 Q385 100 410 108"/><path d="M358 125 Q380 110 398 118"/></g>
  <g stroke="#57C465" stroke-width="3" fill="none" stroke-linecap="round"><path d="M358 125 Q335 108 312 116"/><path d="M358 125 Q380 104 402 110"/></g>
  <circle cx="350" cy="132" r="6.5" fill="#8A5A2B" stroke="#5C3A1E" stroke-width="2"/>
  ${act(6) ? '' : '<circle data-diff="6" cx="362" cy="130" r="6.5" fill="#8A5A2B" stroke="#5C3A1E" stroke-width="2"/>'}
  <g data-diff="2"><path d="M190 238 L220 238 L216 268 L194 268 Z" fill="${act(2) ? '#2F80ED' : '#E84B3C'}" stroke="#7A4A21" stroke-width="3" stroke-linejoin="round"/><path d="M193 238 A12 10 0 0 1 217 238" stroke="#7A4A21" stroke-width="3.5" fill="none"/><ellipse cx="205" cy="238" rx="14" ry="5" fill="#F7DC9A" stroke="#E8C97A" stroke-width="2"/></g>
  ${act(4) ? '' : `<g data-diff="4"><clipPath id="ball-${u}"><circle cx="272" cy="256" r="16"/></clipPath><g clip-path="url(#ball-${u})"><circle cx="272" cy="256" r="16" fill="#FF5A5A"/><rect x="260" y="244" width="9" height="26" fill="#fff" transform="rotate(20 272 256)"/><rect x="278" y="244" width="9" height="26" fill="#FFD93D" transform="rotate(20 272 256)"/></g><circle cx="272" cy="256" r="16" fill="none" stroke="#D94F3D" stroke-width="2.5"/><ellipse cx="266" cy="250" rx="4" ry="2.5" fill="#fff" opacity=".7"/></g>`}
  ${act(5) ? '' : `<g data-diff="5"><ellipse cx="62" cy="266" rx="16" ry="10" fill="#FF7A45" stroke="#E05A28" stroke-width="3"/><circle cx="44" cy="258" r="6.5" fill="#FF7A45" stroke="#E05A28" stroke-width="2.5"/><circle cx="80" cy="258" r="6.5" fill="#FF7A45" stroke="#E05A28" stroke-width="2.5"/><line x1="56" y1="256" x2="56" y2="250" stroke="#E05A28" stroke-width="2.5" stroke-linecap="round"/><line x1="68" y1="256" x2="68" y2="250" stroke="#E05A28" stroke-width="2.5" stroke-linecap="round"/><circle cx="56" cy="248" r="4" fill="#fff"/><circle cx="68" cy="248" r="4" fill="#fff"/><circle cx="56" cy="248" r="1.8" fill="#222"/><circle cx="68" cy="248" r="1.8" fill="#222"/><path d="M58 268 Q62 271 66 268" stroke="#B03A2E" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M48 268 L42 272 M76 268 L82 272" stroke="#E05A28" stroke-width="2" stroke-linecap="round"/></g>`}
  ${act(3) ? '' : `<g data-diff="3"><polygon points="${starPts(322, 266, 14, 6)}" fill="#FF9F1C" stroke="#E07B00" stroke-width="2.5" stroke-linejoin="round"/><circle cx="318" cy="264" r="1.8" fill="#7A4A21"/><circle cx="326" cy="264" r="1.8" fill="#7A4A21"/><path d="M319 269 Q322 271 325 269" stroke="#7A4A21" stroke-width="1.8" fill="none" stroke-linecap="round"/></g>`}
  <path d="M138 274 A12 12 0 0 1 162 274 Z" fill="#FFB6C1" stroke="#E88AA0" stroke-width="2"/><path d="M150 274 L144 264 M150 274 L150 262 M150 274 L156 264" stroke="#E88AA0" stroke-width="2" stroke-linecap="round"/>`;
}

// ---------- FAZENDA ----------
// Diffs: 0 galinha · 1 cor do telhado · 2 fardo de feno · 3 flor ·
//        4 tábua da cerca · 5 mancha da vaca · 6 maçã da árvore
function sceneFazenda(side, u, active){
  const B = side === 'B';
  const n = active === undefined ? 7 : active;
  const act = i => B && i < n;
  return `
  <defs>
    <linearGradient id="skyF-${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8ED0F7"/><stop offset="1" stop-color="#D6F0FF"/></linearGradient>
    <linearGradient id="grass-${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8FD45E"/><stop offset="1" stop-color="#6DB33F"/></linearGradient>
  </defs>
  <rect width="400" height="200" fill="url(#skyF-${u})"/>
  <rect y="200" width="400" height="100" fill="url(#grass-${u})"/>
  <ellipse cx="80" cy="205" rx="120" ry="18" fill="#6DB33F"/>
  <ellipse cx="95" cy="212" rx="42" ry="7" fill="#000" opacity=".08"/>
  <ellipse cx="168" cy="251" rx="19" ry="5" fill="#000" opacity=".08"/>
  <ellipse cx="305" cy="259" rx="28" ry="6" fill="#000" opacity=".08"/>
  <ellipse cx="33" cy="269" rx="25" ry="5" fill="#000" opacity=".08"/>
  <ellipse cx="292" cy="227" rx="72" ry="8" fill="#000" opacity=".08"/>
  <g><line x1="60" y1="14" x2="60" y2="6" stroke="#F5B81D" stroke-width="5" stroke-linecap="round"/><line x1="60" y1="82" x2="60" y2="90" stroke="#F5B81D" stroke-width="5" stroke-linecap="round"/><line x1="26" y1="48" x2="18" y2="48" stroke="#F5B81D" stroke-width="5" stroke-linecap="round"/><line x1="94" y1="48" x2="102" y2="48" stroke="#F5B81D" stroke-width="5" stroke-linecap="round"/><line x1="36" y1="24" x2="30" y2="18" stroke="#F5B81D" stroke-width="5" stroke-linecap="round"/><line x1="84" y1="24" x2="90" y2="18" stroke="#F5B81D" stroke-width="5" stroke-linecap="round"/><line x1="36" y1="72" x2="30" y2="78" stroke="#F5B81D" stroke-width="5" stroke-linecap="round"/><line x1="84" y1="72" x2="90" y2="78" stroke="#F5B81D" stroke-width="5" stroke-linecap="round"/><circle cx="60" cy="48" r="26" fill="#FFD93D" stroke="#E8A90C" stroke-width="3"/><circle cx="52" cy="44" r="2.6" fill="#8A5A2B"/><circle cx="68" cy="44" r="2.6" fill="#8A5A2B"/><path d="M53 55 Q60 60 67 55" stroke="#8A5A2B" stroke-width="2.2" fill="none" stroke-linecap="round"/></g>
  <g fill="#fff" stroke="#D8F0FF" stroke-width="2"><circle cx="168" cy="42" r="13"/><circle cx="182" cy="36" r="16"/><circle cx="196" cy="42" r="12"/></g>
  <g fill="#fff" stroke="#D8F0FF" stroke-width="2"><circle cx="288" cy="58" r="11"/><circle cx="300" cy="52" r="14"/><circle cx="312" cy="58" r="10"/></g>
  <rect x="235" y="140" width="115" height="85" fill="#E84B3C" stroke="#A93226" stroke-width="3.5" stroke-linejoin="round"/>
  <path data-diff="1" d="M225 140 L292 100 L360 140 Z" fill="${act(1) ? '#2F80ED' : '#8A5A2B'}" stroke="#5C3A1E" stroke-width="3" stroke-linejoin="round"/>
  <rect x="278" y="175" width="28" height="50" fill="#FFF" stroke="#D94F3D" stroke-width="2.5"/><path d="M292 175 L292 225 M278 200 L306 200" stroke="#D94F3D" stroke-width="2"/>
  <circle cx="292" cy="158" r="9" fill="#FFF" stroke="#8A5A2B" stroke-width="2.5"/><path d="M292 149 L292 167 M283 158 L301 158" stroke="#8A5A2B" stroke-width="2"/>
  <g fill="#B07A45" stroke="#7A4A21" stroke-width="2"><rect x="30" y="208" width="6" height="36"/><rect x="70" y="208" width="6" height="36"/><rect x="110" y="208" width="6" height="36"/><rect x="150" y="208" width="6" height="36"/></g>
  <rect x="20" y="212" width="50" height="6" fill="#C08A4E" stroke="#A06A35" stroke-width="1.5"/>${act(4) ? '' : '<rect data-diff="4" x="70" y="212" width="40" height="6" fill="#C08A4E" stroke="#A06A35" stroke-width="1.5"/>'}<rect x="110" y="212" width="50" height="6" fill="#C08A4E" stroke="#A06A35" stroke-width="1.5"/>
  <rect x="20" y="230" width="140" height="6" fill="#C08A4E" stroke="#A06A35" stroke-width="1.5"/>
  <g><ellipse cx="95" cy="190" rx="34" ry="20" fill="#fff" stroke="#9A9A9A" stroke-width="3"/><ellipse cx="108" cy="196" rx="7" ry="5" fill="#222"/>${act(5) ? '' : '<ellipse data-diff="5" cx="82" cy="182" rx="9" ry="6" fill="#222"/>'}<circle cx="128" cy="178" r="12" fill="#fff" stroke="#9A9A9A" stroke-width="3"/><ellipse cx="132" cy="182" rx="7" ry="5" fill="#FFB6C1"/><circle cx="129" cy="181" r="1.2" fill="#C98A9A"/><circle cx="135" cy="181" r="1.2" fill="#C98A9A"/><circle cx="124" cy="174" r="2" fill="#222"/><circle cx="132" cy="174" r="2" fill="#222"/><path d="M126 187 Q132 190 138 187" stroke="#C98A9A" stroke-width="1.8" fill="none" stroke-linecap="round"/><path d="M118 172 L112 166 L120 164 Z" fill="#F2C94C" stroke="#D9A62E" stroke-width="1.5"/><path d="M138 172 L144 166 L136 164 Z" fill="#F2C94C" stroke="#D9A62E" stroke-width="1.5"/><ellipse cx="120" cy="180" rx="4" ry="3" fill="#FFB6C1" opacity=".7"/><rect x="72" y="204" width="6" height="16" fill="#fff" stroke="#9A9A9A" stroke-width="2"/><rect x="86" y="206" width="6" height="16" fill="#fff" stroke="#9A9A9A" stroke-width="2"/><rect x="104" y="206" width="6" height="16" fill="#fff" stroke="#9A9A9A" stroke-width="2"/><rect x="116" y="204" width="6" height="16" fill="#fff" stroke="#9A9A9A" stroke-width="2"/><path d="M62 186 Q52 190 54 202" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/></g>
  ${act(0) ? '' : `<g data-diff="0"><ellipse cx="168" cy="238" rx="13" ry="10" fill="#fff" stroke="#D9D9D9" stroke-width="2.5"/><circle cx="178" cy="226" r="7" fill="#fff" stroke="#D9D9D9" stroke-width="2"/><circle cx="174" cy="219" r="3" fill="#E84B3C"/><circle cx="178" cy="218" r="3" fill="#E84B3C"/><path d="M185 226 L191 228 L185 230 Z" fill="#F59E0B"/><circle cx="180" cy="224" r="1.6" fill="#222"/><path d="M164 246 L164 254 M172 246 L172 254" stroke="#F59E0B" stroke-width="2" stroke-linecap="round"/><path d="M156 234 Q150 230 152 224" stroke="#D9D9D9" stroke-width="2.5" fill="none" stroke-linecap="round"/></g>`}
  <g><ellipse cx="305" cy="242" rx="24" ry="14" fill="#FFB6C1" stroke="#E88AA0" stroke-width="3"/><circle cx="326" cy="236" r="10" fill="#FFB6C1" stroke="#E88AA0" stroke-width="2.5"/><ellipse cx="330" cy="238" rx="4" ry="3" fill="#F28AA5"/><circle cx="323" cy="233" r="1.6" fill="#222"/><circle cx="329" cy="233" r="1.6" fill="#222"/><path d="M318 228 L322 220 L326 228 Z" fill="#FFB6C1" stroke="#E88AA0" stroke-width="2"/><path d="M332 228 L336 220 L338 228 Z" fill="#FFB6C1" stroke="#E88AA0" stroke-width="2"/><rect x="288" y="252" width="5" height="10" fill="#FFB6C1" stroke="#E88AA0" stroke-width="2"/><rect x="300" y="252" width="5" height="10" fill="#FFB6C1" stroke="#E88AA0" stroke-width="2"/><path d="M282 240 q-8 2 -6 8" stroke="#F28AA5" stroke-width="2.5" fill="none" stroke-linecap="round"/></g>
  <rect x="362" y="165" width="10" height="40" fill="#8A5A2B" stroke="#5C3A1E" stroke-width="2"/>
  <g fill="#3E9B4F" stroke="#2B7A38" stroke-width="3"><circle cx="350" cy="150" r="20"/><circle cx="372" cy="142" r="24"/><circle cx="388" cy="155" r="18"/></g>
  <circle cx="352" cy="140" r="5" fill="#E84B3C" stroke="#B03A2E" stroke-width="1.5"/>${act(6) ? '' : '<circle data-diff="6" cx="372" cy="132" r="5" fill="#E84B3C" stroke="#B03A2E" stroke-width="1.5"/>'}<circle cx="384" cy="152" r="5" fill="#E84B3C" stroke="#B03A2E" stroke-width="1.5"/>
  ${act(2) ? '' : `<g data-diff="2"><rect x="14" y="238" width="38" height="28" rx="6" fill="#F2C94C" stroke="#D9A62E" stroke-width="2.5"/><path d="M22 252 q6 -8 12 0 q6 8 12 0" stroke="#D9A62E" stroke-width="2" fill="none" stroke-linecap="round"/></g>`}
  <g><path d="M205 262 L205 274" stroke="#2FA84F" stroke-width="3" stroke-linecap="round"/><g fill="#FF7AB8"><circle cx="205" cy="256" r="4"/><circle cx="199" cy="260" r="4"/><circle cx="211" cy="260" r="4"/><circle cx="201" cy="265" r="4"/><circle cx="209" cy="265" r="4"/></g><circle cx="205" cy="261" r="3" fill="#FFD93D"/></g>
  ${act(3) ? '' : `<g data-diff="3"><path d="M232 272 L232 282" stroke="#2FA84F" stroke-width="3" stroke-linecap="round"/><g fill="#B388FF"><circle cx="232" cy="266" r="4"/><circle cx="226" cy="270" r="4"/><circle cx="238" cy="270" r="4"/><circle cx="228" cy="275" r="4"/><circle cx="236" cy="275" r="4"/></g><circle cx="232" cy="271" r="3" fill="#FFD93D"/></g>`}
  <g><path d="M352 272 L352 282" stroke="#2FA84F" stroke-width="3" stroke-linecap="round"/><g fill="#FF9F1C"><circle cx="352" cy="266" r="4"/><circle cx="346" cy="270" r="4"/><circle cx="358" cy="270" r="4"/><circle cx="348" cy="275" r="4"/><circle cx="356" cy="275" r="4"/></g><circle cx="352" cy="271" r="3" fill="#FFD93D"/></g>`;
}

// ---------- ESPAÇO ----------
// Diffs: 0 anel de Saturno · 1 planetinha · 2 janelinha do foguete ·
//        3 cor da chama · 4 estrela cadente · 5 estrelinha · 6 cratera da Lua
function sceneEspaco(side, u, active){
  const B = side === 'B';
  const n = active === undefined ? 7 : active;
  const act = i => B && i < n;
  const stars = [[40,40,2.5,'#fff'],[120,25,2,'#fff'],[200,60,2.5,'#FFE98A'],[360,80,2.5,'#fff'],[90,120,2,'#fff'],[250,140,2,'#FFE98A'],[330,180,2.5,'#fff'],[60,200,2,'#fff'],[180,220,2,'#FFE98A'],[280,240,2.5,'#fff'],[370,250,2,'#fff']];
  let starSvg = stars.map(s => `<circle cx="${s[0]}" cy="${s[1]}" r="${s[2]}" fill="${s[3]}"/>`).join('');
  if(!act(5)) starSvg += '<circle data-diff="5" cx="300" cy="30" r="2" fill="#fff"/>';
  return `
  <defs>
    <linearGradient id="space-${u}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1B2A52"/><stop offset="1" stop-color="#4B2A6B"/></linearGradient>
  </defs>
  <rect width="400" height="300" fill="url(#space-${u})"/>
  <ellipse cx="90" cy="70" rx="90" ry="40" fill="#7B5CFF" opacity=".16"/>
  <ellipse cx="320" cy="230" rx="100" ry="45" fill="#FF7AB8" opacity=".13"/>
  ${starSvg}
  <path d="M150 20 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3 Z" fill="#FFE98A"/>
  <path d="M340 120 l2.5 6 6 2.5 -6 2.5 -2.5 6 -2.5 -6 -6 -2.5 6 -2.5 Z" fill="#fff"/>
  <g><circle cx="62" cy="62" r="24" fill="#F5F0DC" stroke="#D8CFA8" stroke-width="3"/><path d="M52 60 Q55 57 58 60 M66 60 Q69 57 72 60" stroke="#8A7A4B" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M56 70 Q62 74 68 70" stroke="#8A7A4B" stroke-width="2" fill="none" stroke-linecap="round"/>${act(6) ? '' : '<circle data-diff="6" cx="54" cy="54" r="5" fill="#D8D0B4"/>'}<circle cx="70" cy="68" r="4" fill="#D8D0B4"/><circle cx="66" cy="48" r="3" fill="#D8D0B4"/></g>
  <g><circle cx="292" cy="92" r="26" fill="#E8B04B" stroke="#B07A2E" stroke-width="3"/><path d="M272 84 Q292 76 312 84" stroke="#D89A3D" stroke-width="3" fill="none" opacity=".7"/><path d="M272 100 Q292 92 312 100" stroke="#D89A3D" stroke-width="3" fill="none" opacity=".7"/>${act(0) ? '' : '<ellipse data-diff="0" cx="292" cy="92" rx="42" ry="10" fill="none" stroke="#F2D492" stroke-width="5" transform="rotate(-20 292 92)"/>'}<circle cx="284" cy="88" r="2" fill="#7A5A2B"/><circle cx="300" cy="88" r="2" fill="#7A5A2B"/><path d="M286 98 Q292 102 298 98" stroke="#7A5A2B" stroke-width="2" fill="none" stroke-linecap="round"/></g>
  ${act(1) ? '' : `<g data-diff="1"><circle cx="150" cy="142" r="16" fill="#E06A4F" stroke="#B04A34" stroke-width="3"/><ellipse cx="146" cy="138" rx="5" ry="3" fill="#C95540"/><circle cx="145" cy="140" r="1.8" fill="#7A3A2B"/><circle cx="155" cy="140" r="1.8" fill="#7A3A2B"/><path d="M147 147 Q150 149 153 147" stroke="#7A3A2B" stroke-width="1.6" fill="none" stroke-linecap="round"/></g>`}
  <g><circle cx="332" cy="202" r="22" fill="#4FA8E0" stroke="#2F6DB0" stroke-width="3"/><ellipse cx="326" cy="196" rx="7" ry="4" fill="#58B368"/><ellipse cx="338" cy="208" rx="6" ry="4" fill="#58B368"/><path d="M318 190 Q326 184 334 188" stroke="#BFE9FF" stroke-width="3" fill="none" stroke-linecap="round" opacity=".8"/></g>
  <path d="M200 130 L214 160 L214 200 L186 200 L186 160 Z" fill="#F2F2F2" stroke="#9A9A9A" stroke-width="3" stroke-linejoin="round"/>
  <path d="M200 130 L214 160 L186 160 Z" fill="#E84B3C" stroke="#A93226" stroke-width="2.5" stroke-linejoin="round"/>
  <circle cx="192" cy="156" r="2.2" fill="#333"/><circle cx="208" cy="156" r="2.2" fill="#333"/>
  ${act(2) ? '' : '<circle data-diff="2" cx="200" cy="172" r="8" fill="#7ED0F7" stroke="#2F80ED" stroke-width="2.5"/>'}
  <path d="M186 185 L172 205 L186 200 Z" fill="#E84B3C" stroke="#A93226" stroke-width="2.5" stroke-linejoin="round"/><path d="M214 185 L228 205 L214 200 Z" fill="#E84B3C" stroke="#A93226" stroke-width="2.5" stroke-linejoin="round"/>
  <g data-diff="3"><path d="M192 200 L200 228 L208 200 Z" fill="${act(3) ? '#37B6FF' : '#FF9F1C'}" stroke="${act(3) ? '#1E7FCC' : '#E07B00'}" stroke-width="2.5" stroke-linejoin="round"/><path d="M196 200 L200 216 L204 200 Z" fill="${act(3) ? '#D6F0FF' : '#FFE98A'}"/></g>
  ${act(4) ? '' : `<g data-diff="4" stroke="#fff" stroke-width="3" stroke-linecap="round"><line x1="95" y1="70" x2="132" y2="98"/><line x1="105" y1="64" x2="128" y2="84"/></g><circle cx="135" cy="100" r="4" fill="#fff"/>`}`;
}

const SCENE_BUILDERS = { praia: scenePraia, fazenda: sceneFazenda, espaco: sceneEspaco };

// ---------- rodada ----------
function startRound(){
  clearInterval(dTimerId);
  dTimerId = null;
  dFound = [];
  dHintsLeft = 3;
  dHintsUsed = 0;
  dScore = 0;
  dOver = false;
  dCongrats.classList.remove('show');
  const cfg = LEVELS[dLevel];
  dTarget = DIFFS[dScene].slice(0, cfg.n);
  dSceneName.textContent = 'Cena: ' + SCENE_NAMES[dScene];
  dTargetText.textContent = dLevel === 'dificil'
    ? `Ache ${cfg.n} diferenças em ${cfg.time} segundos!`
    : `Ache ${cfg.n} diferenças. Toque na cena para marcar!`;
  dTimerText.classList.toggle('hidden', cfg.time === 0);
  if(cfg.time > 0){
    dTimeLeft = cfg.time;
    dTimerText.textContent = '⏱ ' + dTimeLeft + 's';
    dTimerText.classList.remove('low');
    dTimerId = setInterval(()=>{
      dTimeLeft--;
      dTimerText.textContent = '⏱ ' + dTimeLeft + 's';
      if(dTimeLeft <= 15) dTimerText.classList.add('low');
      if(dTimeLeft <= 0){ clearInterval(dTimerId); dTimerId = null; finishRound(false, true); }
    }, 1000);
  }
  renderScenes();
  updateDiffUI();
}

function renderScenes(){
  const n = dTarget.length; // quantas diferenças valem nesta rodada (5 ou 7)
  const img = IMG_SCENES[dScene];
  if(img){
    // Cena por imagem: as duas imagens dentro do SVG (mesmo 400x300
    // das cenas SVG não caberia sem cortar — a imagem é 582x585).
    // O viewBox muda para o tamanho da imagem e as marcas de acerto,
    // dica e erro continuam sendo círculos SVG nas mesmas coordenadas.
    // A cena B é a versão com 5 diferenças no Fácil (b5) e 7 no resto (b7).
    dVW = img.w; dVH = img.h;
    dSvgA.setAttribute('viewBox', `0 0 ${img.w} ${img.h}`);
    dSvgB.setAttribute('viewBox', `0 0 ${img.w} ${img.h}`);
    const bSrc = n <= 5 ? img.b5 : img.b7;
    dSvgA.innerHTML = `<image href="${img.a}" x="0" y="0" width="${img.w}" height="${img.h}"/>` + '<g class="marks"></g><g class="hint-layer"></g>';
    dSvgB.innerHTML = `<image href="${bSrc}" x="0" y="0" width="${img.w}" height="${img.h}"/>` + '<g class="marks"></g><g class="hint-layer"></g>';
    return;
  }
  dVW = 400; dVH = 300;
  dSvgA.setAttribute('viewBox', '0 0 400 300');
  dSvgB.setAttribute('viewBox', '0 0 400 300');
  const build = SCENE_BUILDERS[dScene];
  dSvgA.innerHTML = build('A', 'A', n) + '<g class="marks"></g><g class="hint-layer"></g>';
  dSvgB.innerHTML = build('B', 'B', n) + '<g class="marks"></g><g class="hint-layer"></g>';
}

function svgPoint(svg, evt){
  const r = svg.getBoundingClientRect();
  return {
    x: (evt.clientX - r.left) / r.width * dVW,
    y: (evt.clientY - r.top) / r.height * dVH,
  };
}

function onSceneTap(evt, svg){
  if(dOver) return;
  const p = svgPoint(svg, evt);
  let hit = -1;
  dTarget.forEach((d, i)=>{
    if(dFound.includes(i)) return;
    const dx = p.x - d.x, dy = p.y - d.y;
    if(dx * dx + dy * dy <= (d.r + 6) * (d.r + 6)) hit = i;
  });
  if(hit >= 0){
    foundDiff(hit);
  } else {
    // toque errado: aviso gentil, sem perder moedas
    ping(false);
    missMark(svg, p);
    missToast('Ops! Não tem diferença aí. Olhe com calma! 👀');
  }
}

function foundDiff(i){
  dFound.push(i);
  const d = dTarget[i];
  [dSvgA, dSvgB].forEach(svg=>{
    const g = svg.querySelector('.marks');
    const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    c.setAttribute('cx', d.x); c.setAttribute('cy', d.y);
    c.setAttribute('r', d.r + 4); c.setAttribute('class', 'found-mark');
    g.appendChild(c);
  });
  dScore += 10;
  addPoints(10); // +10 pontos e +5 moedas da turma (regra do site)
  ping(true);
  speak('achou!');
  updateDiffUI();
  if(dFound.length === dTarget.length) finishRound(true, false);
}

function missMark(svg, p){
  const g = svg.querySelector('.marks');
  if(!g) return;
  const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
  c.setAttribute('cx', p.x); c.setAttribute('cy', p.y);
  c.setAttribute('r', 12); c.setAttribute('class', 'miss-mark');
  g.appendChild(c);
  setTimeout(()=> c.remove(), 900);
}

function useHint(){
  if(dOver || dHintsLeft <= 0) return;
  const left = dTarget.map((d, i) => i).filter(i => !dFound.includes(i));
  if(!left.length) return;
  const i = left[Math.floor(Math.random() * left.length)];
  const d = dTarget[i];
  dHintsLeft--;
  dHintsUsed++;
  [dSvgA, dSvgB].forEach(svg=>{
    const g = svg.querySelector('.hint-layer');
    const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    c.setAttribute('cx', d.x); c.setAttribute('cy', d.y);
    c.setAttribute('r', d.r + 8); c.setAttribute('class', 'hint-mark');
    g.appendChild(c);
    setTimeout(()=> c.remove(), 2600);
  });
  ping(true);
  updateDiffUI();
}

function updateDiffUI(){
  dProgressText.textContent = `${dFound.length} / ${dTarget.length} diferenças`;
  dScoreText.textContent = `${dScore} pontos`;
  dHintBtn.textContent = `💡 Dica (${dHintsLeft})`;
  dHintBtn.disabled = dHintsLeft <= 0 || dOver;
}

function finishRound(won, timeout){
  if(dOver) return;
  dOver = true;
  clearInterval(dTimerId);
  dTimerId = null;
  const total = dTarget.length;
  const got = dFound.length;
  let stars = 0;
  if(got === total && dHintsUsed === 0 && !timeout) stars = 3;
  else if(got === total) stars = 2;
  else if(got / total >= .7) stars = 1;
  if(got === total && dHintsUsed === 0){
    dScore += 20;
    addPoints(20); // bônus por achar tudo sem dica
    updateDiffUI();
  }
  dCongratsStars.textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
  dCongratsStars.className = 'diff-stars s' + stars;
  if(won){
    dCongratsMsg.textContent = stars === 3 ? '🎉 Você achou tudo sem dica!' : '🎉 Você achou todas as diferenças!';
    dCongratsSub.textContent = `${got} de ${total} diferenças · ${dScore} pontos · +${Math.max(1, Math.round(dScore / 2))} moedas`;
    ping(true);
    speak('parabéns!');
    confetti(dCongrats);
  } else {
    dCongratsMsg.textContent = timeout ? '⏱ O tempo acabou!' : 'Fim da rodada!';
    dCongratsSub.textContent = `Você achou ${got} de ${total} diferenças · ${dScore} pontos. Tente de novo!`;
    ping(false);
  }
  dCongrats.classList.add('show');
  levelDone(dLevel, got, total);
}

// ---------- botões ----------
document.querySelectorAll('.d-level-btn').forEach(btn=>{
  btn.addEventListener('click', ()=>{
    document.querySelectorAll('.d-level-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    dLevel = btn.dataset.level;
    startRound();
  });
});
document.querySelectorAll('.d-scene-btn').forEach(btn=>{
  btn.addEventListener('click', ()=>{
    document.querySelectorAll('.d-scene-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    dScene = btn.dataset.scene;
    startRound();
  });
});
dHintBtn.addEventListener('click', useHint);
dNewBtn.addEventListener('click', startRound);
dAgainBtn.addEventListener('click', startRound);
dNextBtn.addEventListener('click', ()=>{
  const i = SCENES.indexOf(dScene);
  const next = SCENES[(i + 1) % SCENES.length];
  document.querySelectorAll('.d-scene-btn').forEach(b => b.classList.toggle('active', b.dataset.scene === next));
  dScene = next;
  startRound();
});
[dSvgA, dSvgB].forEach(svg=>{
  svg.addEventListener('click', evt => onSceneTap(evt, svg));
});

// ---------- guarda do primeiro toque (correção do seletor de nível) ----------
// Causa raiz: o shared-utils (setupFullscreen) coloca o jogo em tela cheia
// no PRIMEIRO toque dentro da janela (#gameWindow) e "engole" esse toque
// (o clique seguinte é cancelado, para não responder à pergunta sem querer).
// A lista de exceções dele (#fsBtn, #soundBtn, #voiceBtn, .stars-reset, a,
// input, textarea) NÃO inclui os botões de nível, de cena, de dica e de
// nova rodada. Então o primeiro toque em "Médio" abria a tela cheia — onde
// o CSS esconde o seletor (.game-window.is-fs .levels{display:none}) — e
// o clique nunca chegava no botão: dLevel ficava em 'facil' e o jogo
// continuava mostrando "Ache 5 diferenças".
// Correção (só neste jogo, sem tocar no shared-utils): este listener é
// registrado AQUI, antes do initCommon() lá embaixo, e roda na fase de
// captura na mesma #gameWindow, antes do handler do shared-utils.
// No toque em qualquer botão, stopImmediatePropagation() impede que o
// handler dele rode: não abre a tela cheia, não engole o clique, e o
// botão funciona normalmente. O toque nas CENAS (que não são botões)
// continua abrindo a tela cheia como antes.
const dGameWindow = document.getElementById('gameWindow');
if(dGameWindow){
  dGameWindow.addEventListener('pointerdown', e=>{
    if(e.target && e.target.closest && e.target.closest('button')) e.stopImmediatePropagation();
  }, true);
}

// ---------- Init ----------
initCommon('ache-as-diferencas');
startRound();
