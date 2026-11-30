// ============================================================
// Placa Certa — jogos de ortografia com o personagem da criança.
// Uma página para cada dúvida (R ou RR, S ou SS, S ou Z, G ou J), escolhida
// pelo data-modo do <body>. A palavra aparece com uma lacuna e o personagem
// fica no meio, entre duas placas. A criança toca numa placa e ele vai até lá.
// Acertou: a letra voa para a palavra e ele comemora. Errou: ele fica
// tontinho e a placa certa brilha. Tocar no personagem repete a palavra.
// (depende de word-bank.js, shared-utils.js, ta-personagens.js e turma.js)
// ============================================================

// cada palavra: [antes, resposta, depois]. Só entram palavras em que a opção
// errada NÃO forma outra palavra (por isso não há CARO/CARRO, MURO/MURRO…).
const MODES = {
  'r-ou-rr': {
    opts:['R', 'RR'],
    tip:'Entre duas vogais, o R sozinho tem som fraco. Para o som forte, usamos dois erres.',
    intro:'R ou dois erres? Toque na placa certa!',
    levels:{
      facil:[['TE','RR','A'], ['GA','RR','AFA'], ['CACHO','RR','O'], ['BA','RR','IGA'], ['A','RR','OZ'], ['TO','RR','E'], ['FE','RR','O'],
             ['GI','R','AFA'], ['BA','R','ATA'], ['PE','R','A'], ['A','R','ARA'], ['CO','R','UJA']],
      medio:[['CO','RR','IDA'], ['BEZE','RR','O'], ['CA','RR','OÇA'], ['SE','RR','OTE'], ['MA','RR','ECO'], ['TO','RR','ADA'],
             ['MO','R','ANGO'], ['PI','R','ULITO'], ['JACA','R','É'], ['O','R','ELHA'], ['FA','R','OFA'], ['CENOU','R','A']],
      dificil:[['A','RR','ANHÃO'], ['CA','RR','APATO'], ['BO','RR','ACHA'], ['SO','RR','ISO'], ['FE','RR','UGEM'], ['A','RR','EPIO'],
               ['CA','R','AMELO'], ['PERE','R','ECA'], ['BA','R','ULHO'], ['PA','R','AQUEDAS'], ['TESOU','R','A'], ['ESCO','RR','EGADOR']],
    },
  },
  's-ou-ss': {
    opts:['S', 'SS'],
    tip:'Entre duas vogais, um S sozinho tem som de Z. Para o som de S, usamos dois esses.',
    intro:'Um S ou dois esses? Toque na placa certa!',
    levels:{
      facil:[['CA','S','A'], ['ME','S','A'], ['RO','S','A'], ['VA','S','O'], ['A','S','A'], ['BLU','S','A'],
             ['O','SS','O'], ['MA','SS','A'], ['TO','SS','E'], ['A','SS','ADO'], ['GRO','SS','O'], ['MI','SS','ÃO']],
      medio:[['CAMI','S','A'], ['PE','S','ADO'], ['AVI','S','O'], ['MÚ','S','ICA'], ['BE','S','OURO'], ['CA','S','ACO'],
             ['PÁ','SS','ARO'], ['PÊ','SS','EGO'], ['PA','SS','EIO'], ['VA','SS','OURA'], ['A','SS','OBIO'], ['TO','SS','INDO']],
      dificil:[['PRINCE','S','A'], ['GULO','S','EIMA'], ['CA','S','AMENTO'], ['SOBREME','S','A'], ['CORAJO','S','O'], ['SURPRE','S','A'],
               ['A','SS','INATURA'], ['PA','SS','ARINHO'], ['GIRA','SS','OL'], ['PROFE','SS','ORA'], ['PA','SS','APORTE'], ['A','SS','USTADO']],
    },
  },
  's-ou-z': {
    opts:['S', 'Z'],
    tip:'Entre duas vogais, o S também tem som de Z. É preciso memorizar como se escreve!',
    intro:'S ou Z? Toque na placa certa!',
    levels:{
      facil:[['CA','S','A'], ['ME','S','A'], ['RO','S','A'], ['VA','S','O'], ['BLU','S','A'], ['A','S','A'],
             ['A','Z','UL'], ['','Z','EBRA'], ['','Z','ERO'], ['BU','Z','INA'], ['DO','Z','E'], ['VA','Z','IO']],
      medio:[['PRINCE','S','A'], ['CAMI','S','A'], ['AVI','S','O'], ['MÚ','S','ICA'], ['RAPO','S','A'], ['PE','S','ADO'],
             ['BELE','Z','A'], ['FA','Z','ENDA'], ['TRE','Z','E'], ['BATI','Z','ADO'], ['DE','Z','ENA'], ['VI','Z','INHO']],
      dificil:[['GULO','S','EIMA'], ['SURPRE','S','A'], ['FRAMBOE','S','A'], ['TE','S','OURA'], ['CORAJO','S','O'], ['GOSTO','S','O'],
               ['RIQUE','Z','A'], ['NATURE','Z','A'], ['CERTE','Z','A'], ['AMI','Z','ADE'], ['GENTILE','Z','A'], ['TRANQUILI','Z','AR']],
    },
  },
  'g-ou-j': {
    opts:['G', 'J'],
    tip:'Antes de E e de I, o G e o J têm o mesmo som. É preciso memorizar!',
    intro:'G ou J? Toque na placa certa!',
    levels:{
      facil:[['','G','IRAFA'], ['','G','ELO'], ['','G','ENTE'], ['','G','EMA'], ['','G','IZ'], ['','G','ELATINA'],
             ['','J','EITO'], ['','J','ILÓ'], ['','J','IPE'], ['','J','IBOIA'], ['CAN','J','ICA'], ['BEI','J','INHO']],
      medio:[['','G','ELADEIRA'], ['TI','G','ELA'], ['MÁ','G','ICO'], ['PÁ','G','INA'], ['VIA','G','EM'], ['','G','ENGIVA'],
             ['BERIN','J','ELA'], ['LARAN','J','EIRA'], ['LO','J','ISTA'], ['','J','ERIMUM'], ['CERE','J','EIRA'], ['GOR','J','ETA']],
      dificil:[['RELÓ','G','IO'], ['','G','INÁSTICA'], ['SELVA','G','EM'], ['ESTRAN','G','EIRO'], ['','G','IRASSOL'], ['PERSONA','G','EM'],
               ['MAN','J','ERICÃO'], ['A','J','EITAR'], ['','J','EJUM'], ['LA','J','E'], ['SU','J','EIRA'], ['TRA','J','ETO']],
    },
  },
};
const MODE_ID = document.body.dataset.modo;
const MODE = MODES[MODE_ID];
const ROUNDS = 10;

const $ = id => document.getElementById(id);
const cv = $('pcCanvas'), ctx = cv.getContext('2d');
const W = 960, H = 540, GROUND = 470;
const SIGN_X = [215, 745], SIGN_Y = 255, SIGN_R = 74, MID = 480;

let level = 'facil';
let items = [], idx = 0, score = 0, ok = 0;
let phase = 'start'; // start | ask | go | result | back | end
let cur = null, choice = -1, wasRight = false;
let charX = MID, fromX = MID, toX = MID, moveT = 0, face = 1;
let charState = 'idle', moodT = 0, hopT = 9;
let fill = '', fillT = 0, flyT = -1, shakeT = 0, glowT = 0;
let parts = [];
let t = 0, last = 0;
let nextTimer = 0;

const charId = () => Turma.charId() || 'capivara';

// ---------- começar ----------
function newRound(){
  clearTimeout(nextTimer);
  items = shuffle(MODE.levels[level].map(([a, ans, b]) => ({a, ans, b, word:a + ans + b}))).slice(0, ROUNDS);
  idx = 0; score = 0; ok = 0;
  $('pcEnd').hidden = true;
  loadWord();
}
function loadWord(){
  cur = items[idx];
  choice = -1; fill = ''; fillT = 0; flyT = -1; shakeT = 0; glowT = 0;
  phase = 'ask';
  charState = 'idle';
  $('pcTip').textContent = 'Toque na placa certa! Toque no personagem para ouvir a palavra de novo.';
  $('qProgress').textContent = `Palavra ${idx + 1} de ${items.length}`;
  $('qScore').textContent = roundPts(ok);
  setTimeout(() => speak(cur.word), 250);
}

function choose(i){
  if(phase !== 'ask') return;
  choice = i;
  wasRight = MODE.opts[i] === cur.ans;
  phase = 'go';
  fromX = charX; toX = SIGN_X[i] + (i ? -95 : 95); moveT = 0;
  face = toX > charX ? 1 : -1;
  charState = 'run';
  tone([440, 560], .08, 'triangle', .04);
}
function arrive(){
  phase = 'result';
  if(wasRight){
    flyT = 0;
    charState = 'win'; moodT = 0;
    const earned = 10;
    score += earned; ok++;
    addPoints(earned);
    ping(true);
    burst(SIGN_X[choice], SIGN_Y, 26);
    $('qScore').textContent = roundPts(ok);
    $('pcTip').textContent = `✔ ${cur.word}`;
    setTimeout(() => speak(cur.word), 450);
    nextTimer = setTimeout(goBack, 2100);
  } else {
    shakeT = 0; glowT = 0;
    charState = 'hurt'; moodT = 0;
    ping(false); loseCoins();
    fill = cur.ans; fillT = 0;
    $('pcTip').textContent = `Ops! O certo é ${cur.word}. ${MODE.tip}`;
    say(`Ops! O certo é ${cur.word.toLocaleLowerCase('pt-BR')}.`, 0.95);
    nextTimer = setTimeout(goBack, 3200);
  }
}
function goBack(){
  phase = 'back';
  fromX = charX; toX = MID; moveT = 0;
  face = toX > charX ? 1 : -1;
  charState = 'run';
}
function backHome(){
  idx++;
  if(idx >= items.length) finish();
  else loadWord();
}
function finish(){
  phase = 'end';
  charState = 'win'; moodT = 0;
  const verdict = roundVerdict(ok, items.length);
  noteCard($('pcEnd')); $('pcEnd').classList.add('q-final-over');
  if($('pcEnd').parentElement !== $('gameWindow')) $('gameWindow').appendChild($('pcEnd')); // cobre a janela toda do jogo
  $('pcEnd').querySelector('h2').textContent = verdict;
  $('pcEnd').querySelector('.pc-end-emoji').textContent = ok === items.length ? '🏆' : ok / items.length >= .8 ? '🌟' : ok / items.length >= .5 ? '👍' : '💪';
  $('pcEndText').innerHTML = `<span class="q-final-score"><small>Nota</small><b>${ok}</b></span>`;
  say(`Nota ${ok}!`, 0.95);
  setTimeout(() => { if(levelDone(level, ok, items.length)) rewardSticker(null, 10); }, Math.max(0, speechLeftMs() - 400) + 600);
  $('pcEnd').hidden = false;
  $('qProgress').textContent = 'Fim de jogo';
  confetti($('pcEnd'));
}

// ---------- sons ----------
function tone(freqs, dur, type, vol){
  if(!audioEnabled) return;
  try{
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    if(audioCtx.state !== 'running') audioCtx.resume();
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = type || 'sine'; o.connect(g); g.connect(audioCtx.destination);
    const t0 = audioCtx.currentTime;
    freqs.forEach((f, i) => o.frequency.setValueAtTime(f, t0 + i * dur / freqs.length));
    g.gain.setValueAtTime(vol || .05, t0); g.gain.exponentialRampToValueAtTime(.001, t0 + dur);
    o.start(t0); o.stop(t0 + dur);
  }catch(e){}
}

// ---------- animação ----------
const ease = x => x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
function update(dt){
  t += dt; moodT += dt; hopT += dt;
  if(phase === 'go' || phase === 'back'){
    moveT = Math.min(1, moveT + dt / .75);
    charX = fromX + (toX - fromX) * ease(moveT);
    if(moveT >= 1){
      charState = 'idle';
      if(phase === 'go') arrive(); else { face = 1; backHome(); }
    }
  }
  if(flyT >= 0){
    flyT += dt / .55;
    if(flyT >= 1){ flyT = -1; fill = cur.ans; fillT = 0; burst(MID, 92, 18); tone([660, 880, 1100], .25, 'triangle', .05); }
  }
  if(fill) fillT += dt;
  if(phase === 'result' && !wasRight){ shakeT += dt; glowT += dt; }
  if(phase === 'result' && moodT > 1.1 && charState !== 'idle') charState = 'idle';
  parts.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 600 * dt; p.life -= dt; });
  parts = parts.filter(p => p.life > 0);
}
function burst(x, y, n){
  const cols = ['#EF4444', '#F59E0B', '#22C55E', '#3B82F6', '#A855F7', '#EC4899'];
  for(let i = 0; i < n; i++){ const a = Math.random() * Math.PI * 2, s = 120 + Math.random() * 260;
    parts.push({x, y, vx:Math.cos(a) * s, vy:Math.sin(a) * s - 180, life:.8 + Math.random() * .5, c:cols[i % cols.length], r:Math.random() * 6}); }
}

// ---------- desenho ----------
function drawScene(c){
  let g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#7DD3FC'); g.addColorStop(.62, '#E0F2FE'); g.addColorStop(1, '#E0F2FE');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.fillStyle = 'rgba(253,224,71,.9)'; c.beginPath(); c.arc(880, 70, 40, 0, 7); c.fill();
  const cloud = (x, y, s) => { c.fillStyle = 'rgba(255,255,255,.95)'; c.beginPath(); c.arc(x, y, 22 * s, 0, 7); c.arc(x + 26 * s, y - 12 * s, 28 * s, 0, 7); c.arc(x + 56 * s, y, 22 * s, 0, 7); c.rect(x, y - 4 * s, 56 * s, 26 * s); c.fill(); };
  const drift = (t * 8) % (W + 300);
  cloud((60 + drift) % (W + 200) - 100, 170, 1); cloud((620 + drift * .6) % (W + 200) - 100, 200, .8);
  c.fillStyle = '#86EFAC'; c.beginPath(); c.moveTo(0, 380); c.quadraticCurveTo(220, 290, 460, 370); c.quadraticCurveTo(700, 300, 960, 360); c.lineTo(960, 540); c.lineTo(0, 540); c.fill();
  c.fillStyle = '#4ADE80'; c.beginPath(); c.moveTo(0, 440); c.quadraticCurveTo(480, 400, 960, 440); c.lineTo(960, 540); c.lineTo(0, 540); c.fill();
  c.fillStyle = '#22C55E'; c.fillRect(0, GROUND, W, H - GROUND);
}
function drawBoard(c){
  if(!cur) return;
  c.font = `900 64px Nunito, sans-serif`;
  const gapW = Math.max(...MODE.opts.map(o => c.measureText(o).width)) + 26;
  const aw = c.measureText(cur.a).width, bw = c.measureText(cur.b).width;
  const tw = aw + gapW + bw + 16, bx = MID - tw / 2 - 40, bwid = tw + 80, by = 34, bh = 104;
  c.fillStyle = 'rgba(0,0,0,.12)'; rr(c, bx + 5, by + 7, bwid, bh, 26); c.fill();
  c.fillStyle = '#fff'; c.strokeStyle = getAccent(); c.lineWidth = 6; rr(c, bx, by, bwid, bh, 26); c.fill(); c.stroke();
  c.textBaseline = 'middle'; c.textAlign = 'left';
  let x = MID - tw / 2, y = by + bh / 2 + 3;
  c.fillStyle = '#1E1B4B'; c.fillText(cur.a, x, y); x += aw + 8;
  // lacuna
  if(fill){
    const s = Math.min(1, .6 + fillT * 3) + Math.max(0, .25 - Math.abs(fillT - .15)) ;
    c.save(); c.translate(x + gapW / 2, y); c.scale(s, s);
    c.fillStyle = wasRight ? '#22C55E' : '#EF4444'; rr(c, -gapW / 2, -40, gapW, 76, 14); c.fill();
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.fillText(fill, 0, 0); c.restore(); c.textAlign = 'left';
  } else {
    const blink = .55 + Math.sin(t * 5) * .45;
    c.strokeStyle = `rgba(99,102,241,${blink})`; c.lineWidth = 4; c.setLineDash([10, 8]);
    rr(c, x, y - 38, gapW, 72, 14); c.stroke(); c.setLineDash([]);
    c.fillStyle = `rgba(99,102,241,${blink})`; c.textAlign = 'center'; c.fillText('?', x + gapW / 2, y); c.textAlign = 'left';
  }
  x += gapW + 8;
  c.fillStyle = '#1E1B4B'; c.fillText(cur.b, x, y);
}
let accentCache = '';
function getAccent(){ return accentCache || (accentCache = getComputedStyle(document.body).getPropertyValue('--accent').trim() || '#6366F1'); }
function drawSign(c, i){
  const x = SIGN_X[i], txt = MODE.opts[i];
  const isChoice = choice === i && phase === 'result';
  const isRightSign = MODE.opts[i] === cur?.ans;
  let dx = 0;
  if(isChoice && !wasRight && shakeT < .5) dx = Math.sin(shakeT * 50) * 8;
  const hover = hoverSign === i && phase === 'ask';
  const bob = phase === 'ask' ? Math.sin(t * 2.4 + i * 2) * 4 : 0;
  c.save(); c.translate(x + dx, 0);
  // poste
  c.fillStyle = '#92400E'; rr(c, -9, SIGN_Y, 18, GROUND - SIGN_Y + 4, 6); c.fill();
  c.fillStyle = 'rgba(0,0,0,.14)'; c.beginPath(); c.ellipse(0, GROUND + 4, 40, 9, 0, 0, 7); c.fill();
  // brilho da certa (quando errou)
  if(phase === 'result' && !wasRight && isRightSign){
    const a = .35 + Math.sin(glowT * 8) * .25;
    c.fillStyle = `rgba(34,197,94,${a})`; c.beginPath(); c.arc(0, SIGN_Y + bob, SIGN_R + 22, 0, 7); c.fill();
  }
  if(hover){ c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.arc(0, SIGN_Y + bob, SIGN_R + 14, 0, 7); c.fill(); }
  // placa redonda
  const col = isChoice ? (wasRight ? '#22C55E' : '#EF4444') : ['#F59E0B', '#3B82F6'][i];
  c.fillStyle = 'rgba(0,0,0,.15)'; c.beginPath(); c.arc(4, SIGN_Y + bob + 7, SIGN_R, 0, 7); c.fill();
  c.fillStyle = col; c.beginPath(); c.arc(0, SIGN_Y + bob, SIGN_R, 0, 7); c.fill();
  c.fillStyle = 'rgba(255,255,255,.22)'; c.beginPath(); c.ellipse(-14, SIGN_Y + bob - 30, 40, 20, -.3, 0, 7); c.fill();
  c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 5; c.beginPath(); c.arc(0, SIGN_Y + bob, SIGN_R, 0, 7); c.stroke();
  // letra(s) (some enquanto voa para a palavra)
  if(!(isChoice && wasRight && (flyT >= 0 || fill))){
    c.fillStyle = '#fff'; c.font = `900 ${txt.length > 1 ? 66 : 82}px Nunito, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineWidth = 7; c.strokeStyle = 'rgba(0,0,0,.25)'; c.strokeText(txt, 0, SIGN_Y + bob + 4); c.fillText(txt, 0, SIGN_Y + bob + 4);
  }
  c.restore();
}
function drawFly(c){
  if(flyT < 0) return;
  const k = ease(Math.min(1, flyT));
  const x0 = SIGN_X[choice], y0 = SIGN_Y, x1 = MID, y1 = 90;
  const x = x0 + (x1 - x0) * k, y = y0 + (y1 - y0) * k - Math.sin(k * Math.PI) * 120;
  c.save(); c.translate(x, y); c.rotate((1 - k) * 6);
  c.fillStyle = '#22C55E'; c.beginPath(); c.arc(0, 0, 46, 0, 7); c.fill();
  c.fillStyle = '#fff'; c.font = '900 54px Nunito, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(MODE.opts[choice], 0, 3);
  c.restore();
}
function drawHero(c){
  const id = charId();
  const s = {capivara:2.9, tatu:3.2, robo:2.9}[id];
  let state = charState, hop = 0;
  if(state === 'win'){ hop = Math.abs(Math.sin(moodT * 8)) * 26 * Math.max(0, 1 - moodT / 1.4); if(moodT > 1.4) state = 'idle'; }
  if(hopT < .5){ hop = Math.sin(hopT / .5 * Math.PI) * 30; }
  c.fillStyle = 'rgba(0,0,0,.15)'; c.beginPath(); c.ellipse(charX, GROUND + 2, 30 * s * .9, 10, 0, 0, 7); c.fill();
  c.save(); c.translate(charX, 0);
  if(face < 0) c.scale(-1, 1);
  const dx = {capivara:-8, tatu:-1, robo:0}[id] * s;
  drawChar(c, id, dx, GROUND - hop, {t, state, eq:equipOf(id), happy: state === 'win'}, s);
  c.restore();
  // tontinho: estrelinhas girando
  if(charState === 'hurt' && moodT < 1.6){
    for(let k = 0; k < 3; k++){ const a = t * 5 + k * 2.1; starPathP(c, charX + Math.cos(a) * 40, GROUND - 130 * s / 3 + Math.sin(a) * 10, 9, 4); c.fillStyle = '#FACC15'; c.fill(); }
  }
  // balãozinho "toque em mim"
  if(phase === 'ask' && idx === 0 && t % 6 < 3.5){
    const bx = charX + 60, by = GROUND - 150;
    c.fillStyle = '#fff'; rr(c, bx, by, 150, 44, 16); c.fill();
    c.beginPath(); c.moveTo(bx + 18, by + 44); c.lineTo(bx + 6, by + 60); c.lineTo(bx + 36, by + 44); c.fill();
    c.fillStyle = '#334155'; c.font = '800 18px Nunito, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('🔊 Toque em mim', bx + 75, by + 23);
  }
}
function drawParts(c){
  parts.forEach(p => { c.save(); c.globalAlpha = Math.min(1, p.life * 2); c.fillStyle = p.c; c.translate(p.x, p.y); c.rotate(p.r + t * 6); c.fillRect(-5, -3, 10, 6); c.restore(); });
}
function render(){
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const cw = cv.clientWidth || 960, ch = cw * H / W;
  if(cv.width !== Math.round(cw * dpr)){ cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr); }
  const k = cv.width / W;
  ctx.setTransform(k, 0, 0, k, 0, 0);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  drawScene(ctx);
  if(cur){ drawSign(ctx, 0); drawSign(ctx, 1); }
  drawBoard(ctx);
  drawHero(ctx);
  drawFly(ctx);
  drawParts(ctx);
}
function frame(now){
  const dt = Math.min(.05, (now - (last || now)) / 1000); last = now;
  update(dt); render();
  requestAnimationFrame(frame);
}

// ---------- toques ----------
let hoverSign = -1;
function toLocal(e){
  const r = cv.getBoundingClientRect();
  return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H];
}
function signAt(x, y){
  for(let i = 0; i < 2; i++){
    if(Math.hypot(x - SIGN_X[i], y - SIGN_Y) < SIGN_R + 22) return i;
    if(Math.abs(x - SIGN_X[i]) < 30 && y > SIGN_Y && y < GROUND) return i;
  }
  return -1;
}
cv.addEventListener('pointerdown', e => {
  e.preventDefault();
  const [x, y] = toLocal(e);
  const i = signAt(x, y);
  if(i >= 0){ choose(i); return; }
  if(Math.abs(x - charX) < 80 && y > GROUND - 150 && y < GROUND + 20){ hopT = 0; if(cur) speak(cur.word); return; }
  if(y < 150 && cur) speak(cur.word);
});
cv.addEventListener('pointermove', e => { const [x, y] = toLocal(e); hoverSign = signAt(x, y); cv.style.cursor = hoverSign >= 0 || Math.abs(x - charX) < 80 && y > GROUND - 150 ? 'pointer' : 'default'; });
window.addEventListener('keydown', e => {
  if(phase === 'start' || phase === 'end') return;
  if(e.key === 'ArrowLeft'){ choose(0); e.preventDefault(); }
  if(e.key === 'ArrowRight'){ choose(1); e.preventDefault(); }
  if(e.code === 'Space'){ if(cur) speak(cur.word); hopT = 0; e.preventDefault(); }
});

// ---------- tela de início: escolher personagem ----------
function buildStart(){
  const list = $('pcChars');
  list.innerHTML = '';
  Turma.list.forEach(ch => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'turma-char' + (ch.id === Turma.charId() ? ' chosen' : '');
    b.innerHTML = `<canvas width="120" height="110" aria-hidden="true"></canvas><span>${ch.name}</span>`;
    b.addEventListener('click', () => {
      Turma.setChar(ch.id);
      list.querySelectorAll('.turma-char').forEach(x => x.classList.toggle('chosen', x === b));
      say(`${ch.name}!`, 1);
      tone([523, 659], .12, 'triangle', .05);
    });
    list.appendChild(b);
    b._cv = b.querySelector('canvas'); b._id = ch.id;
  });
  const loop = now => {
    if(phase !== 'start') return;
    list.querySelectorAll('.turma-char').forEach((b, i) => {
      const cvs = b._cv, dpr = Math.min(window.devicePixelRatio || 1, 2);
      if(!cvs._w){ cvs._w = 1; cvs.width = 120 * dpr; cvs.height = 110 * dpr; }
      const c = cvs.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, 120, 110);
      const s = {capivara:1.55, tatu:1.8, robo:1.5}[b._id], dx = {capivara:-8, tatu:-1, robo:0}[b._id];
      const on = b.classList.contains('chosen'), tt = now / 1000;
      const hop = on ? Math.abs(Math.sin(tt * 4)) * 8 : 0;
      drawChar(c, b._id, 60 + dx * s, 100 - hop, {t:tt, state: on ? 'win' : 'idle', eq:equipOf(b._id), happy:on}, s);
    });
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
$('pcGo').addEventListener('click', () => {
  if(!Turma.charId()) Turma.setChar('capivara');
  // escolheu o personagem e tocou em Jogar: o jogo já abre em tela cheia
  const gw = $('gameWindow'), fb = $('fsBtn');
  if(gw && fb && !gw.classList.contains('is-fs')) fb.click();
  $('pcStart').hidden = true;
  say(MODE.intro, 0.95);
  setTimeout(newRound, 1800);
  phase = 'wait';
});
$('qNewBtn').addEventListener('click', () => { if(phase !== 'start') newRound(); });
$('pcAgain').addEventListener('click', newRound);
document.querySelectorAll('.level-btn').forEach(btn => btn.addEventListener('click', () => {
  document.querySelectorAll('.level-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  level = btn.dataset.level;
  if(phase !== 'start') newRound();
}));
document.addEventListener('turma:char', () => { hopT = 0; });

initCommon(MODE_ID);
buildStart();
// já escolheu o personagem antes (em qualquer jogo): começa direto com ele;
// só aparece a lista se tocar em "Trocar personagem"
(function quickStart(){
  const id = Turma.charId();
  if(!id) return;
  const box = $('pcStart'), ch = Turma.list.find(c => c.id === id);
  box.classList.add('has-char');
  box.querySelector('h2').textContent = `Vamos jogar com ${ch ? ch.name : 'você'}!`;
  const swap = document.createElement('button');
  swap.type = 'button';
  swap.className = 'pc-swap';
  swap.textContent = '🔄 Trocar personagem';
  swap.addEventListener('click', () => {
    box.classList.remove('has-char');
    box.querySelector('h2').textContent = 'Escolha quem vai jogar!';
    swap.remove();
  });
  $('pcGo').after(swap);
})();
requestAnimationFrame(frame);
