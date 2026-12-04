// ============================================================
// Ache as Diferenças — atenção e percepção visual
// Duas cenas SVG lado a lado; a segunda é gerada pelo código a
// partir da primeira, com diferenças exatas e determinísticas.
// (depende de shared-utils.js, ta-personagens.js e turma.js)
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
const SCENES = ['praia', 'fazenda', 'espaco'];
const SCENE_NAMES = { praia: 'Praia', fazenda: 'Fazenda', espaco: 'Espaço' };

// Cada diferença: posição no viewBox 400x300, raio do toque e nome.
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
    { x: 82,  y: 182, r: 14, label: 'a mancha da vaca' },
    { x: 232, y: 272, r: 14, label: 'a flor' },
    { x: 292, y: 122, r: 26, label: 'a cor do telhado' },
    { x: 33,  y: 252, r: 22, label: 'o fardo de feno' },
    { x: 372, y: 132, r: 12, label: 'a maçã da árvore' },
    { x: 90,  y: 215, r: 20, label: 'a tábua da cerca' },
  ],
  espaco: [
    { x: 300, y: 30,  r: 12, label: 'a estrelinha' },
    { x: 292, y: 92,  r: 30, label: 'o anel de Saturno' },
    { x: 200, y: 172, r: 14, label: 'a janelinha do foguete' },
    { x: 54,  y: 54,  r: 10, label: 'a cratera da Lua' },
    { x: 150, y: 142, r: 18, label: 'o planetinha' },
    { x: 200, y: 214, r: 18, label: 'a cor da chama' },
    { x: 118, y: 86,  r: 20, label: 'a estrela cadente' },
  ],
};

let dLevel = 'facil';
let dScene = 'praia';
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

// ---------- CENAS (SVG 400x300; side 'A' original, 'B' com as diferenças) ----------
function scenePraia(side, u){
  const B = side === 'B';
  let rays = '';
  for(let i = 0; i < 8; i++){
    const a = i * Math.PI / 4;
    const x1 = 332 + 34 * Math.cos(a), y1 = 52 + 34 * Math.sin(a);
    const x2 = 332 + 45 * Math.cos(a), y2 = 52 + 45 * Math.sin(a);
    rays += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#F5B81D" stroke-width="5" stroke-linecap="round"/>`;
  }
  return `
  <rect width="400" height="195" fill="#79CFF2"/>
  <rect y="195" width="400" height="48" fill="#2FA8E0"/>
  <path d="M0 210 Q50 204 100 210 T200 210 T300 210 T400 210" stroke="#BFE9FF" stroke-width="3" fill="none"/>
  <path d="M0 226 Q50 220 100 226 T200 226 T300 226 T400 226" stroke="#BFE9FF" stroke-width="3" fill="none"/>
  <rect y="243" width="400" height="57" fill="#F7DC9A"/>
  <g>${B ? '' : rays}<circle cx="332" cy="52" r="30" fill="#FFD93D"/><circle cx="323" cy="48" r="3" fill="#8A5A2B"/><circle cx="341" cy="48" r="3" fill="#8A5A2B"/><path d="M324 60 Q332 66 340 60" stroke="#8A5A2B" stroke-width="2.5" fill="none" stroke-linecap="round"/></g>
  <g fill="#fff"><circle cx="55" cy="48" r="16"/><circle cx="72" cy="40" r="20"/><circle cx="90" cy="48" r="15"/></g>
  ${B ? '' : '<g fill="#fff"><circle cx="182" cy="32" r="12"/><circle cx="196" cy="26" r="15"/><circle cx="210" cy="32" r="11"/></g>'}
  <g fill="#fff"><circle cx="243" cy="95" r="12"/><circle cx="256" cy="89" r="14"/><circle cx="269" cy="95" r="11"/></g>
  <line x1="112" y1="150" x2="112" y2="245" stroke="#8A5A2B" stroke-width="5" stroke-linecap="round"/>
  <clipPath id="umb-${u}"><path d="M57 150 A55 55 0 0 1 167 150 Z"/></clipPath>
  <g clip-path="url(#umb-${u})"><rect x="57" y="95" width="28" height="55" fill="#E84B3C"/><rect x="85" y="95" width="27" height="55" fill="#FFC93D"/><rect x="112" y="95" width="28" height="55" fill="#E84B3C"/><rect x="140" y="95" width="27" height="55" fill="#FFC93D"/></g>
  <path d="M57 150 A55 55 0 0 1 167 150" stroke="#B03A2E" stroke-width="3" fill="none"/>
  <path d="M352 245 C348 200 350 160 358 125" stroke="#8A5A2B" stroke-width="7" fill="none" stroke-linecap="round"/>
  <g stroke="#2FA84F" stroke-width="6" fill="none" stroke-linecap="round"><path d="M358 125 Q330 105 305 118"/><path d="M358 125 Q340 100 315 100"/><path d="M358 125 Q385 100 410 108"/><path d="M358 125 Q380 110 398 118"/></g>
  <circle cx="350" cy="132" r="6" fill="#8A5A2B"/>${B ? '' : '<circle cx="362" cy="130" r="6" fill="#8A5A2B"/>'}
  <path d="M190 238 L220 238 L216 268 L194 268 Z" fill="${B ? '#2F80ED' : '#E84B3C'}"/>
  <path d="M193 238 A12 10 0 0 1 217 238" stroke="#7A4A21" stroke-width="3" fill="none"/>
  <ellipse cx="205" cy="238" rx="14" ry="5" fill="#F7DC9A"/>
  ${B ? '' : `<clipPath id="ball-${u}"><circle cx="272" cy="256" r="16"/></clipPath><g clip-path="url(#ball-${u})"><circle cx="272" cy="256" r="16" fill="#FF5A5A"/><rect x="260" y="244" width="9" height="26" fill="#fff" transform="rotate(20 272 256)"/><rect x="278" y="244" width="9" height="26" fill="#FFD93D" transform="rotate(20 272 256)"/></g><circle cx="272" cy="256" r="16" fill="none" stroke="#D94F3D" stroke-width="2"/>`}
  ${B ? '' : `<g><ellipse cx="62" cy="266" rx="16" ry="10" fill="#FF7A45"/><circle cx="44" cy="258" r="6" fill="#FF7A45"/><circle cx="80" cy="258" r="6" fill="#FF7A45"/><line x1="56" y1="256" x2="56" y2="250" stroke="#FF7A45" stroke-width="2"/><line x1="68" y1="256" x2="68" y2="250" stroke="#FF7A45" stroke-width="2"/><circle cx="56" cy="248" r="3.5" fill="#fff"/><circle cx="68" cy="248" r="3.5" fill="#fff"/><circle cx="56" cy="248" r="1.6" fill="#222"/><circle cx="68" cy="248" r="1.6" fill="#222"/></g>`}
  ${B ? '' : `<polygon points="${starPts(322, 266, 14, 6)}" fill="#FF9F1C" stroke="#E07B00" stroke-width="2"/>`}
  <path d="M138 274 A12 12 0 0 1 162 274 Z" fill="#FFB6C1"/><path d="M150 274 L144 264 M150 274 L150 262 M150 274 L156 264" stroke="#E88AA0" stroke-width="2"/>`;
}

function sceneFazenda(side, u){
  const B = side === 'B';
  return `
  <rect width="400" height="200" fill="#8ED0F7"/>
  <rect y="200" width="400" height="100" fill="#7CC24A"/>
  <ellipse cx="80" cy="205" rx="120" ry="18" fill="#6DB33F"/>
  <circle cx="60" cy="48" r="26" fill="#FFD93D"/><circle cx="52" cy="44" r="2.6" fill="#8A5A2B"/><circle cx="68" cy="44" r="2.6" fill="#8A5A2B"/><path d="M53 55 Q60 60 67 55" stroke="#8A5A2B" stroke-width="2.2" fill="none" stroke-linecap="round"/>
  <g fill="#fff"><circle cx="168" cy="42" r="13"/><circle cx="182" cy="36" r="16"/><circle cx="196" cy="42" r="12"/></g>
  <g fill="#fff"><circle cx="288" cy="58" r="11"/><circle cx="300" cy="52" r="14"/><circle cx="312" cy="58" r="10"/></g>
  <rect x="235" y="140" width="115" height="85" fill="#D94F3D"/>
  <path d="M225 140 L292 100 L360 140 Z" fill="${B ? '#2F80ED' : '#8A5A2B'}"/>
  <rect x="278" y="175" width="28" height="50" fill="#FFF"/><path d="M292 175 L292 225 M278 200 L306 200" stroke="#D94F3D" stroke-width="2"/>
  <circle cx="292" cy="158" r="9" fill="#FFF" stroke="#8A5A2B" stroke-width="2"/>
  <g fill="#B07A45"><rect x="30" y="208" width="6" height="36"/><rect x="70" y="208" width="6" height="36"/><rect x="110" y="208" width="6" height="36"/><rect x="150" y="208" width="6" height="36"/></g>
  <rect x="20" y="212" width="50" height="6" fill="#C08A4E"/>${B ? '' : '<rect x="70" y="212" width="40" height="6" fill="#C08A4E"/>'}<rect x="110" y="212" width="50" height="6" fill="#C08A4E"/>
  <rect x="20" y="230" width="140" height="6" fill="#C08A4E"/>
  <g><ellipse cx="95" cy="190" rx="34" ry="20" fill="#fff" stroke="#C9C9C9" stroke-width="2"/>${B ? '' : '<ellipse cx="82" cy="182" rx="9" ry="6" fill="#222"/>'}<ellipse cx="108" cy="196" rx="7" ry="5" fill="#222"/><circle cx="128" cy="178" r="12" fill="#fff" stroke="#C9C9C9" stroke-width="2"/><ellipse cx="132" cy="182" rx="7" ry="5" fill="#FFB6C1"/><rect x="72" y="204" width="6" height="16" fill="#fff" stroke="#C9C9C9"/><rect x="86" y="206" width="6" height="16" fill="#fff" stroke="#C9C9C9"/><rect x="104" y="206" width="6" height="16" fill="#fff" stroke="#C9C9C9"/><rect x="116" y="204" width="6" height="16" fill="#fff" stroke="#C9C9C9"/><path d="M62 186 Q52 190 54 202" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/></g>
  ${B ? '' : `<g><ellipse cx="168" cy="238" rx="13" ry="10" fill="#fff"/><circle cx="178" cy="226" r="7" fill="#fff"/><circle cx="174" cy="219" r="3" fill="#E84B3C"/><circle cx="178" cy="218" r="3" fill="#E84B3C"/><path d="M185 226 L191 228 L185 230 Z" fill="#F59E0B"/><path d="M164 246 L164 254 M172 246 L172 254" stroke="#F59E0B" stroke-width="2"/></g>`}
  <g><ellipse cx="305" cy="242" rx="24" ry="14" fill="#FFB6C1"/><circle cx="326" cy="236" r="10" fill="#FFB6C1"/><ellipse cx="330" cy="238" rx="4" ry="3" fill="#F28AA5"/><path d="M318 228 L322 220 L326 228 Z" fill="#FFB6C1"/><rect x="288" y="252" width="5" height="10" fill="#FFB6C1"/><rect x="300" y="252" width="5" height="10" fill="#FFB6C1"/><path d="M282 240 q-8 2 -6 8" stroke="#F28AA5" stroke-width="2.5" fill="none"/></g>
  <rect x="362" y="165" width="10" height="40" fill="#8A5A2B"/>
  <g fill="#3E9B4F"><circle cx="350" cy="150" r="20"/><circle cx="372" cy="142" r="24"/><circle cx="388" cy="155" r="18"/></g>
  <circle cx="352" cy="140" r="5" fill="#E84B3C"/>${B ? '' : '<circle cx="372" cy="132" r="5" fill="#E84B3C"/>'}<circle cx="384" cy="152" r="5" fill="#E84B3C"/>
  ${B ? '' : `<g><rect x="14" y="238" width="38" height="28" rx="6" fill="#F2C94C"/><path d="M22 252 q6 -8 12 0 q6 8 12 0" stroke="#D9A62E" stroke-width="2" fill="none"/></g>`}
  <g><path d="M205 262 L205 274" stroke="#2FA84F" stroke-width="3"/><g fill="#FF7AB8"><circle cx="205" cy="256" r="4"/><circle cx="199" cy="260" r="4"/><circle cx="211" cy="260" r="4"/><circle cx="201" cy="265" r="4"/><circle cx="209" cy="265" r="4"/></g><circle cx="205" cy="261" r="3" fill="#FFD93D"/></g>
  ${B ? '' : `<g><path d="M232 272 L232 282" stroke="#2FA84F" stroke-width="3"/><g fill="#B388FF"><circle cx="232" cy="266" r="4"/><circle cx="226" cy="270" r="4"/><circle cx="238" cy="270" r="4"/><circle cx="228" cy="275" r="4"/><circle cx="236" cy="275" r="4"/></g><circle cx="232" cy="271" r="3" fill="#FFD93D"/></g>`}
  <g><path d="M352 272 L352 282" stroke="#2FA84F" stroke-width="3"/><g fill="#FF9F1C"><circle cx="352" cy="266" r="4"/><circle cx="346" cy="270" r="4"/><circle cx="358" cy="270" r="4"/><circle cx="348" cy="275" r="4"/><circle cx="356" cy="275" r="4"/></g><circle cx="352" cy="271" r="3" fill="#FFD93D"/></g>`;
}

function sceneEspaco(side, u){
  const B = side === 'B';
  const stars = [[40,40,2.5,'#fff'],[120,25,2,'#fff'],[200,60,2.5,'#FFE98A'],[360,80,2.5,'#fff'],[90,120,2,'#fff'],[250,140,2,'#FFE98A'],[330,180,2.5,'#fff'],[60,200,2,'#fff'],[180,220,2,'#FFE98A'],[280,240,2.5,'#fff'],[370,250,2,'#fff']];
  let starSvg = stars.map(s => `<circle cx="${s[0]}" cy="${s[1]}" r="${s[2]}" fill="${s[3]}"/>`).join('');
  if(!B) starSvg += '<circle cx="300" cy="30" r="2" fill="#fff"/>';
  return `
  <rect width="400" height="300" fill="#1B2A52"/>
  ${starSvg}
  <circle cx="62" cy="62" r="24" fill="#F5F0DC"/>${B ? '' : '<circle cx="54" cy="54" r="5" fill="#D8D0B4"/>'}<circle cx="70" cy="68" r="4" fill="#D8D0B4"/><circle cx="66" cy="48" r="3" fill="#D8D0B4"/>
  <circle cx="292" cy="92" r="26" fill="#E8B04B"/>${B ? '' : '<ellipse cx="292" cy="92" rx="42" ry="10" fill="none" stroke="#F2D492" stroke-width="5" transform="rotate(-20 292 92)"/>'}
  ${B ? '' : `<g><circle cx="150" cy="142" r="16" fill="#E06A4F"/><ellipse cx="146" cy="138" rx="5" ry="3" fill="#C95540"/></g>`}
  <circle cx="332" cy="202" r="22" fill="#4FA8E0"/><ellipse cx="326" cy="196" rx="7" ry="4" fill="#58B368"/><ellipse cx="338" cy="208" rx="6" ry="4" fill="#58B368"/>
  <path d="M200 130 L214 160 L214 200 L186 200 L186 160 Z" fill="#F2F2F2"/>
  <path d="M200 130 L214 160 L186 160 Z" fill="#E84B3C"/>
  ${B ? '' : '<circle cx="200" cy="172" r="8" fill="#7ED0F7" stroke="#2F80ED" stroke-width="2"/>'}
  <path d="M186 185 L172 205 L186 200 Z" fill="#E84B3C"/><path d="M214 185 L228 205 L214 200 Z" fill="#E84B3C"/>
  <path d="M192 200 L200 228 L208 200 Z" fill="${B ? '#37B6FF' : '#FF9F1C'}"/>
  ${B ? '' : `<g stroke="#fff" stroke-width="3" stroke-linecap="round"><line x1="95" y1="70" x2="132" y2="98"/><line x1="105" y1="64" x2="128" y2="84"/></g><circle cx="135" cy="100" r="4" fill="#fff"/>`}`;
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
  const build = SCENE_BUILDERS[dScene];
  dSvgA.innerHTML = build('A', 'A') + '<g class="marks"></g><g class="hint-layer"></g>';
  dSvgB.innerHTML = build('B', 'B') + '<g class="marks"></g><g class="hint-layer"></g>';
}

function svgPoint(svg, evt){
  const r = svg.getBoundingClientRect();
  return {
    x: (evt.clientX - r.left) / r.width * 400,
    y: (evt.clientY - r.top) / r.height * 300,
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

// ---------- Init ----------
initCommon('ache-as-diferencas');
startRound();
