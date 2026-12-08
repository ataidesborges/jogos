// ============================================================
// Cipó das Letras — o macaquinho se pendura nas argolas do cipó,
// balança, solta e voa para pegar as letras da palavra, na ordem.
// As camas elásticas do chão (e algumas no ar) fazem ele pular alto.
// (depende de word-bank.js e shared-utils.js)
// ============================================================
const cCanvas = document.getElementById('cCanvas');
const cx = cCanvas.getContext('2d');
const cWrap = document.getElementById('cCanvasWrap');
const cWordEl = document.getElementById('cWord');
const cImg = document.getElementById('cTargetImg');
const cScoreText = document.getElementById('cScoreText');
const cLivesText = document.getElementById('cLivesText');
const cStartOv = document.getElementById('cStartOverlay');
const START_MSG = cStartOv.querySelector('.c-ov-msg').innerHTML;
const cDoneOv = document.getElementById('cWordOverlay');
const cOverOv = document.getElementById('cOverOverlay');

const W = 800, H = 450;
const DPR = Math.min(2, window.devicePixelRatio || 1);
cCanvas.width = W * DPR; cCanvas.height = H * DPR;
cx.setTransform(DPR, 0, 0, DPR, 0, 0);

const GRAV = 1500;          // gravidade (px/s²)
const GROUND = H - 34;      // altura das camas elásticas do chão
const LETTER_COLORS = ['#EF4444', '#F97316', '#EAB308', '#22C55E', '#06B6D4', '#3B82F6', '#8B5CF6', '#EC4899'];

const LEVELS = {
  // letterEvery: uma letra a cada quantas argolas · decoy: chance de uma letra errada perto da certa
  // hole: [chance de buraco, largura mínima, largura máxima] · air: chance de pula-pula no ar
  facil:  {gapMin:200, gapMax:250, reach:330, letterR:27, letterEvery:2, decoy:.3, hole:[.65, 150, 210], air:.14, beast:[16, 24], words:w => w.word.length <= 4},
  medio:  {gapMin:220, gapMax:280, reach:320, letterR:25, letterEvery:2, decoy:.55, hole:[.78, 190, 260], air:.1, beast:[11, 17], words:w => w.word.length >= 5 && w.word.length <= 6},
  dificil:{gapMin:240, gapMax:310, reach:310, letterR:23, letterEvery:2, decoy:.8, hole:[.88, 230, 300], air:.07, beast:[7, 12], words:w => w.word.length >= 6},
};
let level = 'facil';

// ---------- estado ----------
let beasts = [], beastT = 9; // bichos da floresta que atrapalham (arara voando, leãozinho andando)
let phase = 'idle';  // idle | play | word | over
let monkey, anchors, letters, pads, effects, camX, word, slots, next, planIdx, lastAnchorX, lives, score, wordsDone, lastWord, rope, holdDown, mistakes, t;

function pool(){
  const cfg = LEVELS[level];
  const p = ALL_WORDS.filter(w => /^[A-Z]+$/.test(w.word) && cfg.words(w));
  return p.length >= 4 ? p : ALL_WORDS.filter(w => /^[A-Z]+$/.test(w.word));
}
function pickWord(){
  const p = pool();
  let w;
  do { w = p[Math.floor(Math.random() * p.length)]; } while(p.length > 1 && lastWord && w.word === lastWord);
  lastWord = w.word;
  return w;
}

function reset(){
  phase = 'idle';
  t = 0;
  lives = 3; score = 0; wordsDone = 0;
  anchors = []; letters = []; pads = []; effects = []; beasts = []; beastT = 9;
  camX = 0; lastAnchorX = 120; planIdx = 0; groundEnd = 620; segCount = 0; maxCam = 0;
  monkey = {x:150, y:250, px:150, py:250, face:1, spin:0, inv:0, squash:0};
  rope = null; holdDown = false;
  // começo: chão inteiro de cama elástica e a primeira argola
  pads.push({x0:-400, x1:620, y:GROUND, ground:true, boing:0});
  addAnchor(150, 110, 140);
  newWord();
  // já começa pendurado na primeira argola
  rope = {a:anchors[0], len:140, turn:0}; lastAnchor = null;
  monkey.x = monkey.px = 150 - 110; monkey.y = monkey.py = 110 + 87;
  updateHud();
  cOverOv.classList.remove('show'); cDoneOv.classList.remove('show');
  cStartOv.querySelector('.c-ov-msg').innerHTML = START_MSG;
  cStartOv.classList.add('show');
}

function newWord(){
  word = pickWord();
  slots = word.word.split('').map(() => false);
  next = 0; mistakes = 0;
  setArt(cImg, word.art, `Ilustração de ${word.word.toLowerCase()}`);
  // as letras que ainda não apareceram na tela ganham as letras da nova palavra
  relabelAhead();
  paintWord();
}

function paintWord(){
  cWordEl.innerHTML = '';
  word.word.split('').forEach((ch, i) => {
    const s = document.createElement('span');
    s.className = 'c-slot' + (slots[i] ? ' filled' : '');
    if(slots[i]) s.style.background = LETTER_COLORS[i % LETTER_COLORS.length];
    s.textContent = ch;
    cWordEl.appendChild(s);
  });
}
function updateHud(){
  cScoreText.textContent = `${score} pontos`;
  cLivesText.textContent = lives > 0 ? '❤️'.repeat(lives) : '💔';
  // estrelas desta partida: uma por palavra completada
  const st = document.getElementById('cStarsText');
  st.textContent = `⭐ ${wordsDone}`;
  st.setAttribute('aria-label', `${wordsDone} ${wordsDone === 1 ? 'estrela' : 'estrelas'}`);
  document.getElementById('cHud').textContent = `${lives > 0 ? '❤️'.repeat(lives) : '💔'} ⭐${wordsDone} · ${score}`;
}

// ---------- o caminho vai sendo criado à frente ----------
// cada argola tem o seu cipó: curto (dá a volta de 360° fácil) ou comprido (balanço largo)
function addAnchor(x, y, len){ anchors.push({x, y, len:len || 140, glow:0, sway:Math.random() * 6}); lastAnchorX = x; }

// letras que ainda faltam na palavra (pode pegar em qualquer ordem)
const remaining = () => word.word.split('').filter((ch, i) => !slots[i]);
function letterFor(isRight){
  const rest = remaining();
  if(isRight && rest.length) return rest[Math.floor(Math.random() * rest.length)];
  const ABC = 'ABCDEFGHIJLMNOPRSTUVXZ';
  let l;
  do { l = ABC[Math.floor(Math.random() * ABC.length)]; } while(word.word.includes(l));
  return l;
}

let segCount = 0;
// põe uma letra só se ficar longe das outras (letras grudadas confundem e não dá para escolher)
const LETTER_GAP = 150;
function addLetter(x, y, right){
  y = Math.max(175, Math.min(360, y));
  if(letters.some(l => !l.pop && Math.hypot(l.x - x, l.y - y) < LETTER_GAP)) return false;
  letters.push({x, y, ch:letterFor(right), right, col:Math.floor(Math.random() * LETTER_COLORS.length), ph:Math.random() * 6, pop:0});
  return true;
}
let groundEnd = 620, maxCam = 0; // onde acaba o último pula-pula do chão
function extend(){
  const cfg = LEVELS[level];
  while(lastAnchorX < camX + W * 2.2){
    const x = lastAnchorX + cfg.gapMin + Math.random() * (cfg.gapMax - cfg.gapMin);
    const prev = anchors[anchors.length - 1];
    // metade curtos (argola mais baixa, para a volta inteira caber na tela), metade compridos (argola lá no alto)
    const short = Math.random() < .5;
    const len = short ? 75 + Math.random() * 25 : 165 + Math.random() * 45;
    const y = short ? 125 + Math.random() * 40 : 70 + Math.random() * 40;
    addAnchor(x, y, len);
    segCount++;
    // poucas letras: uma a cada algumas argolas, em lugares que pedem pontaria
    if(segCount % cfg.letterEvery === 0){
      const mx = (prev.x + x) / 2 + (Math.random() - .5) * 60;
      const my = 190 + Math.random() * 150;
      const right = Math.random() < .75;
      addLetter(mx, my, right);
      // letra errada no caminho, mas BEM separada da certa (dá para pegar uma sem encostar na outra)
      if(right && Math.random() < cfg.decoy){
        const up = my > 265;
        addLetter(mx + 110 + Math.random() * 40, up ? my - 150 : my + 140, false);
      }
    }
    else if(Math.random() < (lives < 3 ? .22 : .1)){
      // coração para pegar (de vez em quando; aparece mais quando tem poucas vidas)
      const hx = (prev.x + x) / 2, hy = 200 + Math.random() * 130;
      if(!letters.some(l => !l.pop && Math.hypot(l.x - hx, l.y - hy) < LETTER_GAP))
        letters.push({x:hx, y:hy, heart:true, ch:'', right:false, col:0, ph:Math.random() * 6, pop:0});
    }
    // chão: pedaços de pula-pula com buracos de água no meio (cair no buraco perde um coração)
    while(groundEnd < x + 300){
      const [chance, hMin, hMax] = cfg.hole;
      const start = Math.random() < chance ? groundEnd + hMin + Math.random() * (hMax - hMin) : groundEnd + 6;
      groundEnd = start + 140 + Math.random() * 150;
      pads.push({x0:start, x1:groundEnd, y:GROUND, ground:true, boing:0});
    }
    // pula-pula no ar, de vez em quando (em cima de um buraco ajuda a atravessar)
    if(Math.random() < cfg.air){ const ax = (prev.x + x) / 2; pads.push({x0:ax - 45, x1:ax + 45, y:330 + Math.random() * 20, ground:false, boing:0}); }
    pads.sort((a, b) => a.x0 - b.x0);
  }
  // tira o que ficou muito para trás
  // guarda um bom pedaço do caminho de trás (ele pode voltar balançando errado)
  maxCam = Math.max(maxCam, camX);
  const keep = maxCam - 1600;
  anchors = anchors.filter(a => a.x > keep || (rope && rope.a === a));
  letters = letters.filter(l => l.x > keep);
  pads = pads.filter(p => p.x1 > keep);
}

// as letras certas que ainda não apareceram são refeitas para a próxima letra
function relabelAhead(){
  planIdx = 0;
  letters.forEach(l => {
    if(l.x > camX + W + 20 && !l.pop && !l.heart){ l.ch = letterFor(l.right); }
  });
  // e se nenhuma letra certa estiver logo ali, a próxima vira a certa
  ensureNextVisible();
}
function ensureNextVisible(){
  // se nenhuma letra que falta estiver logo ali na frente, uma letra "certa" vira uma que falta
  if(!word || next >= word.word.length) return;
  const rest = remaining();
  const soon = letters.filter(l => !l.pop && !l.heart && l.x > monkey.x + 40 && l.x < monkey.x + W * 1.3);
  if(!soon.some(l => rest.includes(l.ch))){
    const l = soon.find(l => l.right) || soon[soon.length - 1];
    if(l){ l.ch = rest[Math.floor(Math.random() * rest.length)]; l.right = true; }
  }
}

// ---------- controles: segurar = pendurar; soltar = voar ----------
let lastAnchor = null, lastLen = 140; // a argola que ele acabou de soltar e o tamanho do cipó
function closest(list){
  const m = monkey;
  let best = null, bd = 1e9;
  list.forEach(a => { const d = Math.hypot(a.x - m.x, a.y - m.y); if(d < bd){ bd = d; best = a; } });
  return best;
}
function nearestAnchor(){
  // Igual gancho: gruda na argola mais perto NA HORA de apertar.
  // Só não volta para argolas que ficaram para trás da última que ele usou.
  if(lastAnchor && anchors.includes(lastAnchor)) return closest(anchors.filter(a => a.x >= lastAnchor.x - 1)) || lastAnchor;
  return closest(anchors);
}
function press(){
  if(phase === 'over') return;
  if(phase === 'idle'){ start(); return; }
  if(phase === 'ready'){ resume(); return; }
  if(phase === 'word') return;
  holdDown = true;
  grab();
}
// gruda na argola mais perto (chamado ao apertar e, enquanto estiver apertado, a cada quadro)
let noGrab = 0;
function grab(){
  if(phase !== 'play' || rope || noGrab > 0) return;
  const a = nearestAnchor();
  if(a){
    // começa do tamanho da distância (sem teletransporte) e vai puxando até o tamanho do cipó dessa argola
    rope = {a, len:Math.max(70, Math.hypot(a.x - monkey.x, a.y - monkey.y)), target:a.len, turn:0};
    tone([660, 880], .08, 'sine', .05);
    // mantém toda a velocidade do voo: o balanço continua o mesmo arco, sem tranco
    const m = monkey, dx = m.x - a.x, dy = m.y - a.y, d = Math.hypot(dx, dy) || 1;
    const tx = -dy / d, ty = dx / d;
    const vx = m.x - m.px, vy = m.y - m.py, vt = vx * tx + vy * ty;
    const spd = Math.hypot(vx, vy);
    const dir = Math.abs(vt) > 20 * subDt ? Math.sign(vt) : (tx > 0 ? 1 : -1);
    // toda a velocidade vira balanço; se estiver quase parado, um empurrãozinho para nunca ficar travado
    const nv = dir * Math.max(spd, 160 * subDt);
    m.px = m.x - tx * nv; m.py = m.y - ty * nv;
  }
}
let skipRelease = false;
function release(){
  holdDown = false;
  if(skipRelease){ skipRelease = false; return; } // o toque que começou o jogo não solta o cipó
  if(rope && phase === 'play'){
    // soltou: sai voando com a velocidade que tinha (+ um tiquinho)
    const vx = monkey.x - monkey.px, vy = monkey.y - monkey.py;
    monkey.px = monkey.x - vx * 1.05; monkey.py = monkey.y - vy * 1.05;
    lastAnchor = rope.a; lastLen = rope.len;
    rope = null;
    monkey.spin = .001;
  }
}
// ao começar a jogar, o jogo ocupa a tela toda (igual à corrida da Tabuada Aventura)
const gameWin = document.getElementById('gameWindow');
let autoFs = false;
function enterPlayFs(){
  gameWin.classList.add('c-playing');
  const b = document.getElementById('fsBtn');
  if(b && !gameWin.classList.contains('is-fs')){ autoFs = true; b.click(); }
}
function leavePlayFs(){
  gameWin.classList.remove('c-playing');
  const b = document.getElementById('fsBtn');
  if(b && gameWin.classList.contains('is-fs')) b.click();
  autoFs = false;
}
function start(){
  enterPlayFs();
  phase = 'play';
  cStartOv.classList.remove('show');
  holdDown = true; skipRelease = true;
  // já começa balançando para a frente
  const dx = monkey.x - rope.a.x, dy = monkey.y - rope.a.y, d = Math.hypot(dx, dy) || 1;
  monkey.px = monkey.x - dy / d * 320 * subDt; monkey.py = monkey.y + dx / d * 320 * subDt;
  say('Segure para se pendurar no cipó. Solte para voar!', 0.95);
}

// ---------- sons simples ----------
function tone(freqs, dur, type, vol){
  if(!audioEnabled) return;
  try{
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    if(audioCtx.state !== 'running') audioCtx.resume();
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = type || 'sine';
    o.connect(g); g.connect(audioCtx.destination);
    const t0 = audioCtx.currentTime;
    freqs.forEach((f, i) => o.frequency.setValueAtTime(f, t0 + i * dur / freqs.length));
    g.gain.setValueAtTime(vol || .06, t0); g.gain.exponentialRampToValueAtTime(.001, t0 + dur);
    o.start(t0); o.stop(t0 + dur);
  }catch(e){}
}

// ---------- física ----------
let subDt = 1 / 240;
function step(dt){
  subDt = dt;
  const m = monkey;
  const vx = (m.x - m.px), vy = (m.y - m.py);
  m.px = m.x; m.py = m.y;
  // resistência do ar só voando; pendurado no cipó quase não perde força (senão nunca dá a volta de 360°)
  const drag = rope ? .99985 : .999;
  m.x += vx * drag; m.y += vy * drag + GRAV * dt * dt;
  if(rope){
    // o cipó encolhe/estica aos poucos até o tamanho dele (cipó curto = gira mais rápido)
    if(rope.target){ const dl = rope.target - rope.len, sp = 500 * dt; rope.len += Math.max(-sp, Math.min(sp, dl)); }
    // o cipó fica firme (não afrouxa): com bastante embalo dá para dar a volta completa (360°)
    const dx = m.x - rope.a.x, dy = m.y - rope.a.y, d = Math.hypot(dx, dy) || 1;
    m.x = rope.a.x + dx / d * rope.len; m.y = rope.a.y + dy / d * rope.len;
    // conta quanto girou em volta da argola
    const ang = Math.atan2(m.y - rope.a.y, m.x - rope.a.x);
    if(rope.ang !== undefined){
      let da = ang - rope.ang;
      if(da > Math.PI) da -= Math.PI * 2; else if(da < -Math.PI) da += Math.PI * 2;
      rope.turn += da;
      if(Math.abs(rope.turn) >= Math.PI * 2){ rope.turn -= Math.sign(rope.turn) * Math.PI * 2; fullLoop(); }
    }
    rope.ang = ang;
    // quase sem perder força enquanto segura (o embalo vem da queda)
    const k = 1 - .03 * dt;
    m.px = m.x - (m.x - m.px) * k; m.py = m.y - (m.y - m.py) * k;
    // depois da 1ª volta de 360°, o cipó vira "carrossel": empurra para a frente e ele vai pegando velocidade
    // cipó curto: um empurrãozinho mesmo antes da 1ª volta (segurando, ele embala até girar)
    if(rope.loops || rope.len < 115){
      const tx = -(m.y - rope.a.y) / rope.len, ty = (m.x - rope.a.x) / rope.len;
      const vt = (m.x - m.px) * tx + (m.y - m.py) * ty, dir = Math.sign(vt) || 1;
      const push = (rope.loops ? 1400 + 250 * Math.min(rope.loops, 6) : 650) * dt * dt;
      m.px -= tx * dir * push; m.py -= ty * dir * push;
    }
  }
  // fio comprido demais: encostou lá embaixo, solta o cipó (cai no pula-pula ou na água)
  if(rope && m.y + 22 > GROUND - 2){ lastAnchor = rope.a; lastLen = rope.len; rope = null; noGrab = .4; m.py = Math.min(m.py, m.y - 2); }
  // velocidade máxima (para não sair voando demais)
  // (girando no cipó pode ir mais rápido: cada volta de 360° dá mais embalo)
  const nvx = m.x - m.px, nvy = m.y - m.py, sp = Math.hypot(nvx, nvy), max = (rope ? 1600 : 1120) * dt;
  if(sp > max){ m.px = m.x - nvx / sp * max; m.py = m.y - nvy / sp * max; }
  // camas elásticas
  const fall = m.y - m.py;
  if(fall > 0 && !rope){
    for(const p of pads){
      if(m.x > p.x0 - 6 && m.x < p.x1 + 6 && m.py + 22 <= p.y + 2 && m.y + 22 >= p.y){
        m.y = p.y - 22;
        const out = Math.max(fall * .95, (p.ground ? 820 : 900) * dt);  // pula alto
        m.py = m.y + out;
        m.px = m.x - Math.max(m.x - m.px, 90 * dt);                     // e sempre um pouco para a frente
        p.boing = 1; m.squash = 1; m.spin = .001;
        tone([300, 520], .18, 'triangle', .06);
        break;
      }
    }
  }
}

function update(dt){
  t += dt;
  const m = monkey;
  // nos parabéns o macaco fica parado esperando o botão "Próxima fase"
  if(phase === 'play'){
    const N = 4;
    for(let i = 0; i < N; i++) step(dt / N);
  }
  if(m.inv > 0) m.inv -= dt;
  if(m.squash > 0) m.squash = Math.max(0, m.squash - dt * 4);
  const vx = (m.x - m.px);
  if(Math.abs(vx) > .3) m.face = vx > 0 ? 1 : -1;
  if(m.spin){ m.spin += dt * 9; if(m.spin > Math.PI * 2) m.spin = 0; }
  pads.forEach(p => { if(p.boing > 0) p.boing = Math.max(0, p.boing - dt * 3); });

  // câmera segue para a frente
  const target = m.x - W * .38;
  camX += (target - camX) * Math.min(1, dt * 4);
  extend();

  // caiu na água (buraco entre as camas elásticas)
  if(m.y > H + 60 && phase === 'play'){
    tone([400, 250, 150], .4, 'sine', .07);
    effects.push({x:m.x, y:H - 20, text:'💦', life:1, ok:false});
    const back = anchors.filter(a => a.x < m.x).pop() || anchors[0];
    // volta pendurado na argola, já puxado para trás para balançar
    m.x = m.px = back.x - 105; m.y = m.py = back.y + 75;
    rope = {a:back, len:129, turn:0};
    loseLife();
  }

  // pegou uma letra?
  if(phase === 'play'){
    const R = LEVELS[level].letterR;
    for(const l of letters){
      if(l.pop) continue;
      if(Math.hypot(l.x - m.x, l.y + Math.sin(t * 2 + l.ph) * 5 - (m.y - 6)) < R + 15) hitLetter(l);
    }
    // passou da letra certa sem pegar: as próximas são refeitas
    // de vez em quando confere se ainda tem letra que falta pela frente
    if(Math.floor(t * 2) !== Math.floor((t - dt) * 2)) ensureNextVisible();
  }
  // segurando o clique/dedo: gruda assim que uma argola ficar ao alcance
  if(noGrab > 0) noGrab -= dt;
  if(holdDown && !rope) grab();
  anchors.forEach(a => a.glow = 0);
  if(phase === 'play' && !rope){ const a = nearestAnchor(); if(a) a.glow = 1; }
  if(phase === 'play') updateBeasts(dt);
  effects.forEach(e => e.life -= dt * 1.2);
  effects = effects.filter(e => e.life > 0);
}

// deu uma volta completa no cipó!
function fullLoop(){
  score += 3; addPoints(3); updateHud();
  // cada volta completa acelera: o macaco vai pegando velocidade (até o limite)
  const m = monkey;
  m.px = m.x - (m.x - m.px) * 1.18; m.py = m.y - (m.y - m.py) * 1.18;
  rope.loops = (rope.loops || 0) + 1;
  effects.push({x:m.x, y:m.y - 30, text:rope.loops > 1 ? `🔄 ×${rope.loops} +3` : '🔄 +3', life:1.2, ok:true});
  // o som sobe a cada volta seguida
  const up = Math.min(rope.loops - 1, 6) * 60;
  tone([523 + up, 659 + up, 784 + up, 1047 + up], .35, 'triangle', .06);
}

const MAX_LIVES = 5;
function hitLetter(l){
  if(l.heart){
    l.pop = 1;
    if(lives < MAX_LIVES){ lives++; effects.push({x:l.x, y:l.y, text:'+❤️', life:1.2, ok:true}); }
    else { score += 5; addPoints(5); effects.push({x:l.x, y:l.y, text:'+5', life:1.2, ok:true}); }
    updateHud();
    tone([523, 784, 1047], .3, 'sine', .06);
    return;
  }
  // qualquer letra que falta na palavra vai direto para o lugar dela
  const idx = word.word.split('').findIndex((ch, i) => ch === l.ch && !slots[i]);
  l.pop = 1;
  if(idx >= 0){
    slots[idx] = true; next++;
    speakLetter(l.ch);
    tone([660, 990], .15, 'sine', .06);
    effects.push({x:l.x, y:l.y, text:'✓', life:1, ok:true});
    score += 2; addPoints(2);
    paintWord(); updateHud();
    if(next >= word.word.length) wordComplete();
    else ensureNextVisible();
  } else if(word.word.includes(l.ch)){
    // é da palavra, mas já foi completada: não tira coração
    effects.push({x:l.x, y:l.y, text:'✓', life:1, ok:true});
  } else if(monkey.inv <= 0){
    mistakes++;
    ping(false); loseCoins();
    effects.push({x:l.x, y:l.y, text:'✗', life:1, ok:false});
    say('Ops! Essa letra não é da palavra.', 0.95);
    loseLife();
  }
}

// ============================================================
// Bichos da floresta (de vez em quando): encostar tira um coração
// ============================================================
function updateBeasts(dt){
  const cfg = LEVELS[level], m = monkey;
  beastT -= dt;
  if(beastT <= 0 && beasts.length < 2){
    beastT = cfg.beast[0] + Math.random() * (cfg.beast[1] - cfg.beast[0]);
    // (a arara voando foi tirada; nessas vezes não vem bicho nenhum e o leãozinho continua no mesmo ritmo)
    if(Math.random() < .55){
      // nada
    } else {
      // leãozinho: anda em cima de um pula-pula do chão que ainda vai aparecer
      const pad = pads.find(p => p.ground && p.x0 > camX + W * .8 && p.x1 - p.x0 > 160);
      if(pad) beasts.push({kind:'leao', pad, x:pad.x0 + 40, y:pad.y, vx:55 + Math.random() * 25, ph:0});
      else beastT = 2;
    }
  }
  for(const b of beasts){
    b.ph += dt;
    if(b.kind === 'arara'){
      if(b.warn > 0){ b.warn -= dt; b.x = camX + W + 140; continue; }
      b.x += b.vx * dt; b.y += Math.sin(b.ph * 3) * 30 * dt;
    } else {
      b.x += b.vx * dt;
      if(b.x > b.pad.x1 - 30){ b.x = b.pad.x1 - 30; b.vx = -Math.abs(b.vx); }
      if(b.x < b.pad.x0 + 30){ b.x = b.pad.x0 + 30; b.vx = Math.abs(b.vx); }
      b.y = b.pad.y - 22 + b.pad.boing * 7;
    }
    if(!(b.warn > 0) && m.inv <= 0 && Math.hypot(b.x - m.x, b.y - (m.y - 4)) < (b.kind === 'arara' ? 34 : 36)){
      loseLife();
      tone([300, 180], .3, 'sawtooth', .05);
      effects.push({x:m.x, y:m.y - 30, text:b.kind === 'arara' ? 'Ai! 🦜' : 'Ai! 🦁', life:1, ok:false});
      // empurrãozinho para longe do bicho
      if(!rope){ const dir = m.x < b.x ? -1 : 1; m.px = m.x - dir * 260 * subDt; m.py = m.y + 320 * subDt; }
    }
  }
  beasts = beasts.filter(b => b.warn > 0 || (b.x > camX - 300 && b.x < camX + W + 600));
}

function drawBeast(c, b){
  if(b.kind === 'arara' && b.warn > 0){
    // aviso piscando na borda da tela
    if(Math.floor(b.warn * 6) % 2) return;
    c.fillStyle = 'rgba(239,68,68,.9)'; c.beginPath(); c.arc(W - 26, b.y, 18, 0, 7); c.fill();
    c.fillStyle = '#fff'; c.font = '800 22px Nunito, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('!', W - 26, b.y + 1);
    return;
  }
  const x = b.x - camX, y = b.y;
  if(x < -80 || x > W + 80) return;
  c.save(); c.translate(x, y);
  c.lineJoin = 'round'; c.lineCap = 'round';
  if(b.kind === 'arara'){
    const flap = Math.sin(b.ph * 14);
    // cauda comprida
    c.fillStyle = '#2563EB'; c.strokeStyle = '#1E3A8A'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(12, 2); c.quadraticCurveTo(40, 10, 54, 22); c.quadraticCurveTo(38, 16, 12, 10); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#FACC15'; c.beginPath(); c.moveTo(12, 6); c.quadraticCurveTo(34, 14, 46, 24); c.quadraticCurveTo(32, 18, 12, 12); c.closePath(); c.fill();
    // asa de trás
    c.fillStyle = '#1D4ED8'; c.beginPath(); c.moveTo(4, -2); c.quadraticCurveTo(16, -20 - flap * 14, 30, -24 - flap * 16); c.quadraticCurveTo(22, -6, 10, 4); c.closePath(); c.fill(); c.stroke();
    // corpo vermelho
    c.fillStyle = '#EF4444'; c.strokeStyle = '#7F1D1D';
    c.beginPath(); c.ellipse(0, 2, 18, 12, -.15, 0, 7); c.fill(); c.stroke();
    c.beginPath(); c.arc(-15, -6, 11, 0, 7); c.fill(); c.stroke();
    // rosto branco, olho e bico
    c.fillStyle = '#fff'; c.beginPath(); c.ellipse(-18, -6, 5, 6, 0, 0, 7); c.fill();
    c.fillStyle = '#111'; c.beginPath(); c.arc(-18, -7, 2.4, 0, 7); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(-17.3, -7.8, .9, 0, 7); c.fill();
    c.fillStyle = '#374151'; c.strokeStyle = '#111827';
    c.beginPath(); c.moveTo(-24, -9); c.quadraticCurveTo(-36, -8, -33, 2); c.quadraticCurveTo(-28, -2, -24, -1); c.closePath(); c.fill(); c.stroke();
    // asa da frente (verde e amarela)
    c.fillStyle = '#22C55E'; c.strokeStyle = '#14532D';
    c.beginPath(); c.moveTo(-4, 0); c.quadraticCurveTo(6, -24 - flap * 18, 22, -30 - flap * 20); c.quadraticCurveTo(14, -8, 4, 6); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#FACC15'; c.beginPath(); c.moveTo(0, -2); c.quadraticCurveTo(6, -14 - flap * 10, 14, -18 - flap * 12); c.quadraticCurveTo(8, -6, 2, 2); c.closePath(); c.fill();
  } else {
    // leãozinho andando
    const dir = b.vx > 0 ? 1 : -1, stp = Math.sin(b.ph * 10);
    c.scale(dir, 1);
    // rabo
    c.strokeStyle = '#B45309'; c.lineWidth = 4;
    c.beginPath(); c.moveTo(-18, 2); c.quadraticCurveTo(-30, -6, -28, -16); c.stroke();
    c.fillStyle = '#92400E'; c.beginPath(); c.arc(-28, -17, 4.5, 0, 7); c.fill();
    // patinhas
    c.fillStyle = '#F59E0B'; c.strokeStyle = '#7C2D12'; c.lineWidth = 2;
    [[-12, stp], [-4, -stp], [6, stp], [13, -stp]].forEach(([px, sv]) => { c.beginPath(); c.ellipse(px + sv * 2, 16, 4.5, 6, 0, 0, 7); c.fill(); c.stroke(); });
    // corpo
    c.fillStyle = '#FBBF24'; c.beginPath(); c.ellipse(0, 4, 21, 13, 0, 0, 7); c.fill(); c.stroke();
    // juba
    c.fillStyle = '#B45309';
    c.beginPath();
    for(let k = 0; k < 10; k++){ const a = k / 10 * Math.PI * 2; c.moveTo(20 + Math.cos(a) * 13 + 6.5, -10 + Math.sin(a) * 13); c.arc(20 + Math.cos(a) * 13, -10 + Math.sin(a) * 13, 6.5, 0, 7); }
    c.fill();
    c.beginPath(); c.arc(20, -10, 15, 0, 7); c.fill(); c.strokeStyle = '#7C2D12'; c.stroke();
    // cara
    c.fillStyle = '#FCD34D'; c.beginPath(); c.arc(21, -9, 10.5, 0, 7); c.fill(); c.stroke();
    c.beginPath(); c.arc(14, -19, 3.5, 0, 7); c.fill(); c.beginPath(); c.arc(28, -19, 3.5, 0, 7); c.fill();
    c.fillStyle = '#1F120A'; c.beginPath(); c.ellipse(18, -11, 1.8, 2.3, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(25, -11, 1.8, 2.3, 0, 0, 7); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(18.6, -11.8, .7, 0, 7); c.fill(); c.beginPath(); c.arc(25.6, -11.8, .7, 0, 7); c.fill();
    c.fillStyle = '#7C2D12'; c.beginPath(); c.moveTo(19.5, -6.5); c.lineTo(24.5, -6.5); c.lineTo(22, -4); c.closePath(); c.fill();
    c.strokeStyle = '#7C2D12'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(22, -4); c.quadraticCurveTo(19, -1.5, 17, -3.5); c.moveTo(22, -4); c.quadraticCurveTo(25, -1.5, 27, -3.5); c.stroke();
    c.fillStyle = 'rgba(244,114,182,.5)'; c.beginPath(); c.ellipse(15, -6, 2.2, 1.4, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(29, -6, 2.2, 1.4, 0, 0, 7); c.fill();
  }
  c.restore();
}

function loseLife(){
  if(monkey.inv > 0) return;
  lives--; monkey.inv = 1.5;
  updateHud();
  if(lives <= 0) gameOver();
}

function wordComplete(){
  phase = 'word';
  wordsDone++;
  const earned = 10 + (mistakes === 0 ? 5 : 0);
  score += earned; addPoints(earned); updateHud();
  collectSticker(word.word, earned);
  confetti(cWrap);
  ping(true);
  // completou a palavra: parabéns, ganha uma estrela e avisa que vem a próxima
  say(`Parabéns! ${word.word.toLocaleLowerCase('pt-BR')}! Vamos para a próxima`, 0.9);
  const stars = wordsDone <= 8 ? '⭐'.repeat(wordsDone) : `⭐ × ${wordsDone}`;
  cDoneOv.querySelector('.c-ov-msg').innerHTML =
    `<div class="c-win"><span class="c-win-star">⭐</span>` +
    `<b class="c-win-title">Parabéns!</b>` +
    `<span class="c-win-word">${word.word}</span>` +
    `<small class="c-win-pts">+1 estrela · +${earned} pontos${mistakes === 0 ? ' (sem erros!)' : ''}</small>` +
    `<span class="c-win-stars" aria-label="${wordsDone} ${wordsDone === 1 ? 'estrela' : 'estrelas'}">${stars}</span>` +
    `<button type="button" class="c-win-next" id="cNextBtn">Próxima fase ➜</button></div>`;
  cDoneOv.classList.add('show');
  if(wordsDone === 5) levelDone(level, 1, 1);
  // fica parado nos parabéns até a criança apertar "Próxima fase"
}

function nextWord(){
  if(phase !== 'word') return;
  cDoneOv.classList.remove('show');
  newWord();
  // volta pendurado e PARADO no cipó mais perto (sem cair na água): as estrelas continuam
  const m = monkey;
  const ahead = anchors.filter(a => a.x >= camX + 60 && a.x <= camX + W - 120);
  const a = (ahead.length ? ahead : anchors).reduce((b, x) => Math.abs(x.x - m.x) < Math.abs(b.x - m.x) ? x : b);
  rope = {a, len:a.len, target:a.len, turn:0}; lastAnchor = null; holdDown = false;
  m.x = m.px = a.x; m.y = m.py = a.y + a.len; m.spin = 0;
  beasts = []; noGrab = 0;
  phase = 'ready';
  cStartOv.querySelector('.c-ov-msg').innerHTML = `⭐ ${wordsDone} ${wordsDone === 1 ? 'estrela' : 'estrelas'}<br><small>Toque para continuar</small>`;
  cStartOv.classList.add('show');
}
// tocou depois da próxima fase: começa a balançar (igual ao começo do jogo)
function resume(){
  phase = 'play';
  cStartOv.classList.remove('show');
  cStartOv.querySelector('.c-ov-msg').innerHTML = START_MSG;
  holdDown = true; skipRelease = true;
  // está bem embaixo da argola: um empurrãozinho para a frente
  monkey.px = monkey.x - 320 * subDt; monkey.py = monkey.y;
}
cDoneOv.addEventListener('click', e => {
  if(e.target.closest('#cNextBtn')){ e.stopPropagation(); nextWord(); }
});

function gameOver(){
  phase = 'over';
  rope = null;
  cOverOv.querySelector('.c-ov-msg').innerHTML = `Acabaram os corações!<br><small>⭐ ${wordsDone} ${wordsDone === 1 ? 'estrela' : 'estrelas'} · ${score} pontos</small>`;
  cOverOv.classList.add('show');
  say('Acabaram os corações! Vamos jogar de novo?', 0.95);
}

// ============================================================
// Desenho
// ============================================================

function drawBg(c){
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#7DD3FC'); g.addColorStop(.6, '#BAE6FD'); g.addColorStop(1, '#D9F99D');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  // sol
  c.fillStyle = 'rgba(253,224,71,.9)'; c.beginPath(); c.arc(W - 90, 70, 34, 0, Math.PI * 2); c.fill();
  // nuvens (devagar)
  c.fillStyle = 'rgba(255,255,255,.85)';
  for(let i = 0; i < 5; i++){
    const x = ((i * 260 - camX * .15) % (W + 300) + W + 300) % (W + 300) - 150, y = 50 + (i % 3) * 38;
    c.beginPath(); c.arc(x, y, 22, 0, 7); c.arc(x + 24, y - 8, 26, 0, 7); c.arc(x + 50, y, 20, 0, 7); c.fill();
  }
  // morros e árvores ao fundo
  c.fillStyle = '#86EFAC';
  c.beginPath(); c.moveTo(0, H);
  for(let x = 0; x <= W; x += 20) c.lineTo(x, 330 + Math.sin((x + camX * .3) / 90) * 25);
  c.lineTo(W, H); c.fill();
  for(let i = 0; i < 8; i++){
    const x = ((i * 140 - camX * .45) % (W + 140) + W + 140) % (W + 140) - 70, y = 345;
    c.fillStyle = '#92400E'; c.fillRect(x - 4, y - 30, 8, 34);
    c.fillStyle = i % 2 ? '#22C55E' : '#16A34A';
    c.beginPath(); c.arc(x, y - 44, 24, 0, 7); c.arc(x - 16, y - 30, 16, 0, 7); c.arc(x + 16, y - 30, 16, 0, 7); c.fill();
  }
  // água (aparece nos buracos)
  c.fillStyle = '#38BDF8'; c.fillRect(0, GROUND + 8, W, H);
  c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 2;
  for(let x = -((camX * .9) % 40); x < W; x += 40){ c.beginPath(); c.arc(x, GROUND + 20 + Math.sin(t * 3 + x) * 2, 8, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); }
}

function drawPad(c, p){
  const x0 = p.x0 - camX, x1 = p.x1 - camX, y = p.y + p.boing * 7;
  if(x1 < -20 || x0 > W + 20) return;
  if(p.ground){
    // terra com grama embaixo da cama elástica
    c.fillStyle = '#A16207'; rr(c, x0, p.y + 6, x1 - x0, H - p.y, 10); c.fill();
    c.fillStyle = '#65A30D'; rr(c, x0, p.y + 4, x1 - x0, 12, 6); c.fill();
  } else {
    // perninhas
    c.strokeStyle = '#475569'; c.lineWidth = 4;
    c.beginPath(); c.moveTo(x0 + 12, y + 4); c.lineTo(x0 + 6, y + 26); c.moveTo(x1 - 12, y + 4); c.lineTo(x1 - 6, y + 26); c.stroke();
  }
  // lona colorida, com listras
  const g = c.createLinearGradient(0, y - 6, 0, y + 8);
  g.addColorStop(0, '#F472B6'); g.addColorStop(1, '#BE185D');
  c.fillStyle = g; rr(c, x0, y - 6, x1 - x0, 13, 7); c.fill();
  c.save(); rr(c, x0, y - 6, x1 - x0, 13, 7); c.clip();
  c.fillStyle = 'rgba(253,224,71,.85)';
  for(let x = x0 + 8; x < x1; x += 28) c.fillRect(x, y - 6, 12, 13);
  c.restore();
  c.strokeStyle = '#831843'; c.lineWidth = 2; rr(c, x0, y - 6, x1 - x0, 13, 7); c.stroke();
}

function drawAnchor(c, a){
  const x = a.x - camX, y = a.y;
  if(x < -40 || x > W + 40) return;
  // cipó pendurado do alto, com folhinhas
  c.strokeStyle = '#15803D'; c.lineWidth = 4;
  c.beginPath(); c.moveTo(x, -5); c.quadraticCurveTo(x + 8, y / 2, x, y - 14); c.stroke();
  c.fillStyle = '#22C55E';
  for(let k = 1; k <= 3; k++){ const ly = y * k / 4; c.beginPath(); c.ellipse(x + (k % 2 ? 8 : -6), ly, 7, 4, k % 2 ? .6 : -.6, 0, 7); c.fill(); }
  // cipó solto pendurado na argola, balançando: mostra se é curto ou comprido
  if(!(rope && rope.a === a)){
    const sw = Math.sin(t * 1.6 + a.sway) * a.len * .12, ey = y + 12 + a.len - 18;
    c.lineCap = 'round';
    c.strokeStyle = '#14532D'; c.lineWidth = 4.5;
    c.beginPath(); c.moveTo(x, y + 12); c.quadraticCurveTo(x + sw * .4, y + 12 + a.len * .5, x + sw, ey); c.stroke();
    c.strokeStyle = '#22C55E'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(x, y + 12); c.quadraticCurveTo(x + sw * .4, y + 12 + a.len * .5, x + sw, ey); c.stroke();
    c.fillStyle = '#16A34A';
    c.beginPath(); c.ellipse(x + sw + 5, ey + 2, 8, 4.5, .7, 0, 7); c.fill();
    c.beginPath(); c.ellipse(x + sw - 5, ey + 3, 8, 4.5, -.7, 0, 7); c.fill();
  }
  // brilho quando dá para alcançar
  if(a.glow){
    c.fillStyle = 'rgba(250,204,21,.35)'; c.beginPath(); c.arc(x, y, 26 + Math.sin(t * 8) * 3, 0, 7); c.fill();
  }
  // argola de madeira
  c.strokeStyle = '#78350F'; c.lineWidth = 7; c.beginPath(); c.arc(x, y, 13, 0, 7); c.stroke();
  c.strokeStyle = '#D97706'; c.lineWidth = 4; c.beginPath(); c.arc(x, y, 13, 0, 7); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 13, 3.6, 4.6); c.stroke();
}

function drawLetter(c, l){
  const x = l.x - camX, y = l.y + Math.sin(t * 2 + l.ph) * 5;
  if(x < -40 || x > W + 40) return;
  const R = LEVELS[level].letterR;
  if(l.pop){
    l.pop += .08;
    if(l.pop > 2) return;
    c.globalAlpha = Math.max(0, 2 - l.pop);
  }
  const s = l.pop ? 1 + (l.pop - 1) * .8 : 1;
  c.save(); c.translate(x, y); c.scale(s, s);
  if(l.heart){
    // coração brilhante (dá uma vida)
    const pulse = 1 + Math.sin(t * 5) * .06;
    c.scale(pulse, pulse);
    c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.arc(0, 0, R + 6, 0, 7); c.fill();
    c.beginPath();
    c.moveTo(0, R * .75);
    c.bezierCurveTo(-R * 1.15, -R * .05, -R * .7, -R * 1.05, 0, -R * .45);
    c.bezierCurveTo(R * .7, -R * 1.05, R * 1.15, -R * .05, 0, R * .75);
    c.closePath();
    c.fillStyle = '#F43F5E'; c.fill(); c.strokeStyle = '#9F1239'; c.lineWidth = 3; c.stroke();
    c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.ellipse(-R * .38, -R * .38, R * .2, R * .13, -.6, 0, 7); c.fill();
    c.restore(); c.globalAlpha = 1;
    return;
  }
  c.fillStyle = LETTER_COLORS[l.col]; c.beginPath(); c.arc(0, 0, R, 0, 7); c.fill();
  c.strokeStyle = '#fff'; c.lineWidth = 3; c.stroke();
  c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.ellipse(-R * .35, -R * .45, R * .35, R * .2, -.5, 0, 7); c.fill();
  c.fillStyle = '#fff'; c.font = `700 ${Math.round(R * 1.05)}px Fredoka, sans-serif`;
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.lineWidth = 4; c.strokeStyle = 'rgba(0,0,0,.25)'; c.strokeText(l.ch, 0, 2); c.fillText(l.ch, 0, 2);
  c.restore();
  c.globalAlpha = 1;
}

// macaquinho: os dois braços levantados seguram o cipó com as mãos
const MK = {fur:'#A8662E', fur2:'#7A431B', light:'#F6D3AA', out:'#3B1D0B'};
const HAND = {x:1, y:-40};
const MS = .8;   // tamanho do macaquinho // onde as mãos seguram o cipó (no desenho do macaco)
function mkLimb(c, pts, w){
  // braço/perna: contorno escuro e pelo por cima
  c.lineCap = 'round'; c.lineJoin = 'round';
  [[MK.out, w + 3.4], [MK.fur, w]].forEach(([col, lw]) => {
    c.strokeStyle = col; c.lineWidth = lw;
    c.beginPath(); c.moveTo(pts[0], pts[1]);
    if(pts.length === 6) c.quadraticCurveTo(pts[2], pts[3], pts[4], pts[5]); else c.lineTo(pts[2], pts[3]);
    c.stroke();
  });
}
function mkBall(c, x, y, rx, ry, fill){
  c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fillStyle = fill; c.fill();
  c.strokeStyle = MK.out; c.lineWidth = 1.8; c.stroke();
}
function monkeyPose(){ return rope ? 'hang' : (monkey.y - monkey.py) < 0 ? 'up' : 'fall'; }
function monkeyAngle(){
  const m = monkey;
  if(rope) return Math.atan2(rope.a.x - m.x, m.y - rope.a.y); // cabeça virada para a argola
  if(m.spin) return m.spin * m.face;
  return Math.max(-.35, Math.min(.35, (m.x - m.px) * .01)) * 0;
}
// posição das mãos na tela (para o cipó sair delas)
function handWorld(){
  const m = monkey, a = monkeyAngle(), hx = HAND.x * m.face * MS, hy = HAND.y * MS;
  return {x:m.x + hx * Math.cos(a) - hy * Math.sin(a), y:m.y + hx * Math.sin(a) + hy * Math.cos(a)};
}
function drawMonkey(c){
  const m = monkey, x = m.x - camX, y = m.y;
  if(m.inv > 0 && Math.floor(m.inv * 10) % 2) return;
  const pose = monkeyPose();
  // cipó até as mãos
  if(rope){
    const h = handWorld();
    c.strokeStyle = '#14532D'; c.lineWidth = 4.5; c.lineCap = 'round';
    c.beginPath(); c.moveTo(rope.a.x - camX, rope.a.y + 10); c.lineTo(h.x - camX, h.y); c.stroke();
    c.strokeStyle = '#22C55E'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(rope.a.x - camX, rope.a.y + 10); c.lineTo(h.x - camX, h.y); c.stroke();
  }
  c.save(); c.translate(x, y);
  c.rotate(monkeyAngle());
  const sq = m.squash;
  c.scale(MS * m.face * (1 + sq * .18), MS * (1 - sq * .18));
  const t2 = t * 6;

  // rabo enroladinho
  const tw = Math.sin(t2) * 2;
  c.lineCap = 'round';
  [[MK.out, 7], [MK.fur, 4]].forEach(([col, lw]) => {
    c.strokeStyle = col; c.lineWidth = lw;
    c.beginPath(); c.moveTo(-8, 12);
    c.bezierCurveTo(-24, 18, -32, 2 + tw, -24, -6 + tw);
    c.bezierCurveTo(-18, -11 + tw, -12, -4 + tw, -17, -1 + tw);
    c.stroke();
  });

  // braço de trás e pernas
  const legs = pose === 'hang' ? [[-5, 14, -9, 22, -6, 26], [6, 14, 10, 21, 8, 26]]
            : pose === 'up'   ? [[-5, 14, -12, 18, -14, 24], [6, 14, 12, 18, 15, 23]]
            :                   [[-5, 14, -10, 24, -4, 27], [6, 14, 11, 23, 13, 28]];
  legs.forEach(l => mkLimb(c, l, 6));
  legs.forEach(l => mkBall(c, l[4], l[5] + 1, 4.6, 3.4, MK.light));

  // corpo
  const g = c.createRadialGradient(-3, 0, 2, 0, 6, 15);
  g.addColorStop(0, '#C07B3C'); g.addColorStop(1, MK.fur2);
  c.beginPath(); c.ellipse(0, 6, 11.5, 13, 0, 0, 7); c.fillStyle = g; c.fill();
  c.strokeStyle = MK.out; c.lineWidth = 2; c.stroke();
  c.beginPath(); c.ellipse(1.5, 8.5, 7, 8.5, 0, 0, 7); c.fillStyle = MK.light; c.fill();

  // braços: pendurado = os dois para cima segurando o cipó; voando = abertos
  const arms = pose === 'hang' ? [[-8, -2, -19, -22, HAND.x - 2, HAND.y + 2], [8, -2, 19, -22, HAND.x + 2, HAND.y + 2]]
             : pose === 'up'   ? [[-8, -2, -20, -14, -24, -28], [8, -2, 20, -14, 24, -28]]
             :                   [[-8, -2, -20, -6, -26, -16], [8, -2, 20, -6, 26, -16]];
  arms.forEach(a => mkLimb(c, a, 5.5));

  // cabeça
  const hy = -14;
  [[-13, hy - 1], [15, hy - 1]].forEach(([ex, ey]) => {
    mkBall(c, ex, ey, 6.5, 6.5, MK.fur);
    c.beginPath(); c.arc(ex + (ex < 0 ? .5 : -.5), ey, 3.6, 0, 7); c.fillStyle = '#EBB98C'; c.fill();
  });
  const hg = c.createRadialGradient(-4, hy - 6, 2, 1, hy, 16);
  hg.addColorStop(0, '#C58444'); hg.addColorStop(1, MK.fur2);
  c.beginPath(); c.arc(1, hy, 14, 0, 7); c.fillStyle = hg; c.fill();
  c.strokeStyle = MK.out; c.lineWidth = 2; c.stroke();
  // topetinho
  c.fillStyle = MK.fur2;
  c.beginPath(); c.moveTo(-3, hy - 13); c.quadraticCurveTo(0, hy - 21, 4, hy - 13.5); c.quadraticCurveTo(7, hy - 19, 8, hy - 12); c.fill();
  c.strokeStyle = MK.out; c.lineWidth = 1.5; c.stroke();
  // rosto claro (formato de coração) + focinho
  c.fillStyle = MK.light;
  c.beginPath(); c.ellipse(-3, hy - 1, 6.2, 7.2, -.15, 0, 7); c.ellipse(6, hy - 1, 6.2, 7.2, .15, 0, 7); c.fill();
  c.beginPath(); c.ellipse(1.5, hy + 6.5, 9.5, 6.5, 0, 0, 7); c.fill();
  // olhos grandes com brilho
  const blink = (performance.now() / 1000) % 3.4 < .13;
  [[-3, hy - 2], [6.2, hy - 2]].forEach(([ex, ey]) => {
    if(blink){ c.strokeStyle = MK.out; c.lineWidth = 1.6; c.beginPath(); c.moveTo(ex - 2.5, ey); c.lineTo(ex + 2.5, ey); c.stroke(); return; }
    c.beginPath(); c.ellipse(ex, ey, 3.1, 3.8, 0, 0, 7); c.fillStyle = '#1A0E06'; c.fill();
    c.beginPath(); c.arc(ex + 1, ey - 1.4, 1.2, 0, 7); c.fillStyle = '#fff'; c.fill();
    c.beginPath(); c.arc(ex - .9, ey + 1.3, .55, 0, 7); c.fill();
  });
  // narizinho e boca
  c.fillStyle = '#6B3A1C';
  c.beginPath(); c.ellipse(.5, hy + 4, 1, .8, 0, 0, 7); c.ellipse(3.2, hy + 4, 1, .8, 0, 0, 7); c.fill();
  c.strokeStyle = MK.out; c.lineWidth = 1.5;
  if(pose === 'fall' || pose === 'up'){
    c.beginPath(); c.ellipse(2, hy + 8, 2.6, 2.2, 0, 0, 7); c.fillStyle = '#9F1239'; c.fill(); c.stroke(); // "uhuu!"
  } else {
    c.beginPath(); c.arc(2, hy + 6.5, 3.6, .25, Math.PI - .25); c.stroke();
  }
  c.fillStyle = 'rgba(244,114,182,.55)';
  c.beginPath(); c.ellipse(-6, hy + 5, 2.6, 1.6, 0, 0, 7); c.ellipse(10, hy + 5, 2.6, 1.6, 0, 0, 7); c.fill();

  // mãos por cima de tudo
  arms.forEach(a => mkBall(c, a[4], a[5], 3.6, 3.6, MK.light));
  c.restore();
  c.lineCap = 'butt';
}

function draw(){
  const c = cx;
  drawBg(c);
  pads.forEach(p => drawPad(c, p));
  anchors.forEach(a => drawAnchor(c, a));
  letters.forEach(l => drawLetter(c, l));
  beasts.forEach(b => drawBeast(c, b));
  drawMonkey(c);
  effects.forEach(e => {
    c.globalAlpha = Math.max(0, e.life);
    c.fillStyle = e.ok ? '#16A34A' : '#DC2626';
    c.font = '700 30px Fredoka, sans-serif'; c.textAlign = 'center';
    c.fillText(e.text, e.x - camX, e.y - (1 - e.life) * 40);
    c.globalAlpha = 1;
  });
  // dica na tela
  if(phase === 'play' && t < 6){
    c.globalAlpha = Math.min(1, 6 - t);
    c.fillStyle = 'rgba(15,23,42,.55)'; rr(c, W / 2 - 230, H - 72, 460, 34, 17); c.fill();
    c.fillStyle = '#fff'; c.font = '700 17px Nunito, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('Segure = pendurar no cipó  ·  Solte = voar', W / 2, H - 55);
    c.globalAlpha = 1;
  }
}

let last = null;
function loop(ts){
  if(last === null) last = ts;
  const dt = Math.min(.033, (ts - last) / 1000); last = ts;
  if(phase !== 'idle' && phase !== 'over') update(dt);
  else { t += dt; }
  draw();
  requestAnimationFrame(loop);
}

// ---------- entradas ----------
cWrap.addEventListener('pointerdown', e => {
  if(e.target.closest('button')) return;
  e.preventDefault(); press();
});
// iPhone: segurar o dedo não pode selecionar a tela nem abrir o menu de copiar/lupa
['touchstart', 'touchmove', 'touchend'].forEach(ev => cWrap.addEventListener(ev, e => {
  if(e.target.closest('button')) return;
  e.preventDefault();
}, {passive:false}));
cWrap.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('selectstart', e => { if(phase === 'play' || e.target.closest && e.target.closest('#cCanvasWrap')) e.preventDefault(); });
window.addEventListener('pointerup', release);
window.addEventListener('pointercancel', release);
window.addEventListener('keydown', e => {
  if(e.code !== 'Space' && e.key !== 'ArrowUp') return;
  e.preventDefault();
  if(e.repeat) return;
  press();
});
window.addEventListener('keyup', e => { if(e.code === 'Space' || e.key === 'ArrowUp') release(); });
window.addEventListener('blur', release);

document.querySelectorAll('.c-level-btn').forEach(b => b.addEventListener('click', () => {
  document.querySelectorAll('.c-level-btn').forEach(x => x.classList.remove('active'));
  b.classList.add('active');
  level = b.dataset.level;
  reset();
}));
document.getElementById('cRestartBtn').addEventListener('click', reset);
document.getElementById('cExitFs').addEventListener('click', e => { e.stopPropagation(); leavePlayFs(); });
// saiu da tela cheia pelo botão do site ou pelo Esc: volta a mostrar tudo
let wasFs = false;
new MutationObserver(() => {
  const fs = gameWin.classList.contains('is-fs');
  if(wasFs && !fs) gameWin.classList.remove('c-playing');
  wasFs = fs;
}).observe(gameWin, {attributes:true, attributeFilter:['class']});
document.getElementById('cOverBtn').addEventListener('click', e => { e.stopPropagation(); reset(); });
document.getElementById('cSayWord').addEventListener('click', e => { e.stopPropagation(); if(word) speak(word.word, true); });

initCommon('cipo-das-letras');
reset();
requestAnimationFrame(loop);
