// ============================================================
// Lógica específica do jogo — flappy-letras
// (depende de word-bank.js e shared-utils.js já carregados antes)
// ============================================================

// ================= LETRA VOADORA (voar + soletrar palavras) =================
const fScoreText = document.getElementById('fScoreText');
const fLivesText = document.getElementById('fLivesText');
const fRestartBtn = document.getElementById('fRestartBtn');
const fTargetImg = document.getElementById('fTargetImg');
const fWordProgress = document.getElementById('fWordProgress');
const fCanvasWrap = document.getElementById('fCanvasWrap');
const fCanvas = document.getElementById('fCanvas');
const ctx = fCanvas.getContext('2d');
const fStartOverlay = document.getElementById('fStartOverlay');
const fWordCompleteOverlay = document.getElementById('fWordCompleteOverlay');
const fGameOverOverlay = document.getElementById('fGameOverOverlay');
const fGameOverRestartBtn = document.getElementById('fGameOverRestartBtn');

// ---------- Níveis (cada um com o seu céu) ----------
const LEVELS = {
  facil:   {gravity:1250, jump:-380, bubbleSpeed:130, spawnInterval:1300, maxWait:4200, theme:'dia'},
  medio:   {gravity:1500, jump:-410, bubbleSpeed:175, spawnInterval:1000, maxWait:3600, theme:'tarde'},
  dificil: {gravity:1650, jump:-430, bubbleSpeed:215, spawnInterval:850,  maxWait:3200, theme:'noite'},
};
const THEMES = {
  dia:   {sky:['#38A9F5', '#A5E1FF', '#E8F9FF'], sun:'#FFE066', glow:'rgba(255,224,102,.55)', cloud:'rgba(255,255,255,.95)',
          far:'#8FD3C1', mid:'#5CBF7A', tree:'#2F9E5B', ground:'#7AD15A', ground2:'#4FA83A', dirt:'#B7793F', stars:false},
  tarde: {sky:['#5B4BB7', '#F27A7D', '#FFD08A'], sun:'#FFF1B8', glow:'rgba(255,184,107,.65)', cloud:'rgba(255,224,214,.9)',
          far:'#A4628E', mid:'#7C4A7E', tree:'#55356A', ground:'#8E9E4A', ground2:'#6B7B34', dirt:'#8A5236', stars:false},
  noite: {sky:['#0B1033', '#1D2A6B', '#3D4FA3'], sun:'#F4F6FF', glow:'rgba(180,196,255,.4)', cloud:'rgba(150,165,225,.35)',
          far:'#2A3670', mid:'#1B2456', tree:'#101840', ground:'#2E6B63', ground2:'#1F4C49', dirt:'#3A2C4A', stars:true},
};
const BUBBLE_COLORS = ['#FF5D73', '#14B8A6', '#F59E0B', '#22C55E', '#8B5CF6', '#F97316', '#EC4899'];
let fLevel = 'facil';

function wordPoolFor(level){
  if(level === 'dificil'){ const p = ALL_WORDS.filter(w => w.word.length >= 8); if(p.length >= 5) return p; }
  return level === 'facil'
    ? ALL_WORDS.filter(w => w.word.length <= 6)
    : ALL_WORDS.filter(w => w.word.length >= 7);
}

// ---------- Figuras do passarinho (todas olhando para a direita) ----------
const BIRD_ART = {};
['cima', 'meio', 'baixo', 'tonto'].forEach(k=>{
  BIRD_ART[k] = new Image();
  BIRD_ART[k].src = `assets/images/passaro/${k}.webp`;
});

// ---------- Estado do jogo ----------
let CW = 640, CH = 400;            // tamanho "do jogo" (muda no celular em pé; ver fitSize)
let FLOOR = CH - 30;               // onde começa o chão
let phase = 'idle'; // 'idle' | 'playing' | 'celebrating' | 'falling' | 'over'
let lastTime = null;
let clock = 0;
let scroll = 0;
let bird = {x:110, y:CH/2, vy:0, r:20};
let flapT = 9;                     // tempo desde a última batida de asa
let bubbles = [];
let hearts = [];
let popEffects = [];
let parts = [];                    // penas, brilhos e estouros
let shake = 0, flash = 0;
let streak = 0;                    // letras certas seguidas
let spawnTimer = 0;
let heartSpawnTimer = 0;
let heartSpawnInterval = 9000 + Math.random()*5000;
let waitSinceCorrect = 0;
let score = 0;
const MAX_LIVES = 5;
let lives = 3;
let currentWordObj = null;
let filledSlots = [];
let neededCounts = {};
let mistakeCount = 0;
let lastWord = null;
let invulnerable = 0;        // segundos de proteção depois de perder uma vida
let wordTimer = null;        // timer da comemoração de palavra completa
const INVULN_TIME = 1.5;
const WORDS_FOR_STAR = 5;
let wordsThisGame = 0;       // palavras completas nesta partida (5 = estrela do nível)

const playTop = 6; // "teto" do jogo (a barra com a palavra fica acima do canvas)

const recordKey = () => 'fp-flappy-recorde-' + fLevel;
const recordOf = () => +(localStorage.getItem(recordKey()) || 0);

document.querySelectorAll('.f-level-btn').forEach(btn=>{
  btn.addEventListener('click', ()=>{
    document.querySelectorAll('.f-level-btn').forEach(b=>b.classList.remove('active'));
    btn.classList.add('active');
    fLevel = btn.dataset.level;
    resetGame();
  });
});
fRestartBtn.addEventListener('click', resetGame);
fGameOverRestartBtn.addEventListener('click', (e)=>{
  e.stopPropagation();
  resetGame();
});
fGameOverRestartBtn.addEventListener('pointerdown', e => e.stopPropagation());

// (a tela cheia agora é a mesma de todos os jogos — ver shared-utils.js)

function updateScoreUI(){ fScoreText.textContent = `${score} pontos`; paintHud(); }
function paintHud(){
  const h = document.getElementById('fHud');
  if(h) h.innerHTML = `<span class="f-hearts">${'<i></i>'.repeat(Math.max(0, lives))}</span><b>${score}</b>`;
}
function updateLivesUI(){
  paintHud();
  fLivesText.textContent = lives > 0 ? '❤️'.repeat(lives) : '💔';
}

function collectedCountFor(letter){
  const target = currentWordObj.word.toUpperCase();
  let c = 0;
  for(let i=0;i<target.length;i++){ if(target[i]===letter && filledSlots[i]) c++; }
  return c;
}
function remainingNeededLetters(){
  return Object.keys(neededCounts).filter(l => collectedCountFor(l) < neededCounts[l]);
}

function updateProgressUI(){
  const target = currentWordObj.word.toUpperCase();
  fWordProgress.innerHTML = '';
  target.split('').forEach((ch, i)=>{
    const span = document.createElement('span');
    span.className = filledSlots[i] ? 'tile-slot filled tile c' + (i % 7) : 'tile-slot empty';
    span.textContent = ch;
    fWordProgress.appendChild(span);
  });
}

function pickNewWord(){
  const pool = wordPoolFor(fLevel);
  let candidate;
  do{
    candidate = pool[Math.floor(Math.random()*pool.length)];
  } while(pool.length > 1 && lastWord && candidate.word === lastWord);
  lastWord = candidate.word;
  return candidate;
}

function loadWord(){
  currentWordObj = pickNewWord();
  const target = currentWordObj.word.toUpperCase();
  filledSlots = Array(target.length).fill(false);
  neededCounts = {};
  target.split('').forEach(ch => { neededCounts[ch] = (neededCounts[ch]||0) + 1; });
  mistakeCount = 0;
  bubbles = [];
  popEffects = [];
  spawnTimer = 0;
  waitSinceCorrect = 0;
  setArt(fTargetImg, currentWordObj.art, `Ilustração de ${currentWordObj.word.toLowerCase()}`);
  updateProgressUI();
}

function resetGame(){
  clearTimeout(wordTimer);
  invulnerable = 0;
  phase = 'idle';
  lastTime = null;
  score = 0;
  wordsThisGame = 0;
  lives = 3;
  streak = 0;
  shake = flash = 0;
  bird = {x:110, y:CH/2, vy:0, r:20};
  bubbles = [];
  hearts = [];
  popEffects = [];
  parts = [];
  startRecord = recordOf();
  heartSpawnTimer = 0;
  heartSpawnInterval = 9000 + Math.random()*5000;
  document.querySelectorAll('.f-fly').forEach(e => e.remove());
  updateScoreUI();
  updateLivesUI();
  loadWord();
  paintStartCard();
  fWordCompleteOverlay.classList.remove('show');
  fGameOverOverlay.classList.remove('show');
  fStartOverlay.classList.add('show');
}

function paintStartCard(){
  const rec = recordOf();
  const names = {facil:'Fácil', medio:'Médio', dificil:'Difícil'};
  fStartOverlay.querySelector('.f-card-sub').textContent = `${names[fLevel]} · ${rec ? `recorde: ${rec} pontos` : 'faça o primeiro recorde!'}`;
}

function flap(){
  bird.vy = LEVELS[fLevel].jump;
  flapT = 0;
  for(let i = 0; i < 2; i++) parts.push({kind:'feather', x:bird.x - 18, y:bird.y + 6, vx:-60 - Math.random()*60, vy:20 + Math.random()*60, life:.8, rot:Math.random()*6, color:Math.random() < .5 ? '#3B82F6' : '#93C5FD'});
}
function jump(){
  if(phase !== 'idle' && phase !== 'playing') return;
  flap();
}

// ao começar a jogar, o jogo ocupa a tela toda (como o Cipó das Letras e a Tabuada Aventura)
const fGameWin = document.getElementById('gameWindow');
function enterPlayFs(){
  fGameWin.classList.add('f-playing');
  const b = document.getElementById('fsBtn');
  if(b && !fGameWin.classList.contains('is-fs')) b.click();
}
function leavePlayFs(){
  fGameWin.classList.remove('f-playing');
  const b = document.getElementById('fsBtn');
  if(b && fGameWin.classList.contains('is-fs')) b.click();
}
document.getElementById('fExitFs').addEventListener('click', e => { e.stopPropagation(); leavePlayFs(); });
document.getElementById('fExitFs').addEventListener('pointerdown', e => e.stopPropagation());
let fWasFs = false;
new MutationObserver(() => {
  const fs = fGameWin.classList.contains('is-fs');
  if(fWasFs && !fs) fGameWin.classList.remove('f-playing');
  fWasFs = fs;
}).observe(fGameWin, {attributes:true, attributeFilter:['class']});
function startRun(){
  enterPlayFs();
  if(phase !== 'idle') return;
  phase = 'playing';
  lastTime = null;
  fStartOverlay.classList.remove('show');
}

function press(){
  if(phase === 'over'){ resetGame(); return; }
  if(phase === 'falling' || phase === 'celebrating') return;
  startRun();
  jump();
}
fCanvasWrap.addEventListener('pointerdown', e=>{ e.preventDefault(); press(); });
window.addEventListener('keydown', (e)=>{
  if(e.code === 'Space'){
    e.preventDefault();
    press();
  }
});

function spawnBubble(){
  const cfg = LEVELS[fLevel];
  const remaining = remainingNeededLetters();
  const forceCorrect = remaining.length > 0 && waitSinceCorrect >= cfg.maxWait;
  let letter;
  if(remaining.length > 0 && (forceCorrect || Math.random() < 0.4)){
    letter = remaining[Math.floor(Math.random()*remaining.length)];
    waitSinceCorrect = 0;
  } else {
    const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    letter = ALPHABET[Math.floor(Math.random()*ALPHABET.length)];
  }
  const y = randomPlayY();
  bubbles.push({x:CW+30, y, baseY:y, letter, r:25, color:BUBBLE_COLORS[Math.floor(Math.random()*7)], ph:Math.random()*6.28});
}

function spawnHeart(){
  const y = randomPlayY();
  hearts.push({x:CW+30, y, baseY:y, r:22, ph:Math.random()*6.28});
}

// altura aleatória dentro da área visível (abaixo da barra, acima do chão)
function randomPlayY(){
  const top = playTop + 40, bottom = FLOOR - 32;
  return top + Math.random()*Math.max(bottom - top, 1);
}

function burst(x, y, color, n, kind){
  for(let i = 0; i < n; i++){
    const a = i / n * 6.28 + Math.random() * .5, v = 70 + Math.random() * 130;
    parts.push({kind:kind || 'dot', x, y, vx:Math.cos(a)*v, vy:Math.sin(a)*v, life:.55 + Math.random()*.3, rot:a, color});
  }
}
function pop(x, y, text, color, size){ popEffects.push({x, y, text, color, size:size || 24, life:1}); }

// a letra pega voa até o lugar dela na palavra
function flyToSlot(bubble, idx){
  const slot = fWordProgress.children[idx];
  if(!slot || !slot.animate) return;
  const wrap = fCanvasWrap.getBoundingClientRect(), cv = fCanvas.getBoundingClientRect(), to = slot.getBoundingClientRect();
  const x0 = cv.left - wrap.left + bubble.x / CW * cv.width, y0 = cv.top - wrap.top + bubble.y / CH * cv.height;
  const x1 = to.left - wrap.left + to.width / 2, y1 = to.top - wrap.top + to.height / 2;
  const el = document.createElement('span');
  el.className = 'f-fly';
  el.textContent = bubble.letter;
  el.style.background = bubble.color;
  fCanvasWrap.appendChild(el);
  const at = (x, y, s) => `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${s})`;
  slot.classList.add('waiting');
  const anim = el.animate([{transform:at(x0, y0, 1.2)}, {transform:at((x0+x1)/2, Math.min(y0, y1) + 10, 1.5), offset:.45}, {transform:at(x1, y1, .85)}],
    {duration:420, easing:'cubic-bezier(.4,0,.3,1)'});
  const done = ()=>{ el.remove(); slot.classList.remove('waiting'); slot.classList.add('pop'); };
  anim.onfinish = done;
  setTimeout(()=>{ if(el.isConnected) done(); }, 600);
}

function onHeartHit(h){
  burst(h.x, h.y, '#FB7185', 12, 'heart');
  if(lives < MAX_LIVES){
    lives++;
    updateLivesUI();
    ping(true);
    pop(h.x, h.y, '+1 vida', '#F43F5E');
  } else {
    score += 5;
    addPoints(5);
    updateScoreUI();
    pop(h.x, h.y, '+5', '#8B5CF6');
  }
}

function onBubbleHit(bubble){
  const target = currentWordObj.word.toUpperCase();
  const letter = bubble.letter;
  const isWordLetter = neededCounts[letter] !== undefined;
  const stillNeeded = isWordLetter && collectedCountFor(letter) < neededCounts[letter];

  if(stillNeeded){
    const idx = target.split('').findIndex((ch,i)=> ch===letter && !filledSlots[i]);
    filledSlots[idx] = true;
    ping(true);
    streak++;
    burst(bubble.x, bubble.y, '#FDE047', 14, 'star');
    burst(bubble.x, bubble.y, bubble.color, 8);
    pop(bubble.x, bubble.y, streak >= 5 ? 'Incrível!' : streak >= 3 ? 'Muito bem!' : 'Boa!', '#16A34A', streak >= 3 ? 28 : 24);
    updateProgressUI();
    flyToSlot(bubble, idx);
    if(filledSlots.every(Boolean)){
      onWordComplete();
    }
  } else if(isWordLetter){
    // letra repetida que já foi completada: nenhuma penalidade, só um aviso suave
    burst(bubble.x, bubble.y, bubble.color, 8);
    pop(bubble.x, bubble.y, 'Essa já foi!', '#8B5CF6', 20);
  } else {
    mistakeCount++;
    streak = 0;
    ping(false); loseCoins();
    bird.vy = Math.max(bird.vy, 0) + 90;
    burst(bubble.x, bubble.y, '#94A3B8', 10);
    pop(bubble.x, bubble.y, 'Ops!', '#EF4444');
    loseLife(false);
  }
}

function onWordComplete(){
  phase = 'celebrating';
  wordsThisGame++;
  if(wordsThisGame === WORDS_FOR_STAR) levelDone(fLevel, 1, 1);
  const perfect = mistakeCount === 0;
  const earned = 10 + (perfect ? 5 : 0);
  score += earned;
  addPoints(earned);
  updateScoreUI();
  saveRecord();

  collectSticker(currentWordObj.word, earned);
  speak(currentWordObj.word);
  confetti(fCanvasWrap);
  for(let i = 0; i < 4; i++) burst(120 + i*135, 90 + (i%2)*60, BUBBLE_COLORS[i*2], 16, 'star');

  const box = fWordCompleteOverlay.querySelector('.f-card');
  box.innerHTML = `<img class="f-card-art" alt="">
    <div class="f-card-word">${currentWordObj.word.toUpperCase()}</div>
    <div class="f-card-points">+${earned} pontos${perfect ? ' · sem erros! ✨' : ''}</div>
    <div class="f-goal">${goalDots()}</div>`;
  setArt(box.querySelector('img'), currentWordObj.art, '');
  fWordCompleteOverlay.classList.add('show');

  wordTimer = setTimeout(()=>{
    fWordCompleteOverlay.classList.remove('show');
    loadWord();
    bird.y = CH/2; bird.vy = 0;
    hearts = [];
    phase = 'playing';
  }, 2100);
}

// as 5 bolinhas da estrela do nível
function goalDots(){
  const n = Math.min(WORDS_FOR_STAR, wordsThisGame);
  return Array.from({length:WORDS_FOR_STAR}, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('') + `<b class="${n === WORDS_FOR_STAR ? 'on' : ''}">★</b>`;
}

function saveRecord(){
  if(score <= recordOf()) return false;
  try{ localStorage.setItem(recordKey(), score); }catch(e){}
  return true;
}

// Perder uma vida NÃO reinicia mais a palavra nem o jogo — o jogo continua
// até acabarem as vidas. Só quando a última vida acaba é que o passarinho
// entra em queda livre (sem controle) até bater no chão; aí sim aparece a
// tela de "reiniciar".
function loseLife(causedByFloor){
  if(phase !== 'playing' || invulnerable > 0) return;
  lives--;
  streak = 0;
  shake = .3; flash = .3;
  invulnerable = INVULN_TIME; // fica piscando e protegido por um instante
  burst(bird.x, bird.y, '#3B82F6', 9, 'feather');
  updateLivesUI();
  if(lives <= 0){
    if(causedByFloor){
      triggerGameOver();
    } else {
      phase = 'falling';
      bubbles = [];
      hearts = [];
    }
  }
}

function triggerGameOver(){
  phase = 'over';
  ping(false);
  // o recorde vai sendo salvo a cada palavra: é novo se passou o do começo da partida
  saveRecord();
  const newRecord = score > startRecord;
  const box = fGameOverOverlay.querySelector('.f-card');
  box.innerHTML = `<img class="f-card-bird dizzy" src="assets/images/passaro/tonto.webp" alt="">
    <div class="f-card-title">${newRecord ? '🏆 Novo recorde!' : 'Fim do voo!'}</div>
    <div class="f-stats">
      <div><b>${wordsThisGame}</b><small>${wordsThisGame === 1 ? 'palavra' : 'palavras'}</small></div>
      <div><b>${score}</b><small>pontos</small></div>
      <div><b>${Math.max(score, recordOf())}</b><small>recorde</small></div>
    </div>`;
  box.appendChild(fGameOverRestartBtn);
  fGameOverOverlay.classList.add('show');
}

function updateFx(dt){
  for(let i=popEffects.length-1; i>=0; i--){
    popEffects[i].life -= dt*1.2;
    if(popEffects[i].life <= 0) popEffects.splice(i,1);
  }
  for(let i=parts.length-1; i>=0; i--){
    const p = parts[i];
    p.life -= dt;
    p.x += p.vx*dt; p.y += p.vy*dt;
    p.vy += (p.kind === 'feather' ? 60 : 220)*dt;
    p.vx *= 1 - dt*1.6;
    p.rot += dt*(p.kind === 'feather' ? 3 : 7);
    if(p.life <= 0) parts.splice(i,1);
  }
  shake = Math.max(0, shake - dt);
  flash = Math.max(0, flash - dt);
}

function update(dt){
  const cfg = LEVELS[fLevel];
  bird.vy += cfg.gravity*dt;
  bird.y += bird.vy*dt;
  if(invulnerable > 0) invulnerable = Math.max(0, invulnerable - dt);

  if(bird.y - bird.r <= playTop){
    bird.y = playTop + bird.r;
    bird.vy = 0;
    if(phase === 'playing' && invulnerable === 0){
      ping(false);
      loseLife(false);
    }
  } else if(bird.y + bird.r >= FLOOR){
    bird.y = FLOOR-bird.r;
    if(phase === 'playing'){
      // quica de volta para cima (antes ficava preso no chão e perdia
      // todas as vidas de uma vez)
      flap();
      if(invulnerable === 0){
        ping(false);
        loseLife(true);
      }
    } else {
      bird.vy = 0;
      if(phase === 'falling') triggerGameOver();
    }
  }

  if(phase !== 'playing') return;

  spawnTimer += dt*1000;
  waitSinceCorrect += dt*1000;
  if(spawnTimer >= cfg.spawnInterval){
    spawnTimer = 0;
    spawnBubble();
  }

  heartSpawnTimer += dt*1000;
  if(heartSpawnTimer >= heartSpawnInterval){
    heartSpawnTimer = 0;
    heartSpawnInterval = 9000 + Math.random()*5000;
    spawnHeart();
  }

  for(let i=bubbles.length-1; i>=0; i--){
    const b = bubbles[i];
    b.x -= speedNow()*dt;
    b.y = b.baseY + Math.sin(clock*2.4 + b.ph)*4;
    if(b.x < -40){ bubbles.splice(i,1); continue; }
    const dist = Math.hypot(bird.x-b.x, bird.y-b.y);
    if(dist < bird.r+b.r-6){
      bubbles.splice(i,1);
      onBubbleHit(b);
    }
  }

  for(let i=hearts.length-1; i>=0; i--){
    const h = hearts[i];
    h.x -= speedNow()*dt*0.85;
    h.y = h.baseY + Math.sin(clock*3 + h.ph)*7;
    if(h.x < -40){ hearts.splice(i,1); continue; }
    const dist = Math.hypot(bird.x-h.x, bird.y-h.y);
    if(dist < bird.r+h.r-6){
      hearts.splice(i,1);
      onHeartHit(h);
    }
  }
}

// ============================================================
// Desenho
// ============================================================
// números "aleatórios" fixos para o cenário não mudar a cada quadro
const rnd = i => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
const wrapX = (x, span) => ((x % span) + span) % span;

function cloud(x, y, s, color){
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, 20*s, Math.PI*.5, Math.PI*1.5);
  ctx.arc(x + 20*s, y - 14*s, 22*s, Math.PI, Math.PI*1.9);
  ctx.arc(x + 48*s, y - 6*s, 18*s, Math.PI*1.3, Math.PI*.1);
  ctx.arc(x + 62*s, y + 6*s, 14*s, Math.PI*1.5, Math.PI*.5);
  ctx.closePath();
  ctx.fill();
}

function ridge(color, base, amp, speed, k){
  const off = scroll * speed;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, CH);
  for(let x = 0; x <= CW; x += 8){
    const u = (x + off) * k;
    ctx.lineTo(x, base - amp * (.6 * Math.sin(u) + .4 * Math.sin(u * 2.3 + 1.7)));
  }
  ctx.lineTo(CW, CH);
  ctx.closePath();
  ctx.fill();
}

function drawBackground(){
  const th = THEMES[LEVELS[fLevel].theme];
  const g = ctx.createLinearGradient(0, 0, 0, FLOOR);
  g.addColorStop(0, th.sky[0]); g.addColorStop(.6, th.sky[1]); g.addColorStop(1, th.sky[2]);
  ctx.fillStyle = g;
  ctx.fillRect(-10, -10, CW+20, CH+20);

  if(th.stars){
    for(let i = 0; i < 60; i++){
      ctx.globalAlpha = .35 + .65 * Math.abs(Math.sin(clock * (1 + rnd(i+3)) + i));
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(rnd(i) * CW, rnd(i+50) * CH * .65, .6 + rnd(i+9) * 1.3, 0, 6.29); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // sol (ou lua)
  const sx = CW - 105, sy = th.stars ? 72 : LEVELS[fLevel].theme === 'tarde' ? FLOOR - 180 : 70;
  const halo = ctx.createRadialGradient(sx, sy, 20, sx, sy, 100);
  halo.addColorStop(0, th.glow); halo.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(sx, sy, 100, 0, 6.29); ctx.fill();
  ctx.fillStyle = th.sun; ctx.beginPath(); ctx.arc(sx, sy, 34, 0, 6.29); ctx.fill();
  if(th.stars){
    ctx.fillStyle = 'rgba(150,160,200,.45)';
    [[-12,-8,7],[10,6,9],[6,-16,4]].forEach(([x,y,r]) => { ctx.beginPath(); ctx.arc(sx+x, sy+y, r, 0, 6.29); ctx.fill(); });
  }

  for(let i = 0; i < 6; i++){
    const span = CW + 220;
    cloud(wrapX(rnd(i+20)*span - scroll*(.08 + rnd(i)*.08), span) - 110, 46 + rnd(i+7)*Math.max(140, FLOOR - 230), .55 + rnd(i+31)*.65, th.cloud);
  }

  ridge(th.far, FLOOR - 102, 34, .12, .012);
  ridge(th.mid, FLOOR - 52, 22, .3, .017);

  // árvores
  for(let i = 0; i < 11; i++){
    const span = CW + 90, x = wrapX(i * 66 + rnd(i+60)*40 - scroll*.5, span) - 45, h = 30 + rnd(i+70)*34;
    ctx.fillStyle = th.dirt; ctx.fillRect(x - 3, FLOOR - h*.5, 6, h*.5);
    ctx.fillStyle = th.tree;
    ctx.beginPath();
    ctx.arc(x, FLOOR - h*.68, h*.34, 0, 6.29); ctx.arc(x - h*.24, FLOOR - h*.46, h*.25, 0, 6.29); ctx.arc(x + h*.24, FLOOR - h*.46, h*.25, 0, 6.29);
    ctx.fill();
  }

  if(th.stars){ // vagalumes
    for(let i = 0; i < 12; i++){
      const span = CW + 40, x = wrapX(rnd(i+90)*span - scroll*.6, span) - 20 + Math.sin(clock*1.5 + i)*10;
      const y = FLOOR - 120 + rnd(i+91)*100 + Math.cos(clock*2 + i*2)*8;
      ctx.globalAlpha = .3 + .7*Math.abs(Math.sin(clock*2.5 + i));
      ctx.fillStyle = '#FDE68A'; ctx.shadowColor = '#FDE047'; ctx.shadowBlur = 10;
      ctx.beginPath(); ctx.arc(x, y, 2, 0, 6.29); ctx.fill();
    }
    ctx.globalAlpha = 1; ctx.shadowBlur = 0;
  }
}

function drawGround(){
  const th = THEMES[LEVELS[fLevel].theme];
  ctx.fillStyle = th.dirt; ctx.fillRect(-10, FLOOR + 8, CW+20, CH - FLOOR);
  ctx.fillStyle = th.ground2; ctx.fillRect(-10, FLOOR, CW+20, 11);
  ctx.fillStyle = th.ground;
  const off = wrapX(scroll, 24);
  ctx.beginPath();
  ctx.moveTo(-24 - off, FLOOR + 6);
  for(let x = -24 - off; x < CW + 24; x += 24) ctx.quadraticCurveTo(x + 12, FLOOR - 9, x + 24, FLOOR + 6);
  ctx.lineTo(CW + 24, FLOOR + 6);
  ctx.fill();
  for(let i = 0; i < 9; i++){
    const span = CW + 60, x = wrapX(i*78 + rnd(i+40)*40 - scroll, span) - 30, c = BUBBLE_COLORS[i % 7];
    ctx.fillStyle = c;
    for(let k = 0; k < 5; k++){ const a = k/5*6.29; ctx.beginPath(); ctx.arc(x + Math.cos(a)*3.2, FLOOR + 3 + Math.sin(a)*3.2, 2.4, 0, 6.29); ctx.fill(); }
    ctx.fillStyle = '#FEF3C7'; ctx.beginPath(); ctx.arc(x, FLOOR + 3, 2, 0, 6.29); ctx.fill();
  }
  ctx.fillStyle = 'rgba(0,0,0,.14)';
  for(let x = -wrapX(scroll, 46); x < CW; x += 46){ ctx.beginPath(); ctx.ellipse(x + 20, FLOOR + 21, 7, 3, 0, 0, 6.29); ctx.fill(); }
}

// bolha brilhante com a letra
function drawBubble(b){
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.shadowColor = 'rgba(15,23,42,.35)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 4;
  const g = ctx.createRadialGradient(-8, -10, 3, 0, 0, b.r);
  g.addColorStop(0, '#fff'); g.addColorStop(.22, b.color); g.addColorStop(1, b.color);
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, 0, b.r, 0, 6.29); ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.lineWidth = 3.5; ctx.strokeStyle = '#fff'; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.55)';
  ctx.beginPath(); ctx.ellipse(-10, -13, 7, 3.6, -.6, 0, 6.29); ctx.fill();
  ctx.font = "600 29px 'Fredoka', sans-serif";
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round'; ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(15,23,42,.55)';
  ctx.strokeText(b.letter, 0, 2);
  ctx.fillStyle = '#fff'; ctx.fillText(b.letter, 0, 2);
  ctx.restore();
}

function heartPath(x, y, s){
  ctx.beginPath();
  ctx.moveTo(x, y + s*.85);
  ctx.bezierCurveTo(x - s*1.35, y - s*.05, x - s*.75, y - s*1.1, x, y - s*.38);
  ctx.bezierCurveTo(x + s*.75, y - s*1.1, x + s*1.35, y - s*.05, x, y + s*.85);
  ctx.closePath();
}

function drawHeart(h){
  const s = 18 * (1 + Math.sin(clock*7 + h.ph)*.08);
  ctx.save();
  ctx.shadowColor = '#FB7185'; ctx.shadowBlur = 18;
  heartPath(h.x, h.y, s);
  const g = ctx.createLinearGradient(h.x, h.y - s, h.x, h.y + s);
  g.addColorStop(0, '#FF8DA1'); g.addColorStop(1, '#E11D48');
  ctx.fillStyle = g; ctx.fill();
  ctx.shadowBlur = 0; ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.65)';
  ctx.beginPath(); ctx.ellipse(h.x - s*.45, h.y - s*.35, s*.22, s*.12, -.7, 0, 6.29); ctx.fill();
  ctx.restore();
}

function starShape(x, y, R, rot){
  ctx.beginPath();
  for(let i = 0; i < 10; i++){
    const a = rot + i*Math.PI/5, r = i % 2 ? R*.45 : R;
    ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a)*r, y + Math.sin(a)*r);
  }
  ctx.closePath();
}

function drawParts(){
  parts.forEach(p=>{
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life*2));
    ctx.fillStyle = p.color;
    if(p.kind === 'star'){ starShape(p.x, p.y, 7, p.rot); ctx.fill(); }
    else if(p.kind === 'heart'){ heartPath(p.x, p.y, 6); ctx.fill(); }
    else if(p.kind === 'feather'){
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(Math.sin(p.rot)*1.2);
      ctx.beginPath(); ctx.ellipse(0, 0, 8, 3, 0, 0, 6.29); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(8, 0); ctx.stroke();
      ctx.restore();
    }
    else { ctx.beginPath(); ctx.arc(p.x, p.y, 3.5, 0, 6.29); ctx.fill(); }
  });
  ctx.globalAlpha = 1;
}

function birdFrame(){
  if(phase === 'falling' || phase === 'over' || invulnerable > INVULN_TIME - .7) return 'tonto';
  // logo depois do toque as asas batem rápido; depois planam devagar
  if(flapT < .3) return ['baixo', 'meio', 'cima', 'meio'][Math.floor(flapT / .075)] || 'meio';
  if(bird.vy > 220 && phase === 'playing') return 'cima';
  return ['cima', 'meio', 'baixo', 'meio'][Math.floor(clock * 7) % 4];
}

function drawBird(){
  // pisca enquanto está protegido depois de perder uma vida
  if(phase === 'playing' && invulnerable > 0 && Math.floor(invulnerable*10) % 2 === 0) return;
  const hover = phase === 'idle' || phase === 'celebrating' ? Math.sin(clock*3)*5 : 0;
  const angle = phase === 'falling' ? clock*9 : phase === 'playing' ? Math.max(-.35, Math.min(.7, bird.vy/750)) : 0;
  const im = BIRD_ART[birdFrame()];
  ctx.save();
  ctx.translate(bird.x, bird.y + hover);
  // sombra no chão
  ctx.save();
  ctx.globalAlpha = Math.max(.06, .26 - (FLOOR - bird.y)/1500);
  ctx.fillStyle = '#0F172A';
  ctx.beginPath(); ctx.ellipse(0, FLOOR + 4 - bird.y - hover, 22, 5, 0, 0, 6.29); ctx.fill();
  ctx.restore();
  ctx.rotate(angle);
  const squash = flapT < .14 ? 1 - flapT/.14 : 0;
  ctx.scale(1 - squash*.08, 1 + squash*.08);
  if(im.complete && im.naturalWidth){
    const w = 100, h = w * im.naturalHeight / im.naturalWidth;
    ctx.drawImage(im, -w/2, -h/2, w, h);
  } else {
    ctx.fillStyle = '#3B82F6'; ctx.beginPath(); ctx.ellipse(0, 0, 22, 19, 0, 0, 6.29); ctx.fill();
  }
  ctx.restore();
}

function drawPops(){
  popEffects.forEach(p=>{
    const t = 1 - p.life, s = t < .15 ? .5 + t/.15*.6 : 1;
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life*2));
    ctx.translate(Math.max(70, Math.min(CW - 70, p.x)), p.y - 22 - t*34);
    ctx.scale(s, s);
    ctx.font = `600 ${p.size}px 'Fredoka', sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round'; ctx.lineWidth = 6; ctx.strokeStyle = '#fff';
    ctx.strokeText(p.text, 0, 0);
    ctx.fillStyle = p.color; ctx.fillText(p.text, 0, 0);
    ctx.restore();
  });
}

// no celular em pé o céu fica alto, usando a tela toda; deitado é o normal
function fitSize(){
  const tall = fGameWin.classList.contains('f-playing') && fGameWin.classList.contains('is-fs') && innerHeight > innerWidth * 1.15;
  const w = tall ? 440 : 640;
  const h = tall ? Math.round(Math.max(420, Math.min(760, 440 * (innerHeight - 76) / innerWidth))) : 400;
  if(w === CW && h === CH) return;
  const k = h / CH;
  CW = w; CH = h; FLOOR = CH - 30;
  bird.y = Math.max(40, Math.min(FLOOR - 30, bird.y * k));
  bubbles.concat(hearts).forEach(o => { o.baseY = Math.max(46, Math.min(FLOOR - 32, o.baseY * k)); o.y = o.baseY; });
}
// numa tela estreita as letras vêm um pouco mais devagar (dá o mesmo tempo para reagir)
const speedNow = () => LEVELS[fLevel].bubbleSpeed * Math.max(.74, CW / 640);

function fitCanvas(){
  fitSize();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const shown = fCanvas.clientWidth || CW;
  const k = Math.max(1, Math.min(2.5, shown / CW * dpr));
  const w = Math.round(CW*k), h = Math.round(CH*k);
  if(fCanvas.width !== w || fCanvas.height !== h){ fCanvas.width = w; fCanvas.height = h; }
  ctx.setTransform(k, 0, 0, k, 0, 0);
}

function draw(){
  fitCanvas();
  ctx.save();
  if(shake > 0) ctx.translate((Math.random()-.5)*shake*22, (Math.random()-.5)*shake*22);
  drawBackground();
  drawGround();
  hearts.forEach(drawHeart);
  bubbles.forEach(drawBubble);
  drawParts();
  drawBird();
  drawPops();
  ctx.restore();
  if(flash > 0){ ctx.fillStyle = `rgba(239,68,68,${flash*.9})`; ctx.fillRect(0, 0, CW, CH); }
}

let prevTs = null;
function loop(ts){
  const frame = prevTs === null ? 0 : Math.min((ts - prevTs)/1000, .05);
  prevTs = ts;
  clock += frame;
  flapT += frame;
  // o cenário passa devagar na tela de início e acompanha o voo no jogo
  if(phase !== 'over' && phase !== 'falling') scroll += frame * (phase === 'playing' ? LEVELS[fLevel].bubbleSpeed*.6 : 26);
  updateFx(frame);

  const active = (phase === 'playing' || phase === 'falling');
  if(active){
    if(lastTime === null) lastTime = ts;
    const dt = Math.min((ts-lastTime)/1000, 0.033);
    lastTime = ts;
    update(dt);
  } else {
    lastTime = null;
  }
  draw();
  requestAnimationFrame(loop);
}

// ---------- Init ----------
let startRecord = 0;
initCommon('flappy-letras');
resetGame();
requestAnimationFrame(loop);
