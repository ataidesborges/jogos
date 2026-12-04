// ============================================================
// Moto Letras — a aventura das palavras!
// A criança pilota a moto pela pista e pega as letras da palavra (em qualquer ordem).
// Usa o banco de palavras do site (word-bank.js), as falas gravadas (say), o
// personagem da turma (turma.js / ta-personagens.js), as moedas da loja e as estrelas.
// (pista: ml-pista.js · física: ml-moto.js)
// ============================================================
(function(){
const $ = id => document.getElementById(id);
const gw = $('gameWindow'), stage = $('mlStage'), cv = $('mlCanvas'), ctx = cv.getContext('2d');
const SAVE_KEY = 'fp-moto-letras';
const DT = 1 / 240;
let TOUCH = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;

let zoomDbg = 1;
let baseScale = 1, camZoom = 1;
let W = 1, H = 1, dpr = 1, scale = 1, viewW = 1, viewH = 1, skyGrad = null, sandGrad = null, waterGrad = null;
let faseIdx = 0, fase = ML_FASES[0], track = null, bike = null;
let word = null, slots = [], letters = [], flyers = [], parts = [];
let state = 'menu', prevState = 'run', runT = 0, crashes = 0, crashT = 0, rider = null, banner = null;
let runId = 0, lastCp = null, cpGot = 0, helped = false, coinsRun = 0, flipsRun = 0, flipCoins = 0, winT = 0, t = 0;
const cam = {x:0, y:0};
const input = {gas:0, brake:0, back:0, fwd:0};
const recent = [];

// ---------- guardar ----------
function loadSave(){ try{ return JSON.parse(localStorage.getItem(SAVE_KEY)) || {}; }catch(e){ return {}; } }
function save(d){ try{ localStorage.setItem(SAVE_KEY, JSON.stringify(d)); }catch(e){} }
function paintWordsPill(){
  const n = (loadSave().words || []).length;
  $('mlWordsPill').textContent = `🏍️ ${n} ${n === 1 ? 'palavra' : 'palavras'}`;
}

// ---------- tamanho da tela ----------
function resize(){
  const r = stage.getBoundingClientRect();
  W = Math.max(1, r.width); H = Math.max(1, r.height);
  dpr = Math.min(window.devicePixelRatio || 1, 1.75);
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  baseScale = Math.min(H / 600, W / 820) * zoomDbg;
  scale = baseScale * camZoom;
  viewW = W / scale; viewH = H / scale;
  skyGrad = null;
}
new ResizeObserver(resize).observe(stage);

// ---------- palavra ----------
function pickWord(){
  const pool = (WORDS[fase.words] || WORDS.facil).filter(w => /^[A-Z]+$/.test(w.word) && w.word.length <= fase.maxLen && w.word.length >= 3);
  let options = pool.filter(w => !recent.includes(w.word));
  if(!options.length) options = pool;
  const w = options[Math.floor(Math.random() * options.length)];
  recent.push(w.word); if(recent.length > 8) recent.shift();
  return w;
}
// as letras se espalham pela pista toda: a pista é dividida em tantos pedaços quantas
// são as letras e cada letra cai num lugar sorteado do seu pedaço. A primeira fica num
// lugar fácil (no chão); do meio para o fim, se houver, uma letra fica no meio de um pulo.
// letra parecida que NÃO está na palavra (para o caminho errado da bifurcação)
const LOOKALIKE = {A:'EO', B:'DP', C:'GO', D:'BP', E:'FA', F:'ET', G:'CQ', H:'NM', I:'LT', J:'IL', L:'IT', M:'NW', N:'MH', O:'QC', P:'BR', Q:'OG', R:'PB', S:'ZC', T:'FL', U:'VO', V:'UY', X:'ZK', Z:'SN'};
function distractor(ch){
  const w = word.word, opts = (LOOKALIKE[ch] || '').split('').filter(c => !w.includes(c));
  if(opts.length) return opts[Math.floor(Math.random() * opts.length)];
  const all = 'ABCDEFGILMNOPRSTUV'.split('').filter(c => !w.includes(c));
  return all[Math.floor(Math.random() * all.length)];
}
function placeLetters(){
  // 1) bifurcações: a letra certa num caminho (cima ou baixo, sorteado) e uma errada no outro
  const chars = shuffle(word.word.split(''));
  letters = [];
  track.forks.forEach(f => {
    f.upCh = f.downCh = null;
    if(!chars.length) return;
    const ch = chars.shift(), side = fase.forkSide || (Math.random() < .5 ? 'up' : 'down'), other = side === 'up' ? 'down' : 'up';
    const bad = distractor(ch);
    letters.push({ch, x:f[side].x, y:f[side].y, taken:false, ph:Math.random() * 6, spot:f[side], fork:f.id, pop:0});
    letters.push({ch:bad, x:f[other].x, y:f[other].y, taken:false, ph:Math.random() * 6, spot:f[other], fork:f.id, wrong:true, pop:0});
    f[side + 'Ch'] = ch; f[other + 'Ch'] = bad; f.right = side;
  });
  // 2) as outras letras se espalham pelos lugares comuns da pista
  const spots = track.spots.filter(sp => sp.fork === undefined).sort((a, b) => a.x - b.x);
  const N = chars.length, S = spots.length;
  if(!N || !S) return;
  letters.push(...chars.map((ch, i) => {
    const group = spots.slice(Math.floor(i * S / N), Math.max(Math.floor(i * S / N) + 1, Math.floor((i + 1) * S / N)));
    let pool = group;
    if(i === 0) pool = group.filter(sp => !sp.air);
    else if(i >= Math.floor(N / 2) && i % 2 === N % 2) pool = group.filter(sp => sp.air);
    if(!pool.length) pool = group;
    const sp = pool[Math.floor(Math.random() * pool.length)];
    sp.used = true;
    return {ch, x:sp.x, y:sp.y, taken:false, ph:Math.random() * 6, spot:sp, pop:0};
  }));
}
function paintSlots(){
  $('mlSlots').innerHTML = slots.map(s => `<span class="ml-slot${s.shown ? ' on' : ''}">${s.shown ? s.ch : ''}</span>`).join('');
  const n = slots.filter(s => s.shown).length;
  $('mlProgBar').style.width = (n / slots.length * 100) + '%';
}

// ---------- começar / recomeçar ----------
function buildTrack(){
  track = MLPista.build(fase);
  bike = new MLMoto.Bike(track);
  sandGrad = waterGrad = null;
}
function snapCam(){
  camZoom = 1; scale = baseScale; viewW = W / scale; viewH = H / scale;
  const c = bike.center();
  cam.x = c.x - viewW * .32; cam.y = c.y - viewH * .6;
}
function startRun(){
  runId++;
  buildTrack();
  word = pickWord();
  slots = word.word.split('').map(ch => ({ch, filled:false, shown:false}));
  placeLetters();
  flyers = []; parts = []; rider = null; banner = null;
  runT = 0; crashes = 0; lastCp = null; cpGot = 0; helped = false; coinsRun = 0; flipsRun = 0; flipCoins = 0; wrongs = 0; fallsHere = 0; helpOn = false;
  track.cps.forEach(c => c.got = false);
  input.gas = input.brake = input.back = input.fwd = 0;
  document.querySelectorAll('.ml-pb.on').forEach(b => b.classList.remove('on'));
  state = 'ready';
  snapCam();
  $('mlHudImg').src = word.art; $('mlHudImg').alt = word.word;
  $('mlWordTxt').textContent = word.word;
  paintSlots();
  $('mlCp').textContent = `🚩 0/${track.cps.length}`;
  $('mlTime').textContent = '⏱ 0:00';
  showOv(null);
  $('mlHud').hidden = false;
  $('mlPad').hidden = !TOUCH;
  engineStart();
  const id = runId;
  setTimeout(()=>{ if(id === runId) say(word.word.toLowerCase(), .9); }, 250);
  banner = {text:'Acelere! ▶', t:2.2};
}
// ---------- fases: escolher, cadeados e a próxima ----------
const faseBtns = [...document.querySelectorAll('.ml-fase-btn')];
function faseGot(id){ const all = starsAll(), s = all[PAGE_ID]; return !!(s && s.got && s.got[id]); }
function faseOpen(i){ return i === 0 || faseGot(ML_FASES[i - 1].id) || faseGot(ML_FASES[i].id); }
function paintFases(){
  faseBtns.forEach(b => {
    const i = +b.dataset.idx, open = faseOpen(i);
    b.classList.toggle('locked', !open); b.disabled = !open;
    b.classList.toggle('active', i === faseIdx);
    b.title = open ? ML_FASES[i].name : 'Termine a fase anterior para liberar';
  });
  const f = ML_FASES[faseIdx];
  $('mlFaseInfo').innerHTML = `Fase ${faseIdx + 1}: ${f.name}<br><b>Novo:</b> ${f.novo}`;
}
function selectFase(i){
  if(i < 0 || i >= ML_FASES.length || !faseOpen(i)) return;
  faseIdx = i; fase = ML_FASES[i];
  const d = loadSave(); d.fase = i; save(d);
  paintFases();
  if(state === 'menu'){ buildTrack(); letters = []; snapCam(); }
}
faseBtns.forEach(b => b.addEventListener('click', () => { if(state === 'menu') selectFase(+b.dataset.idx); }));
function showOv(id){
  ['mlStart', 'mlPause', 'mlWin'].forEach(k => $(k).classList.toggle('show', k === id));
}
function enterPlay(){
  unlockAudio && unlockAudio();
  gw.classList.add('ml-playing');
  const b = $('fsBtn');
  if(b && !gw.classList.contains('is-fs')) b.click();
  setTimeout(()=>{ resize(); startRun(); }, 60);
}
function exitPlay(){
  engineStop();
  state = 'menu';
  gw.classList.remove('ml-playing');
  $('mlHud').hidden = true; $('mlPad').hidden = true;
  const b = $('fsBtn');
  if(b && gw.classList.contains('is-fs')) b.click();
  buildTrack(); letters = []; rider = null; banner = null;
  setTimeout(()=>{ resize(); snapCam(); }, 80);
  showOv('mlStart');
}
function pause(){
  if(state !== 'run' && state !== 'ready' && state !== 'crash') return;
  prevState = state; state = 'pause';
  engineVol(0);
  showOv('mlPause');
}
function resume(){
  if(state !== 'pause') return;
  state = prevState; showOv(null);
}

// ---------- jogo ----------
// quedas desde a última bandeirinha: depois de 3, a ajuda liga naquele trecho
let fallsHere = 0, helpOn = false;
function stepGame(){
  bike.input.gas = state === 'run' || state === 'ready' ? input.gas : 0;
  bike.input.brake = state === 'run' ? input.brake : 0;
  if(helpOn && state === 'run'){
    const c = bike.center(), v = bike.speed(DT);
    // na descida do freio, a moto segura a velocidade sozinha
    track.tips.forEach(tp => { if(/Freie/.test(tp.text) && c.x > tp.x - 50 && c.x < tp.x + 700 && v > 330){ bike.input.brake = 1; bike.input.gas = 0; } });
    // antes de um salto sobre a água, acelera sozinha (sem frear)
    track.ramps.forEach(r => { if(r.water && c.x > r.x0 - 420 && c.x < r.x1){ bike.input.gas = 1; bike.input.brake = 0; } });
  }
  bike.input.lean = state === 'run' ? input.fwd - input.back : 0;
  if(state === 'ready' && input.gas){ state = 'run'; banner = null; }
  if(state === 'crash' && fallAt) return; // caiu no chão: a pose de queda fica parada
  const slip0 = bike.loopSlip;
  bike.step(DT);
  if(state === 'run') runT += DT;
  // faltou embalo no looping: a moto escorrega de volta pela rampa
  if(bike.loopSlip && !slip0 && state === 'run'){ banner = {text:'Faltou embalo! Volte um pouco e acelere 🔄', t:2.4}; sfx('land'); }
  while(bike.events.length){
    const e = bike.events.shift();
    if(e.type === 'crash' && state === 'run') crash(e.water);
    else if(e.type === 'boost' && state === 'run'){ sfx('flip'); banner = {text:'Impulso! 🚀', t:1}; }
    else if(e.type === 'land' && state === 'run'){
      sfx('land'); landT = 0;
      // voo longo e moto alinhada com o chão: pouso perfeito
      const gA = track.groundBelow(bike.R.x, bike.R.y), gB = track.groundBelow(bike.F.x, bike.F.y);
      if(e.air > .55 && gA !== null && gB !== null && Math.abs(Math.atan2(gB - gA, bike.F.x - bike.R.x) - bike.ang) < .3){
        if(!banner || banner.t < 1) banner = {text:'Pouso perfeito! ✨', t:1.1};
        for(let k = 0; k < 10; k++) part(bike.center().x, bike.center().y - 30, (Math.random() - .5) * 240, -120 - Math.random() * 160, .7, '#FFD23F', 4, 'star');
      }
      for(let k = 0; k < 8; k++) part(bike.R.x + (Math.random() - .5) * 60, bike.R.y + 14, (Math.random() - .5) * 160, -60 - Math.random() * 80, .5, '#F6D58E', 6, 'dust');
    }
    else if(e.type === 'flip' && state === 'run' && !bike.crashed){
      // mortal completo no ar com pouso limpo: +5 moedas por mortal.
      // Se a moto caiu no mesmo pouso, bike.crashed já está marcado e não vale nada.
      const n = Math.max(1, e.n), prize = 5 * n;
      flipsRun += n; flipCoins += prize;
      banner = {text:n === 1 ? `Flip! 🤸 +${prize} moedas` : n === 2 ? `Flip duplo! 🤸 +${prize} moedas` : `${n} mortais! 🤸 +${prize} moedas`, t:1.6};
      addCoins(prize);
      sfx('flip');
    }
  }
}

let fallAt = null; // onde a moto caiu (para a pose de queda)
function crash(water){
  state = 'crash'; crashT = 0; crashes++;
  { const c0 = bike.center(), gy = track.groundBelow(c0.x, c0.y); fallAt = water || gy === null ? null : {x:c0.x, y:gy, dir:Math.cos(bike.ang) < 0 ? -1 : 1}; }
  const H0 = bike.H;
  sfx(water ? 'splash' : 'crash');
  if(water) for(let k = 0; k < 18; k++) part(bike.center().x + (Math.random() - .5) * 60, track.waterY, (Math.random() - .5) * 260, -200 - Math.random() * 260, .8, '#BDEBFF', 6, 'drop');
  else for(let k = 0; k < 8; k++) part(H0.x, H0.y, (Math.random() - .5) * 260, -100 - Math.random() * 200, .6, '#FFE08A', 5, 'star');
}
function respawn(){
  const x = lastCp ? lastCp.x - 30 : 0;
  fallsHere++;
  if(fallsHere >= 3 && !helpOn){ helpOn = true; }
  bike.place(x);
  track.tips.forEach(tp => { if(tp.x > x) tp.shown = false; }); // o aviso aparece de novo
  track.signs.forEach(S => { if(S.x > x) S.shown = false; });
  rider = null; fallAt = null;
  state = 'run'; recoverT = 0;
  snapCam();
  banner = helpOn ? {text:'🛟 Ajuda ligada neste trecho', t:2.8} : {text:'🚩 De volta à bandeirinha', t:1.5};
}

function update(dt){
  t += dt; landT += dt; recoverT += dt;
  const c = state === 'crash' && fallAt ? {x:fallAt.x, y:fallAt.y - 50} : bike.center();
  if(state === 'crash'){
    crashT += dt;
    if(rider){
      rider.vy += 1150 * dt; rider.x += rider.vx * dt; rider.y += rider.vy * dt; rider.rot += rider.vr * dt;
      const gy = track.groundAt(rider.x);
      if(gy !== null && rider.y > gy - 6 && rider.y < gy + 30){ rider.y = gy - 6; rider.vy *= -.35; rider.vx *= .6; rider.vr *= .5; }
      if(rider.y > track.waterY + 10){ rider.vy = Math.min(rider.vy, 40); rider.vx *= .9; }
    }
    if(crashT > 1.1) respawn(); // volta rápido para a bandeirinha
  }
  if(state === 'run' || state === 'ready' || state === 'crash'){
    // câmera
    const vx = state === 'crash' ? 0 : bike.speed(DT);
    // perto do looping a câmera se afasta um pouco e mira o aro, para ele aparecer inteiro
    let lw = 0, lp = null;
    for(const Lp of track.loops){
      const d = Math.abs(c.x - Lp.cx), w = Math.max(0, Math.min(1, 1 - (d - Lp.r - 250) / 400));
      if(w > lw){ lw = w; lp = Lp; }
    }
    let zWant = lp ? 1 - .2 * lw : 1;
    // salto alto: a câmera se afasta um pouco para a moto não sumir da tela
    if(state === 'run' && !bike.gR && !bike.gF){
      const gy = track.groundAt(c.x) ?? track.waterY, hAir = gy - c.y;
      zWant = Math.min(zWant, 1 - .18 * Math.max(0, Math.min(1, (hAir - 160) / 260)));
    }
    camZoom += (zWant - camZoom) * (1 - Math.exp(-dt * 2.5));
    scale = baseScale * camZoom; viewW = W / scale; viewH = H / scale;
    let ty = c.y - viewH * .6;
    if(lp) ty = ty * (1 - lw) + (lp.cy - viewH * .5) * lw;
    let tx = c.x - viewW * .3 + Math.max(-60, Math.min(170, vx * .25));
    if(lp) tx = tx * (1 - lw * .8) + (lp.cx - viewW * .5) * lw * .8;
    cam.x += (tx - cam.x) * (1 - Math.exp(-dt * 4));
    cam.y += (ty - cam.y) * (1 - Math.exp(-dt * 3));
    engineSet(vx, input.gas && state === 'run');
    // poeira da roda de trás
    if(state === 'run' && input.gas && bike.gR && Math.random() < .5) part(bike.R.x - 10, bike.R.y + 12, -60 - Math.random() * 80, -40 - Math.random() * 60, .45, '#F2D08A', 5, 'dust');
  }
  if(state === 'run'){
    // pegar letras
    const pts = [bike.R, bike.F, bike.H, c];
    letters.forEach(L => {
      if(L.taken) return;
      const ly = L.y + Math.sin(t * 3 + L.ph) * 5;
      if(pts.some(p => (p.x - L.x) ** 2 + (p.y - ly) ** 2 < 46 * 46)) collect(L);
    });
    // letra que ficou para trás voa para a frente
    letters.forEach(L => { if(!L.taken && !L.wrong && L.fork === undefined && L.x < c.x - 420) moveAhead(L, c.x); });
    // placa da bifurcação: lembra como escolher o caminho
    // (os avisos da pista esperam a mensagem que está na tela, como "Ajuda ligada", terminar)
    const free = !banner || banner.t < .7;
    track.signs.forEach(S => { if(!S.shown && c.x > S.x - 120 && (free || c.x > S.x + 420)){ S.shown = true; if(free) banner = {text:S.kind === 'vale' ? 'Escolha: ⬆ acelere e voe por cima do vale · ⬇ freie e desça' : 'Escolha o caminho: ⬆ acelere no impulso · ⬇ freie', t:2.6}; } });
    // avisos da pista ("Freie antes da queda!", ...)
    track.tips.forEach(tp => { if(!tp.shown && c.x > tp.x && (!banner || banner.t < .7 || c.x > tp.x + 500)){ tp.shown = true; if(!banner || banner.t < .7) banner = {text:tp.text, t:2.6}; } });
    // bandeirinhas
    track.cps.forEach(cp => {
      if(!cp.got && c.x > cp.x){
        cp.got = true; lastCp = cp; cpGot++;
        fallsHere = 0; helpOn = false; // trecho novo: a ajuda desliga
        for(let k = 0; k < 16; k++) part(cp.x, (track.groundAt(cp.x) ?? cp.y) - 110, (Math.random() - .5) * 300, -80 - Math.random() * 200, .9, ['#69C442', '#FFD23F', '#32B5F4'][k % 3], 5, 'conf');
        $('mlCp').textContent = `🚩 ${cpGot}/${track.cps.length}`;
        banner = {text:'🚩 Bandeirinha!', t:.9};
        sfx('check');
      }
    });
    // chegada
    if(c.x > track.finishX) finish();
    const s = Math.floor(runT);
    if(s !== update.lastS){ update.lastS = s; $('mlTime').textContent = `⏱ ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }
  }
  if(state === 'win') winT += dt;
  // letrinhas voando até a palavra
  flyers.forEach(f => {
    f.t += dt / .55;
    if(f.t >= 1 && !f.done){
      f.done = true; f.slot.shown = true; paintSlots();
      const el = $('mlSlots').children[slots.indexOf(f.slot)];
      if(el){ el.classList.add('pop'); }
    }
  });
  flyers = flyers.filter(f => f.t < 1.05);
  // partículas
  parts.forEach(p => {
    p.life -= dt;
    p.vy += (p.kind === 'dust' ? -60 : p.kind === 'conf' ? 300 : 900) * dt;
    p.vx *= p.kind === 'dust' ? .96 : .99;
    p.x += p.vx * dt; p.y += p.vy * dt; p.rot += dt * 6;
  });
  parts = parts.filter(p => p.life > 0);
  if(banner){ banner.t -= dt; if(banner.t <= 0) banner = null; }
}

let wrongs = 0;
function collect(L){
  L.taken = true;
  if(L.wrong){
    // letra que não é da palavra: avisa, não conta, e a certa daquele caminho ficou para trás
    wrongs++;
    const ly = L.y + Math.sin(t * 3 + L.ph) * 5;
    for(let k = 0; k < 12; k++){ const a = Math.random() * Math.PI * 2, v = 100 + Math.random() * 160; part(L.x, ly, Math.cos(a) * v, Math.sin(a) * v - 40, .6, k % 2 ? '#EF4444' : '#FFFFFF', 5, 'dust'); }
    sfx('crash');
    banner = {text:`Ops! A letra ${L.ch} não está em ${word.word}`, t:2.2};
    return;
  }
  const slot = slots.find(s => !s.filled && s.ch === L.ch);
  if(!slot) return;
  slot.filled = true;
  const ly = L.y + Math.sin(t * 3 + L.ph) * 5;
  // de onde ela sai (tela) e para onde vai (o quadradinho da palavra)
  const el = $('mlSlots').children[slots.indexOf(slot)];
  const sr = stage.getBoundingClientRect(), er = el ? el.getBoundingClientRect() : sr;
  flyers.push({ch:L.ch, sx:(L.x - cam.x) * scale, sy:(ly - cam.y) * scale, ex:er.left - sr.left + er.width / 2, ey:er.top - sr.top + er.height / 2, t:0, slot});
  for(let k = 0; k < 14; k++){
    const a = Math.random() * Math.PI * 2, v = 120 + Math.random() * 200;
    part(L.x, ly, Math.cos(a) * v, Math.sin(a) * v - 60, .7, k % 2 ? '#FFD23F' : '#FFFFFF', 5, 'star');
  }
  sfx('letter');
  addCoins(1);
  if(window.LETTER_NAMES || typeof LETTER_NAMES !== 'undefined') say(LETTER_NAMES[L.ch] || L.ch, 1);
  if(slots.every(s => s.filled)) banner = {text:'Palavra completa! Vá até a chegada 🏁', t:2.2};
}

function moveAhead(L, cx){
  const busy = sp => letters.some(o => o !== L && !o.taken && Math.abs(o.x - sp.x) < 60);
  let to = track.spots.find(sp => !sp.air && sp.x > cx + 650 && !busy(sp));
  if(!to){
    for(let k = 0; k < 6 && !to; k++){
      const fx = track.finishX - 140 - k * 110, gy = track.groundAt(fx);
      if(fx > cx + 500 && gy !== null && !busy({x:fx})) to = {x:fx, y:gy - 56};
    }
  }
  if(!to){ L.lost = true; return; }
  L.x = to.x; L.y = to.y; L.pop = 1;
  banner = {text:`A letra ${L.ch} voou lá para a frente! ➜`, t:1.8};
}

function finish(){
  if(state !== 'run') return;
  // faltou letra: as que faltam vêm voando (sem a estrela de "pegou todas")
  const miss = letters.filter(L => !L.taken && !L.wrong);
  if(miss.length){ helped = true; miss.forEach(L => { L.helped = true; collect(L); }); }
  state = 'win'; winT = 0;
  $('mlPad').hidden = true;
  engineVol(0);
  for(let k = 0; k < 40; k++) part(track.finishX + (Math.random() - .5) * 100, bike.center().y - 120, (Math.random() - .5) * 500, -200 - Math.random() * 300, 1.6, ['#FFD23F', '#FF8A00', '#69C442', '#32B5F4', '#9225B8'][k % 5], 7, 'conf');
  const id = runId;
  setTimeout(()=>{ if(id === runId && state === 'win') showWin(); }, miss.length ? 900 : 500);
}

function showWin(){
  // estrelas pela aprendizagem, não pelo tempo nem pelas quedas:
  // 1 = chegou com a palavra · 2 = pegou a maioria das letras · 3 = pegou todas sozinho
  const good = letters.filter(L => !L.wrong), N = good.length, mine = good.filter(L => L.taken && !L.helped).length;
  let stars = 1;
  const why = ['🏁 Chegou com a palavra'];
  if(mine > N / 2){ stars++; }
  if(mine === N && !wrongs){ stars++; why.push('🔤 Pegou todas as letras certas!'); }
  else why.push(`🔤 Pegou ${mine} de ${N} letras`);
  if(wrongs) why.push(`✖ ${wrongs} ${wrongs === 1 ? 'letra errada' : 'letras erradas'}`);
  if(flipsRun) why.push(`🤸 ${flipsRun} ${flipsRun === 1 ? 'mortal' : 'mortais'} · +${flipCoins} moedas`);
  const bonus = 5 + stars * 3;
  addCoins(bonus);
  const d = loadSave();
  d.best = d.best || {}; d.best[fase.id] = Math.max(d.best[fase.id] || 0, stars);
  d.words = d.words || []; if(!d.words.includes(word.word)) d.words.push(word.word);
  d.plays = (d.plays || 0) + 1;
  // o tempo vira recorde (não tira estrela)
  d.time = d.time || {};
  const tNow = Math.round(runT * 10) / 10, rec = !d.time[fase.id] || tNow < d.time[fase.id];
  if(rec) d.time[fase.id] = tNow;
  save(d);
  // estrela da fase (a mesma das janelinhas da página inicial)
  const all = starsAll();
  const s = all[PAGE_ID] = all[PAGE_ID] || {got:{}};
  s.got[fase.id] = true; starsSave(all); paintLevelStars(); paintFases();
  const hasNext = faseIdx < ML_FASES.length - 1;
  $('mlNext').textContent = hasNext ? `▶ Fase ${faseIdx + 2}: ${ML_FASES[faseIdx + 1].name}` : '▶ Outra palavra';
  $('mlAgain').hidden = !hasNext;
  paintWordsPill();
  $('mlWinImg').src = word.art; $('mlWinImg').alt = word.word;
  $('mlWinWord').innerHTML = word.word.split('').map((ch, i) => `<span style="animation-delay:${i * .08}s">${ch}</span>`).join('');
  $('mlStars').innerHTML = [0, 1, 2].map(i => `<span class="${i < stars ? 'on' : ''}" style="animation-delay:${.3 + i * .25}s">★</span>`).join('');
  const m = Math.floor(runT / 60), sec = String(Math.floor(runT % 60)).padStart(2, '0');
  const bt = d.time[fase.id], bm = Math.floor(bt / 60), bs = String(Math.floor(bt % 60)).padStart(2, '0');
  $('mlWinInfo').innerHTML = `${why.join(' · ')}<br><b>+${coinsRun} moedas</b> · ⏱ ${m}:${sec} ${rec ? '<b class="ml-rec">🏆 Novo recorde!</b>' : `· recorde ${bm}:${bs}`}`;
  showOv('mlWin');
  sfx('win');
  confetti($('mlWin').querySelector('.ml-card'));
  say(word.word.toLowerCase(), .85, true);
}

function addCoins(n){ coinsRun += n; if(window.Turma) Turma.addCoins(n); }

// ---------- partículas ----------
function part(x, y, vx, vy, life, color, size, kind){
  if(parts.length > 220) parts.shift();
  parts.push({x, y, vx, vy, life, max:life, color, size, kind, rot:Math.random() * 6});
}

// ---------- desenho ----------
function rr(c, x, y, w, h, r){
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
const letterCache = {};
function letterSprite(ch){
  if(letterCache[ch]) return letterCache[ch];
  const S = 128, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d');
  const rg = g.createRadialGradient(64, 64, 18, 64, 64, 64);
  rg.addColorStop(0, 'rgba(255,236,140,.9)'); rg.addColorStop(1, 'rgba(255,236,140,0)');
  g.fillStyle = rg; g.fillRect(0, 0, S, S);
  // moeda dourada com a letra roxa (como na referência do pacote)
  g.fillStyle = '#C46A00'; g.beginPath(); g.arc(64, 68, 42, 0, 7); g.fill();
  const lg = g.createRadialGradient(54, 50, 6, 64, 64, 44);
  lg.addColorStop(0, '#FFF6B0'); lg.addColorStop(.55, '#FFD23F'); lg.addColorStop(1, '#F5A300');
  g.fillStyle = lg; g.beginPath(); g.arc(64, 64, 42, 0, 7); g.fill();
  g.lineWidth = 5; g.strokeStyle = '#E08A00'; g.beginPath(); g.arc(64, 64, 34, 0, 7); g.stroke();
  g.lineWidth = 3; g.strokeStyle = '#FFFFFF'; g.beginPath(); g.arc(64, 64, 42, 0, 7); g.stroke();
  g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.ellipse(50, 42, 14, 7, -.5, 0, 7); g.fill();
  g.font = '600 52px Fredoka, Nunito, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 6; g.strokeStyle = '#FFFFFF'; g.strokeText(ch, 64, 67);
  g.fillStyle = '#7A1FA8'; g.fillText(ch, 64, 67);
  letterCache[ch] = c;
  return c;
}
if(document.fonts && document.fonts.ready) document.fonts.ready.then(()=> Object.keys(letterCache).forEach(k => delete letterCache[k]));

// ---------- imagens da Praia (pacote Mundo 1 Praia v1, limpas e convertidas) ----------
const PR = {};
['ceu', 'mar', 'areia', 'vegetacao', 'grama', 'terra', 'rampa', 'ponte', 'bandeirinha', 'chegada', 'queda'].forEach(n => {
  PR[n] = new Image(); PR[n].src = `assets/images/moto-letras/praia/${n}.webp`;
});
const ok = im => im && im.complete && im.naturalWidth > 0;
// faixa espelhada: [imagem][imagem virada]. Repetindo assim, a emenda nunca aparece.
const mirrorCache = {};
function mirrored(n, both){
  const key = n + (both ? '2' : '');
  if(mirrorCache[key]) return mirrorCache[key];
  const im = PR[n]; if(!ok(im)) return null;
  const w = im.naturalWidth, h = im.naturalHeight, cv2 = document.createElement('canvas');
  cv2.width = w * 2; cv2.height = h * (both ? 2 : 1);
  const g = cv2.getContext('2d');
  g.drawImage(im, 0, 0);
  g.save(); g.translate(w * 2, 0); g.scale(-1, 1); g.drawImage(im, 0, 0); g.restore();
  if(both){ g.save(); g.translate(0, h * 2); g.scale(1, -1); g.drawImage(cv2, 0, 0, w * 2, h, 0, 0, w * 2, h); g.restore(); }
  return mirrorCache[key] = cv2;
}
// pinta a faixa repetida na largura da tela (coordenadas da tela)
function band(n, offX, y, k){
  const pair = mirrored(n); if(!pair) return 0;
  const c = ctx, dw = pair.width * k, dh = pair.height * k;
  let x = ((offX % dw) + dw) % dw - dw;
  y = Math.round(y);
  for(; x < W; x += dw) c.drawImage(pair, Math.floor(x), y, Math.ceil(dw) + (k === 1 ? 0 : 1), dh);
  return dh;
}

const BG_MAX = 1;
function drawBackground(){
  // As faixas do pacote são baixas (céu 145 px, mar 94 px, praia 165 + 90 px de altura).
  // Nunca ficam maiores que o tamanho original (1 px do desenho = 1 px da tela):
  // em tela grande sobra céu em degradê em cima, em vez de esticar o desenho.
  const c = ctx, s = scale, bk = Math.min(s * 1.35, BG_MAX);
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
  // a praia termina logo abaixo do chão da pista (o chão da largada fica a 60% da tela);
  // ela desce um pouco quando a moto sobe, para dar profundidade
  const vk = Math.min(s * .85, BG_MAX);
  const off = Math.max(-50, Math.min(80, (-cam.y - viewH * .6 - 30) * s * .25));
  const sandBottom = H * .6 + 44 * s + off;
  const seaTop = Math.round(sandBottom - 90 * vk - 86 * bk), skyTop = seaTop - 139 * bk;
  if(!skyGrad || skyGrad.y !== Math.round(skyTop)){ skyGrad = c.createLinearGradient(0, 0, 0, Math.max(1, skyTop + 2)); skyGrad.y = Math.round(skyTop); skyGrad.addColorStop(0, '#0656C8'); skyGrad.addColorStop(1, 'rgb(3,127,244)'); }
  c.fillStyle = skyGrad; c.fillRect(0, 0, W, skyTop + 2);
  if(!ok(PR.ceu)){ c.fillStyle = '#6FCDF8'; c.fillRect(0, 0, W, H); return; }
  band('ceu', -cam.x * .04 * s - t * 4 * s, skyTop, bk);
  const seaH = band('mar', -cam.x * .1 * s, seaTop, bk);
  c.fillStyle = 'rgb(12,206,250)'; c.fillRect(0, seaTop + seaH - 1, W, H);
  // areia da praia com coqueiros, quiosque e guarda-sóis
  const beachY = Math.round(seaTop + seaH - 8 * bk);
  const vegH = (ok(PR.vegetacao) ? PR.vegetacao.naturalHeight : 165) * vk;
  band('vegetacao', -cam.x * .3 * s, beachY - vegH + 46 * vk, vk);
  const sandH = band('areia', -cam.x * .3 * s, beachY, vk);
  // abaixo da praia (aparece nos buracos): areia que escurece para baixo
  const sy = beachY + sandH - 1;
  if(!sandBg || sandBg.y !== Math.round(sy)){ sandBg = c.createLinearGradient(0, sy, 0, H); sandBg.addColorStop(0, 'rgb(226,160,72)'); sandBg.addColorStop(1, 'rgb(150,88,40)'); sandBg.y = Math.round(sy); }
  c.fillStyle = sandBg; c.fillRect(0, sy, W, H);
}

let sandBg = null, dirtShade = null;
// grama do desenho seguindo o chão (fatias da faixa, giradas em cada pedaço)
const GK = .62; // tamanho da grama no mundo
function grassAlong(pts, L, R){
  const pair = mirrored('grama'); if(!pair) return;
  const c = ctx, pw = pair.width, ph = pair.height, dh = ph * GK;
  let acc = 0;
  for(let i = 1; i < pts.length; i++){
    const a = pts[i - 1], b = pts[i];
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
    if(Math.abs(dx) < 1) continue;
    if(b[0] < L || a[0] > R){ acc += len; continue; }
    c.save(); c.translate(a[0], a[1]); c.rotate(Math.atan2(dy, dx));
    let done = 0;
    while(done < len - .01){
      const sx = ((acc + done) / GK) % pw, take = Math.min(len - done, (pw - sx) * GK);
      c.drawImage(pair, sx, 0, Math.max(1, take / GK), ph, done - .4, -dh * .22, take + .8, dh);
      done += take;
    }
    c.restore();
    acc += len;
  }
}

function drawWorld(){
  const c = ctx, k = dpr * scale;
  c.setTransform(k, 0, 0, k, -cam.x * k, -cam.y * k);
  c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
  const L = cam.x - 50, R = cam.x + viewW + 50, B = cam.y + viewH + 50;
  // água dos buracos (mesma cor do mar do fundo)
  if(!waterGrad){
    waterGrad = c.createLinearGradient(0, track.waterY, 0, track.waterY + 300);
    waterGrad.addColorStop(0, 'rgb(40,190,245)'); waterGrad.addColorStop(1, '#0C70C0');
  }
  if(track.waterY < B){
    c.fillStyle = waterGrad; c.fillRect(L, track.waterY, R - L, B - track.waterY + 10);
    c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 4; c.beginPath();
    for(let x = Math.floor(L / 40) * 40; x < R; x += 8){ const y = track.waterY + Math.sin(x * .05 + t * 3) * 3; x === Math.floor(L / 40) * 40 ? c.moveTo(x, y) : c.lineTo(x, y); }
    c.stroke();
  }
  // chão: terra do desenho (repetida espelhada) com a grama por cima
  if(!sandGrad){
    const tp = mirrored('terra', true);
    if(tp){ sandGrad = c.createPattern(tp, 'repeat'); if(sandGrad.setTransform) sandGrad.setTransform(new DOMMatrix().scale(.7)); }
  }
  track.polys.forEach(p => {
    // a ponte tem desenho próprio; embaixo da rampa a física é chão firme até a ponta,
    // então desenha um bloco de terra com grama e a rampa de madeira apoiada nele
    let pts = p.pts;
    if(p.mat === 'ramp') pts = [[pts[0][0], pts[0][1]], [pts[1][0], pts[0][1]]];
    else if(p.mat !== 'ground') return;
    if(pts[pts.length - 1][0] < L || pts[0][0] > R) return;
    c.beginPath();
    c.moveTo(pts[0][0], track.bottom);
    pts.forEach(q => c.lineTo(q[0], q[1]));
    c.lineTo(pts[pts.length - 1][0], track.bottom);
    c.closePath();
    c.fillStyle = sandGrad || '#B0672F'; c.fill();
    // a terra escurece com a profundidade: a repetição do desenho some lá embaixo
    // (um só degradê para a pista toda, assim dois pedaços de chão lado a lado não mostram emenda)
    if(!dirtShade){ dirtShade = c.createLinearGradient(0, 20, 0, 320); dirtShade.addColorStop(0, 'rgba(90,35,5,0)'); dirtShade.addColorStop(1, 'rgba(90,35,5,.6)'); }
    c.fillStyle = dirtShade; c.fill();
    grassAlong(pts, L, R);
  });
  // looping (o aro fica atrás da moto)
  track.loops.forEach(Lp => { if(Lp.cx + Lp.r * 2.2 > L && Lp.cx - Lp.r * 2.2 < R) drawLoop(Lp); });
  // pontes de tábua: ponta esquerda, meio repetido, ponta direita
  track.bridges.forEach(b => { if(b.x1 > L && b.x0 < R) drawBridge(b); });
  // zona de freio (listras vermelhas e brancas na descida) e placas de perigo antes da água
  track.tips.forEach(tp => { if(/Freie/.test(tp.text) && tp.x + 760 > L && tp.x < R) drawBrakeZone(tp); });
  track.ramps.forEach(r => { if(r.water && r.x0 - 260 > L - 80 && r.x0 - 260 < R + 80) drawWarn(r.x0 - 260); });
  // bifurcações: placas e deques de cima
  track.signs.forEach(S => { if(S.x > L - 120 && S.x < R + 120) drawSign(S); });
  track.decks.forEach(D => { if(D.x1 > L - 60 && D.x0 < R + 60) drawDeck(D); });
  // peças que se mexem e impulsionadores
  track.boosts.forEach(B => { if(B.x1 > L && B.x0 < R) drawBoost(B); });
  track.dyn.forEach(o => drawDyn(o, L, R));
  // rampas de madeira (a tábua de cima é exatamente a rampa da física)
  track.ramps.forEach(r => {
    if(r.x1 < L || r.x0 > R || !ok(PR.rampa)) return;
    const kk = (r.x1 - r.x0) / 174, ky = (r.y0 - r.y1) / 81; // (rampas mais inclinadas: o desenho estica na altura)
    c.drawImage(PR.rampa, r.x0 - 6 * kk, r.y0 - 80 * ky, PR.rampa.naturalWidth * kk, PR.rampa.naturalHeight * ky);
  });
  // bandeirinhas e chegada
  track.cps.forEach(cp => { if(cp.x > L - 80 && cp.x < R + 80) flag(cp); });
  if(track.finishX > L - 200 && track.finishX < R + 200) finishArch(track.finishX, track.groundAt(track.finishX) ?? 0);
  // letras
  letters.forEach(Lt => {
    if(Lt.taken || Lt.x < L - 60 || Lt.x > R + 60) return;
    const y = Lt.y + Math.sin(t * 3 + Lt.ph) * 5;
    let sz = 82;
    if(Lt.pop > 0){ Lt.pop = Math.max(0, Lt.pop - .02); sz *= 1 + Lt.pop * .5; }
    c.drawImage(letterSprite(Lt.ch), Lt.x - sz / 2, y - sz / 2, sz, sz);
  });
  // moto e piloto (ou a queda)
  drawBike();
  // partículas
  parts.forEach(p => {
    const a = Math.max(0, p.life / p.max);
    c.globalAlpha = a;
    c.fillStyle = p.color;
    if(p.kind === 'conf'){ c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.fillRect(-p.size, -p.size / 2, p.size * 2, p.size); c.restore(); }
    else if(p.kind === 'star'){ star(p.x, p.y, p.size * (0.6 + a * .6), p.rot); }
    else { c.beginPath(); c.arc(p.x, p.y, p.size * (p.kind === 'dust' ? 1.6 - a * .6 : 1), 0, 7); c.fill(); }
  });
  c.globalAlpha = 1;
}
function star(x, y, r, rot){
  const c = ctx;
  c.beginPath();
  for(let i = 0; i < 10; i++){ const a = rot + i * Math.PI / 5, rr2 = i % 2 ? r * .45 : r; c.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2); }
  c.closePath(); c.fill();
}
// ponte.webp: o chão da ponte fica na altura 50 do desenho; postes nas pontas
const BK = .95;
let bridgeMid = null;
function drawBridge(b){
  const c = ctx, im = PR.ponte; if(!ok(im)) return;
  if(!bridgeMid){ // o meio (x 52 a 200) espelhado para repetir sem emenda
    const w = 148, h = im.naturalHeight, cv2 = document.createElement('canvas'); cv2.width = w * 2; cv2.height = h;
    const g = cv2.getContext('2d'); g.drawImage(im, 52, 0, w, h, 0, 0, w, h);
    g.save(); g.translate(w * 2, 0); g.scale(-1, 1); g.drawImage(im, 52, 0, w, h, 0, 0, w, h); g.restore();
    bridgeMid = cv2;
  }
  const h = im.naturalHeight * BK, y = b.y - 50 * BK;
  const lw = 52 * BK, rw = 35 * BK, x0 = b.x0, x1 = b.x1;
  // os pés da ponte descem até a água
  c.fillStyle = '#9A5420';
  c.fillRect(x0 + 18 * BK, b.y, 22 * BK, track.waterY - b.y + 20);
  c.fillRect(x1 - 26 * BK, b.y, 22 * BK, track.waterY - b.y + 20);
  const mw = bridgeMid.width * BK;
  for(let x = x0 + lw; x < x1 - rw; x += mw){
    const w = Math.min(mw, x1 - rw - x);
    c.drawImage(bridgeMid, 0, 0, w / BK, im.naturalHeight, x - .5, y, w + 1, h);
  }
  c.drawImage(im, 0, 0, 52, im.naturalHeight, x0, y, lw, h);
  c.drawImage(im, 200, 0, 35, im.naturalHeight, x1 - rw, y, rw, h);
}
// looping.webp: o buraco do aro tem centro em (872, 435) e raio 305 no desenho.
// A pista da física é a borda de dentro do aro (raio r); o desenho é encaixado nela.
const LOOP_ART = {cx:872, cy:435, r:305};
function drawLoop(Lp){
  const c = ctx, im = PR.looping;
  if(ok(im)){
    const k = Lp.r / LOOP_ART.r;
    c.drawImage(im, Lp.cx - LOOP_ART.cx * k, Lp.cy - LOOP_ART.cy * k, im.naturalWidth * k, im.naturalHeight * k);
    return;
  }
  // sem o desenho: rampa de madeira em aro, no estilo da arte do looping
  // (tábuas com contorno, faixa azul, borda de grama com folhas, curvas de entrada e
  // saída, piso de tábuas sobre cavaletes com chapas azuis, flores e pedras).
  const r = Lp.r, w = Lp.r * .2, cx = Lp.cx, cy = Lp.cy, y0 = Lp.y0, Ro = r + w;
  const WOOD = '#F08A24', WOOD2 = '#D86F14', LINE = '#6E3510', BLUE = '#2FA8EC', G1 = '#5BC83A', G2 = '#2E8F22';
  const xa = cx - Ro - r * .45, xb = cx + Ro + r * .45;
  c.save();
  c.lineJoin = 'round'; c.lineCap = 'round';
  // cavaletes embaixo do piso
  c.lineWidth = 7; c.strokeStyle = '#B9651F';
  for(let x = xa + 40; x < xb - 30; x += 110){
    c.beginPath(); c.moveTo(x, y0 + 16); c.lineTo(x, y0 + 74); c.stroke();
    c.beginPath(); c.moveTo(x, y0 + 20); c.lineTo(x + 110, y0 + 70); c.moveTo(x + 110, y0 + 20); c.lineTo(x, y0 + 70); c.stroke();
  }
  c.fillStyle = '#B9651F'; c.fillRect(xa, y0 + 70, xb - xa, 9);
  c.fillStyle = BLUE;
  for(let x = xa + 40; x < xb - 30; x += 110){ c.fillRect(x - 8, y0 + 64, 16, 14); c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y0 + 71, 2.5, 0, 7); c.fill(); c.fillStyle = BLUE; }
  // colunas de madeira que seguram o aro (como na arte): duas de cada lado, com trava em X
  for(const side of [-1, 1]){
    const xs = [cx + side * Ro * .6, cx + side * Ro * .9];
    const tops = xs.map(x => cy + Math.sqrt(Math.max(0, Ro * Ro - (x - cx) ** 2)) - 8);
    c.lineWidth = 6; c.strokeStyle = '#B9651F';
    c.beginPath(); c.moveTo(xs[0], tops[0] + 10); c.lineTo(xs[1], y0 - 6); c.moveTo(xs[1], tops[1] + 10); c.lineTo(xs[0], y0 - 6); c.stroke();
    xs.forEach((x, i) => {
      c.fillStyle = WOOD2; c.fillRect(x - 9, tops[i], 18, y0 - tops[i]);
      c.lineWidth = 3; c.strokeStyle = LINE; c.strokeRect(x - 9, tops[i], 18, y0 - tops[i]);
      c.fillStyle = BLUE; c.fillRect(x - 11, y0 - 16, 22, 13); c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y0 - 9.5, 2.5, 0, 7); c.fill();
    });
  }
  // tudo o que é aro fica acima do piso
  c.save();
  const cw = Ro + r * .7; c.beginPath(); c.rect(cx - cw, cy - Ro - 60, cw * 2, y0 + 14 - (cy - Ro - 60)); c.clip();
  // borda de grama (calombinhos) e faixa azul
  c.fillStyle = G2;
  for(let i = 0; i < 64; i++){ const a = i * Math.PI / 32; c.beginPath(); c.arc(cx + Math.cos(a) * (Ro + 9), cy + Math.sin(a) * (Ro + 9), 10, 0, 7); c.fill(); }
  c.fillStyle = G1;
  for(let i = 0; i < 64; i++){ const a = i * Math.PI / 32 + .05; c.beginPath(); c.arc(cx + Math.cos(a) * (Ro + 8), cy + Math.sin(a) * (Ro + 8), 8, 0, 7); c.fill(); }
  c.lineWidth = 6; c.strokeStyle = BLUE; c.beginPath(); c.arc(cx, cy, Ro + 1, 0, 7); c.stroke();
  // madeira do aro com contorno
  c.lineWidth = w; c.strokeStyle = WOOD; c.beginPath(); c.arc(cx, cy, r + w / 2, 0, 7); c.stroke();
  c.lineWidth = w * .35; c.strokeStyle = 'rgba(255,200,120,.45)'; c.beginPath(); c.arc(cx, cy, r + w * .3, 0, 7); c.stroke();
  c.lineWidth = w * .25; c.strokeStyle = WOOD2; c.beginPath(); c.arc(cx, cy, Ro - w * .15, 0, 7); c.stroke();
  c.lineWidth = 3; c.strokeStyle = LINE;
  c.beginPath(); c.arc(cx, cy, Ro - 2, 0, 7); c.stroke();
  for(let i = 0; i < 30; i++){ // emendas e pregos
    const a = i * Math.PI * 2 / 30, ca = Math.cos(a), sa = Math.sin(a);
    c.lineWidth = 2.5; c.beginPath(); c.moveTo(cx + ca * (r + 3), cy + sa * (r + 3)); c.lineTo(cx + ca * (Ro - 3), cy + sa * (Ro - 3)); c.stroke();
    c.fillStyle = '#8C98A6';
    for(const rr of [r + 9, Ro - 10]){ const b = a + .045; c.beginPath(); c.arc(cx + Math.cos(b) * rr, cy + Math.sin(b) * rr, 2.2, 0, 7); c.fill(); }
  }
  c.lineWidth = 6; c.strokeStyle = LINE; c.beginPath(); c.arc(cx, cy, r + 1, 0, 7); c.stroke(); // borda onde a roda corre
  // folhinhas na borda de grama
  const leaf = (x, y, a) => { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = G1; c.strokeStyle = G2; c.lineWidth = 2;
    for(const k of [-.7, 0, .7]){ c.beginPath(); c.ellipse(Math.sin(k) * 9, -10, 4.5, 12, k, 0, 7); c.fill(); c.stroke(); } c.restore(); };
  for(const f of [-.95, -.75, -.5, -.25, -.05, .2]){ const a = Math.PI * f; leaf(cx + Math.cos(a) * (Ro + 16), cy + Math.sin(a) * (Ro + 16), a + Math.PI / 2); }
  c.restore();
  // piso de tábuas na pista, de uma curva até a outra (a roda corre em cima dele)
  c.fillStyle = WOOD; c.fillRect(xa, y0 - 1, xb - xa, 16);
  c.fillStyle = WOOD2; c.fillRect(xa, y0 + 10, xb - xa, 6);
  c.strokeStyle = LINE; c.lineWidth = 2.5; c.strokeRect(xa, y0 - 1, xb - xa, 17);
  for(let x = xa + 36; x < xb; x += 52){ c.beginPath(); c.moveTo(x, y0); c.lineTo(x, y0 + 15); c.stroke(); }
  c.fillStyle = BLUE; c.fillRect(xa + 2, y0 + 1, xb - xa - 4, 3);
  // flores e pedras no pé
  const flower = (x, y, col) => { c.fillStyle = col; for(let i = 0; i < 5; i++){ const a = i * Math.PI * 2 / 5; c.beginPath(); c.arc(x + Math.cos(a) * 7, y + Math.sin(a) * 7, 6, 0, 7); c.fill(); } c.fillStyle = '#FFD23F'; c.beginPath(); c.arc(x, y, 4, 0, 7); c.fill(); };
  const rock = (x, y, s2) => { c.fillStyle = '#8A949E'; c.beginPath(); c.ellipse(x, y, 16 * s2, 11 * s2, 0, Math.PI, 0); c.fill(); c.fillStyle = '#B5BEC6'; c.beginPath(); c.ellipse(x - 4 * s2, y - 5 * s2, 6 * s2, 3 * s2, 0, 0, 7); c.fill(); };
  rock(xa + 30, y0 + 80, 1); flower(xa + 70, y0 + 72, '#E8343F'); rock(cx - 40, y0 + 80, .8);
  flower(cx + 60, y0 + 74, '#FFB020'); rock(xb - 50, y0 + 80, 1.1); flower(xb - 90, y0 + 70, '#E8343F');
  c.restore();
}
// ---------- desenhos das peças que se mexem (cores da Praia) ----------
const DW = {wood:'#F08A24', wood2:'#D86F14', line:'#6E3510', blue:'#2FA8EC', blue2:'#1A6FB0', rope:'#C9A46A'};
function plank(c, x, y, w, h, rot){
  c.save(); c.translate(x, y); if(rot) c.rotate(rot);
  c.fillStyle = DW.wood; c.fillRect(-w / 2, -h / 2, w, h);
  c.fillStyle = DW.wood2; c.fillRect(-w / 2, h / 2 - h * .3, w, h * .3);
  c.lineWidth = 2.5; c.strokeStyle = DW.line; c.strokeRect(-w / 2, -h / 2, w, h);
  c.fillStyle = '#8C98A6'; c.beginPath(); c.arc(-w / 2 + 6, 0, 2, 0, 7); c.arc(w / 2 - 6, 0, 2, 0, 7); c.fill();
  c.restore();
}
// impulsionador: placa laranja com setas amarelas que andam
function drawBoost(B){
  const c = ctx, y = B.y, w = B.x1 - B.x0;
  c.save();
  c.fillStyle = '#FF8A00'; c.strokeStyle = '#8A3A00'; c.lineWidth = 3;
  c.beginPath(); c.roundRect ? c.roundRect(B.x0, y - 7, w, 14, 7) : c.rect(B.x0, y - 7, w, 14); c.fill(); c.stroke();
  c.beginPath(); c.rect(B.x0 + 4, y - 6, w - 8, 12); c.clip();
  const off = (t * 160) % 40;
  c.fillStyle = '#FFE14D';
  for(let x = B.x0 - 40 + off; x < B.x1 + 40; x += 40){
    c.beginPath(); c.moveTo(x, y - 6); c.lineTo(x + 14, y); c.lineTo(x, y + 6); c.lineTo(x + 8, y + 6); c.lineTo(x + 22, y); c.lineTo(x + 8, y - 6); c.closePath(); c.fill();
  }
  c.restore();
  // brilho em cima
  c.fillStyle = `rgba(255,225,77,${.25 + .15 * Math.sin(t * 8)})`;
  c.fillRect(B.x0, y - 22, w, 14);
}
// descida do freio: faixa listrada no chão e uma placa FREIE no começo
function drawBrakeZone(tp){
  const c = ctx, x0 = tp.x + 40, x1 = tp.x + 680;
  for(let x = x0; x < x1; x += 34){
    const y = track.groundAt(x), y2 = track.groundAt(x + 17);
    if(y === null || y2 === null) continue;
    c.strokeStyle = (Math.floor((x - x0) / 34) % 2) ? '#FFFFFF' : '#E8343F'; c.lineWidth = 7;
    c.beginPath(); c.moveTo(x, y + 4); c.lineTo(x + 17, y2 + 4); c.stroke();
  }
  const sx = tp.x - 20, sy = track.groundAt(sx) ?? tp.y;
  c.fillStyle = '#7A8794'; c.fillRect(sx - 4, sy - 120, 8, 120);
  c.save(); c.translate(sx, sy - 140);
  c.fillStyle = '#E8343F'; c.strokeStyle = '#fff'; c.lineWidth = 4;
  c.beginPath(); for(let i = 0; i < 8; i++){ const a = Math.PI / 8 + i * Math.PI / 4; c.lineTo(Math.cos(a) * 34, Math.sin(a) * 34); } c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#fff'; c.font = '800 14px Nunito, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('FREIE', 0, 1);
  c.textBaseline = 'alphabetic'; c.restore();
}
// placa amarela de atenção antes de um salto sobre a água
function drawWarn(x){
  const c = ctx, y = track.groundAt(x);
  if(y === null) return;
  c.fillStyle = '#7A8794'; c.fillRect(x - 3, y - 92, 6, 92);
  c.save(); c.translate(x, y - 112);
  c.fillStyle = '#FFD23F'; c.strokeStyle = '#3B2A1A'; c.lineWidth = 3.5;
  c.beginPath(); c.moveTo(0, -26); c.lineTo(26, 20); c.lineTo(-26, 20); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#3B2A1A'; c.font = '800 13px Nunito, sans-serif'; c.textAlign = 'center'; c.fillText('PULE', 0, 14);
  c.fillStyle = '#1E9BE0'; c.beginPath(); c.arc(0, -4, 5, 0, 7); c.fill();
  c.restore();
}
// deque de cima da bifurcação: bloco de tábuas com postes
function drawDeck(D){
  const c = ctx, y = D.y;
  // postes nas pontas (descem atrás do caminho de baixo)
  for(const x of [D.x0 + 14, D.x1 - 14]){
    c.fillStyle = 'rgba(154,84,32,.85)'; c.fillRect(x - 7, y + 20, 14, D.floor - y - 18);
    c.strokeStyle = DW.line; c.lineWidth = 2; c.strokeRect(x - 7, y + 20, 14, D.floor - y - 18);
  }
  // tábuas
  const n = Math.max(3, Math.round((D.x1 - D.x0) / 48)), w = (D.x1 - D.x0) / n;
  for(let i = 0; i < n; i++) plank(c, D.x0 + w * (i + .5), y + 13, w - 1, 26);
  c.fillStyle = '#58D23A'; c.fillRect(D.x0, y - 3, D.x1 - D.x0, 4);
  c.fillStyle = DW.blue; c.fillRect(D.x0, y + 22, D.x1 - D.x0, 4);
}
// placa antes da bifurcação: mostra a letra de cima e a de baixo
function drawSign(S){
  const c = ctx, f = track.forks[S.fork], x = S.x, y = S.y;
  c.fillStyle = '#9A5420'; c.fillRect(x - 6, y - 150, 12, 150);
  c.strokeStyle = DW.line; c.lineWidth = 2.5; c.strokeRect(x - 6, y - 150, 12, 150);
  const board = (by, up, ch, hint) => {
    c.save(); c.translate(x, by);
    c.fillStyle = up ? '#2FA8EC' : '#FF8A00'; c.strokeStyle = '#fff'; c.lineWidth = 4;
    c.beginPath(); c.moveTo(-58, -24); c.lineTo(40, -24); c.lineTo(66, 0); c.lineTo(40, 24); c.lineTo(-58, 24); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#fff'; c.font = '800 26px Nunito, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(up ? '⬆' : '⬇', -36, 1);
    if(ch){ c.drawImage(letterSprite(ch), -8, -22, 44, 44); }
    c.font = '800 17px Nunito, sans-serif'; c.lineWidth = 4; c.strokeStyle = '#fff'; c.strokeText(hint, 4, 40); c.fillStyle = '#3B2A1A'; c.fillText(hint, 4, 40);
    c.textBaseline = 'alphabetic'; c.restore();
  };
  const vale = f && f.kind === 'vale';
  board(y - 184, true, f && f.upCh, vale ? 'acelere: voe' : 'acelere');
  board(y - 104, false, f && f.downCh, vale ? 'freie: vale' : 'freie');
}
function drawDyn(o, L, R){
  const c = ctx;
  if(o.type === 'elev'){
    if(o.x1 < L - 100 || o.x0 > R + 100) return;
    const top = o.yHigh - 40, wy = track.waterY + 10;
    // trilhos azuis dos dois lados
    for(const x of [o.x0 - 8, o.x1 + 8]){
      c.fillStyle = DW.blue; c.fillRect(x - 6, top, 12, wy - top);
      c.strokeStyle = DW.blue2; c.lineWidth = 2.5; c.strokeRect(x - 6, top, 12, wy - top);
    }
    c.fillStyle = DW.blue2; c.fillRect(o.x0 - 16, top - 8, o.x1 - o.x0 + 32, 10);
    // cabos
    c.strokeStyle = '#555'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(o.x0 + 20, top); c.lineTo(o.x0 + 20, o.y); c.moveTo(o.x1 - 20, top); c.lineTo(o.x1 - 20, o.y); c.stroke();
    // plataforma de tábuas com moldura azul
    c.fillStyle = DW.blue; c.fillRect(o.x0 - 4, o.y - 2, o.x1 - o.x0 + 8, 28);
    const n = Math.round((o.x1 - o.x0) / 46);
    for(let i = 0; i < n; i++){ const w = (o.x1 - o.x0) / n; plank(c, o.x0 + w * (i + .5), o.y + 7, w - 2, 14); }
    c.strokeStyle = DW.blue2; c.lineWidth = 3; c.strokeRect(o.x0 - 4, o.y - 2, o.x1 - o.x0 + 8, 28);
    // cancela vermelha e branca na beira + sinal
    const gx = o.xe - 40, gy = o.yLow;
    c.fillStyle = '#7A8794'; c.fillRect(gx - 34, gy - 62, 10, 62);
    c.save(); c.translate(gx - 29, gy - 50);
    c.rotate(o.gate ? 0 : -Math.PI / 2 * .95);
    for(let i = 0; i < 5; i++){ c.fillStyle = i % 2 ? '#fff' : '#E8343F'; c.fillRect(i * 11, -5, 11, 10); }
    c.strokeStyle = '#7A1E22'; c.lineWidth = 2; c.strokeRect(0, -5, 55, 10);
    c.restore();
    c.fillStyle = '#333'; c.fillRect(gx - 48, gy - 104, 20, 38);
    c.fillStyle = o.gate ? '#E8343F' : '#5a1a1a'; c.beginPath(); c.arc(gx - 38, gy - 94, 6, 0, 7); c.fill();
    c.fillStyle = o.gate ? '#1f4a1f' : '#58D23A'; c.beginPath(); c.arc(gx - 38, gy - 76, 6, 0, 7); c.fill();
  } else if(o.type === 'saw'){
    if(o.px + o.L < L || o.px - o.L > R) return;
    const s = o.segs[0], gy = track.groundAt(o.px - o.L / 2 - 10) ?? o.py + 40;
    // cavalete
    c.fillStyle = DW.wood2; c.strokeStyle = DW.line; c.lineWidth = 3;
    c.beginPath(); c.moveTo(o.px - 30, gy); c.lineTo(o.px, o.py + 4); c.lineTo(o.px + 30, gy); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = DW.blue; c.beginPath(); c.arc(o.px, o.py + 2, 9, 0, 7); c.fill(); c.strokeStyle = DW.blue2; c.stroke();
    // prancha
    const ang = Math.atan2(s.by - s.ay, s.bx - s.ax), mx = (s.ax + s.bx) / 2, my = (s.ay + s.by) / 2;
    c.save(); c.translate(mx, my); c.rotate(ang);
    const Lp = o.L;
    c.fillStyle = DW.wood; c.fillRect(-Lp / 2, 0, Lp, 16);
    c.fillStyle = DW.wood2; c.fillRect(-Lp / 2, 10, Lp, 6);
    c.strokeStyle = DW.line; c.lineWidth = 3; c.strokeRect(-Lp / 2, 0, Lp, 16);
    c.lineWidth = 2; for(let x = -Lp / 2 + 40; x < Lp / 2; x += 40){ c.beginPath(); c.moveTo(x, 1); c.lineTo(x, 15); c.stroke(); }
    c.fillStyle = '#58D23A'; c.fillRect(-Lp / 2, -3, Lp, 4);
    c.restore();
  } else if(o.type === 'wob'){
    if(o.x1 < L - 60 || o.x0 > R + 60) return;
    const n = o.n, pts = [];
    for(let i = 0; i <= n; i++) pts.push([o.x0 + (o.x1 - o.x0) * i / n, o.y + o.off[i]]);
    // postes
    for(const x of [o.x0 - 6, o.x1 + 6]){
      c.fillStyle = DW.wood2; c.fillRect(x - 8, o.y - 46, 16, track.waterY - o.y + 60);
      c.strokeStyle = DW.line; c.lineWidth = 2.5; c.strokeRect(x - 8, o.y - 46, 16, track.waterY - o.y + 60);
      c.fillStyle = DW.wood; c.beginPath(); c.arc(x, o.y - 48, 10, 0, 7); c.fill(); c.stroke();
    }
    // corda de cima (acompanha as tábuas) e cordinhas
    c.strokeStyle = DW.rope; c.lineWidth = 3.5; c.beginPath();
    pts.forEach(([x, y], i) => { const yy = y - 34 - (i === 0 || i === n ? 12 : 0); i ? c.lineTo(x, yy) : c.moveTo(x - 6, o.y - 46); });
    c.lineTo(o.x1 + 6, o.y - 46); c.stroke();
    c.lineWidth = 2; c.beginPath(); pts.forEach(([x, y]) => { c.moveTo(x, y - 34); c.lineTo(x, y); }); c.stroke();
    // tábuas
    for(let i = 0; i < n; i++){
      const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
      plank(c, (ax + bx) / 2, (ay + by) / 2 + 6, bx - ax + 1, 13, Math.atan2(by - ay, bx - ax));
    }
  } else if(o.type === 'crum'){
    if(o.x1 < L || o.x0 > R || o.y > track.waterY + 60) return;
    const shake = o.state === 1 ? (Math.random() - .5) * 3 : 0;
    plank(c, (o.x0 + o.x1) / 2 + shake, o.y + 8, o.x1 - o.x0 - 2, 16, o.rot);
    // rachaduras
    c.save(); c.translate((o.x0 + o.x1) / 2 + shake, o.y + 8); c.rotate(o.rot);
    c.strokeStyle = 'rgba(80,30,5,.8)'; c.lineWidth = 1.5; c.beginPath();
    c.moveTo(-8, -7); c.lineTo(-2, -1); c.lineTo(-6, 6); c.moveTo(10, -7); c.lineTo(6, 0); c.stroke();
    c.restore();
    // pé fininho embaixo (só enquanto não caiu)
    if(o.state < 2){ c.fillStyle = 'rgba(154,84,32,.8)'; c.fillRect((o.x0 + o.x1) / 2 - 3, o.y + 16, 6, track.waterY - o.y - 10); }
  }
}
function flag(cp){
  const c = ctx, x = cp.x, y = track.groundAt(x) ?? cp.y, im = PR.bandeirinha;
  if(!ok(im)) return;
  const k = cp.got ? .95 : .85, bob = cp.got ? Math.abs(Math.sin(t * 5)) * 4 : 0;
  c.drawImage(im, x - 30 * k, y - 104 * k - bob, im.naturalWidth * k, im.naturalHeight * k);
  if(cp.got){
    c.fillStyle = '#69C442'; c.beginPath(); c.arc(x + 12, y - 118 * k, 13, 0, 7); c.fill();
    c.fillStyle = '#fff'; c.font = '800 17px Nunito, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('✓', x + 12, y - 117 * k);
    c.textBaseline = 'alphabetic';
  }
}
function finishArch(x, y){
  const c = ctx, im = PR.chegada; if(!ok(im)) return;
  const k = 1.4;
  c.drawImage(im, x - 107 * k, y - 104 * k, im.naturalWidth * k, im.naturalHeight * k);
}

// ---------- a moto ----------
// O piloto e a moto laranja do pacote visual: 8 poses numa folha (300x300 cada).
// As rodas foram tiradas do desenho; o jogo desenha rodas que giram no lugar delas.
// POSES[i] = [roda de trás x, y, roda da frente x, y, raio] dentro do quadro.
const SHEET = new Image(); SHEET.src = 'assets/images/moto-letras/moto-poses.webp';
const POSES = [[75.0, 231.8, 219.8, 229.5, 42.0], [80.2, 229.5, 227.2, 225.8, 41.6], [90.8, 230.2, 232.5, 216.0, 40.5], [117.0, 233.2, 244.5, 168.0, 40.9], [105.0, 225.8, 246.8, 183.8, 41.2], [123.0, 220.5, 244.5, 141.8, 38.2], [90.0, 236.2, 228.0, 237.8, 39.4], [77.2, 240.0, 226.5, 238.5, 42.0]];
// Poses (nomes do pacote v2): 0 ride_01 · 1 ride_02_dust · 2 ride_03_lean · 3 wheelie
// 4 jump_01 · 5 jump_02 · 6 landing · 7 ride_recover
let landT = 9, recoverT = 9;
let forcePose = null, frozen = false; // (para os testes)
function poseNow(){
  if(forcePose !== null) return forcePose;
  if(state === 'win') return 5;
  if(bike.crashed) return 5;
  if(bike.airT > .12){
    const vy = (bike.R.y - bike.R.py + bike.F.y - bike.F.py) / 2;
    return vy < 0 && Math.abs(bike.airRot) < 1 ? 4 : 5; // subindo · descendo ou girando
  }
  if(landT < .22) return 6;
  if(recoverT < .7) return 7;
  if(state === 'run' && input.back && !input.fwd) return 3;
  if(state === 'run' && input.fwd && !input.back) return 2;
  if(input.gas && state === 'run') return Math.floor(t * 8) % 2 ? 1 : 0;
  return 0;
}
function wheel(x, y, spin){
  const c = ctx, r = MLMoto.WR;
  c.save(); c.translate(x, y); c.rotate(spin);
  // pneu com cravos
  c.fillStyle = '#1A1A1A'; c.beginPath();
  for(let i = 0; i < 28; i++){ const a = i * Math.PI / 14, rr2 = i % 2 ? r : r - 2.2; c.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2); }
  c.closePath(); c.fill();
  c.fillStyle = '#3A3A3A'; c.beginPath(); c.arc(0, 0, r - 4.5, 0, 7); c.fill();
  // aro prateado
  const g = c.createRadialGradient(-3, -3, 1, 0, 0, r - 6);
  g.addColorStop(0, '#FFFFFF'); g.addColorStop(.7, '#C9CED6'); g.addColorStop(1, '#8B929C');
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, r - 6.5, 0, 7); c.fill();
  c.strokeStyle = '#6B7280'; c.lineWidth = 1.3;
  for(let i = 0; i < 8; i++){ const a = i * Math.PI / 4; c.beginPath(); c.moveTo(Math.cos(a) * 3, Math.sin(a) * 3); c.lineTo(Math.cos(a) * (r - 7), Math.sin(a) * (r - 7)); c.stroke(); }
  c.fillStyle = '#4B5563'; c.beginPath(); c.arc(0, 0, 4.5, 0, 7); c.fill();
  c.fillStyle = '#E5E7EB'; c.beginPath(); c.arc(0, 0, 2, 0, 7); c.fill();
  c.restore();
}
function drawBike(){
  const c = ctx, {R, F} = bike, a = bike.ang;
  // caiu no chão: a pose de queda do pacote (piloto voando e a moto deitada)
  if(state === 'crash' && fallAt && ok(PR.queda)){
    const im = PR.queda, k = .8 * Math.min(1, .6 + crashT * 2.5);
    c.drawImage(im, fallAt.x - im.naturalWidth * k / 2, fallAt.y - im.naturalHeight * k + 6, im.naturalWidth * k, im.naturalHeight * k);
    return;
  }
  wheel(R.x, R.y, bike.spinR);
  wheel(F.x, F.y, bike.spinF);
  if(!SHEET.complete || !SHEET.naturalWidth) return;
  const i = poseNow(), [rx, ry, fx, fy] = POSES[i];
  const fa = Math.atan2(fy - ry, fx - rx), k = MLMoto.WB / Math.hypot(fx - rx, fy - ry);
  const b = Math.max(-6, Math.min(10, bike.comp)) * .5; // suspensão: o corpo desce um pouquinho
  c.save();
  c.translate(R.x - Math.sin(a) * b, R.y + Math.cos(a) * b);
  c.rotate(a - fa);
  c.scale(k, k);
  c.drawImage(SHEET, i * 300, 0, 300, 300, -rx, -ry, 300, 300);
  c.restore();
}

function drawOverlay(){
  const c = ctx;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  // letrinhas voando até a palavra
  flyers.forEach(f => {
    const k = Math.min(1, f.t), e = 1 - (1 - k) ** 3;
    const x = f.sx + (f.ex - f.sx) * e, y = f.sy + (f.ey - f.sy) * e - Math.sin(k * Math.PI) * 80;
    const sz = (82 * scale) * (1 - .45 * e);
    c.drawImage(letterSprite(f.ch), x - sz / 2, y - sz / 2, sz, sz);
  });
  if(banner && state !== 'win'){
    const a = Math.min(1, banner.t * 3);
    c.globalAlpha = a;
    // a letra diminui até o aviso caber na largura da tela (tablet em pé, celular)
    let fs = Math.round(Math.max(20, 30 * scale));
    c.font = `600 ${fs}px Fredoka, Nunito, sans-serif`;
    while(fs > 13 && c.measureText(banner.text).width + 48 > W * .94){ fs--; c.font = `600 ${fs}px Fredoka, Nunito, sans-serif`; }
    c.textAlign = 'center'; c.textBaseline = 'middle';
    const tw = Math.min(W * .96, c.measureText(banner.text).width + 40), bh = Math.max(36, fs * 1.8), by = H * .3;
    rr(c, W / 2 - tw / 2, by - bh / 2, tw, bh, bh / 2); c.fillStyle = 'rgba(91,21,128,.85)'; c.fill();
    c.fillStyle = '#FFFFFF'; c.fillText(banner.text, W / 2, by + 1);
    c.globalAlpha = 1; c.textBaseline = 'alphabetic';
  }
}

function render(){
  drawBackground();
  drawWorld();
  drawOverlay();
}

// ---------- laço ----------
let last = 0, acc = 0;
function frame(ts){
  requestAnimationFrame(frame);
  const dt = Math.min(.05, last ? (ts - last) / 1000 : 0); last = ts;
  if(!track || frozen) return;
  if(state === 'run' || state === 'ready' || state === 'crash' || state === 'win'){
    acc += dt;
    let n = 0;
    while(acc >= DT && n < 14){ stepGame(); acc -= DT; n++; }
    if(n >= 14) acc = 0;
  }
  if(state !== 'pause') update(dt);
  render();
}

// ---------- sons ----------
let eng = null;
function ac(){
  try{
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    if(audioCtx.state !== 'running') audioCtx.resume();
    return audioCtx;
  }catch(e){ return null; }
}
function engineStart(){
  if(eng || !audioEnabled) return;
  const a = ac(); if(!a) return;
  const o = a.createOscillator(), o2 = a.createOscillator(), f = a.createBiquadFilter(), g = a.createGain();
  o.type = 'sawtooth'; o2.type = 'square'; o2.detune.value = -1200;
  f.type = 'lowpass'; f.frequency.value = 520;
  g.gain.value = 0;
  o.connect(f); o2.connect(f); f.connect(g); g.connect(a.destination);
  o.start(); o2.start();
  eng = {o, o2, f, g};
}
function engineVol(v){ if(eng) eng.g.gain.setTargetAtTime(v, audioCtx.currentTime, .08); }
function engineSet(speed, gas){
  if(!audioEnabled){ engineVol(0); return; }
  if(!eng) engineStart();
  if(!eng) return;
  const f = 42 + Math.min(1, Math.abs(speed) / 720) * 70 + (gas ? 18 : 0);
  eng.o.frequency.setTargetAtTime(f, audioCtx.currentTime, .06);
  eng.o2.frequency.setTargetAtTime(f, audioCtx.currentTime, .06);
  engineVol(state === 'crash' ? 0 : (gas ? .05 : .03));
}
function engineStop(){
  if(!eng) return;
  const e = eng; eng = null;
  try{ e.g.gain.setTargetAtTime(0, audioCtx.currentTime, .05); e.o.stop(audioCtx.currentTime + .3); e.o2.stop(audioCtx.currentTime + .3); }catch(err){}
}
function tone(freqs, dur, type, vol){
  if(!audioEnabled) return;
  const a = ac(); if(!a) return;
  const t0 = a.currentTime;
  freqs.forEach((f, i) => {
    const o = a.createOscillator(), g = a.createGain();
    o.type = type || 'sine'; o.frequency.value = f;
    const st = t0 + i * dur * .8;
    g.gain.setValueAtTime(vol || .12, st); g.gain.exponentialRampToValueAtTime(.001, st + dur);
    o.connect(g); g.connect(a.destination); o.start(st); o.stop(st + dur + .02);
  });
}
function sfx(k){
  if(k === 'letter') tone([660, 880, 1175], .12, 'triangle', .12);
  else if(k === 'check') tone([523, 784], .14, 'triangle', .1);
  else if(k === 'land') tone([110, 80], .08, 'sine', .14);
  else if(k === 'flip') tone([523, 659, 784, 1047], .09, 'square', .05);
  else if(k === 'crash') tone([330, 247, 196, 147], .12, 'triangle', .1);
  else if(k === 'splash') tone([700, 400, 220], .1, 'sine', .1);
  else if(k === 'win') tone([523, 659, 784, 1047, 1319], .14, 'triangle', .11);
}

// ---------- controles ----------
function press(k, on, btn){
  input[k] = on ? 1 : 0;
  if(btn) btn.classList.toggle('on', !!on);
}
document.querySelectorAll('.ml-pb').forEach(b => {
  const k = b.dataset.k;
  b.addEventListener('pointerdown', e => {
    e.preventDefault();
    try{ b.setPointerCapture(e.pointerId); }catch(err){}
    press(k, true, b);
  });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => b.addEventListener(ev, () => press(k, false, b)));
  b.addEventListener('contextmenu', e => e.preventDefault());
});
// tocou na tela no computador com toque: mostra os botões
stage.addEventListener('pointerdown', e => { if(e.pointerType === 'touch'){ TOUCH = true; if(state !== 'menu' && state !== 'win') $('mlPad').hidden = false; } });
const KEYS = {ArrowUp:'gas', KeyW:'gas', Space:'gas', ArrowDown:'brake', KeyS:'brake', ArrowLeft:'back', KeyA:'back', ArrowRight:'fwd', KeyD:'fwd'};
document.addEventListener('keydown', e => {
  if(state === 'menu' || e.target.closest && e.target.closest('input, textarea')) return;
  const k = KEYS[e.code];
  if(k){ e.preventDefault(); press(k, true, document.querySelector(`.ml-pb[data-k="${k}"]`)); return; }
  if(e.code === 'KeyR' && state !== 'win'){ startRun(); }
  if(e.code === 'KeyP' || e.code === 'Escape'){ state === 'pause' ? resume() : pause(); }
});
document.addEventListener('keyup', e => { const k = KEYS[e.code]; if(k) press(k, false, document.querySelector(`.ml-pb[data-k="${k}"]`)); });
window.addEventListener('blur', () => Object.keys(input).forEach(k => input[k] = 0));
document.addEventListener('visibilitychange', () => { if(document.hidden) pause(); });

$('mlPlayBtn').addEventListener('click', enterPlay);
$('mlPauseBtn').addEventListener('click', pause);
$('mlRestartBtn').addEventListener('click', () => { if(state !== 'win') startRun(); });
$('mlResume').addEventListener('click', resume);
$('mlRestart').addEventListener('click', startRun);
$('mlQuit').addEventListener('click', exitPlay);
$('mlNext').addEventListener('click', () => { if(faseIdx < ML_FASES.length - 1){ faseIdx++; fase = ML_FASES[faseIdx]; const d = loadSave(); d.fase = faseIdx; save(d); paintFases(); } startRun(); });
$('mlAgain').addEventListener('click', startRun);
$('mlWinQuit').addEventListener('click', exitPlay);
// saiu da tela cheia no meio da fase: pausa
let wasFs = false;
new MutationObserver(() => {
  const fs = gw.classList.contains('is-fs');
  if(wasFs && !fs && gw.classList.contains('ml-playing')) pause();
  wasFs = fs;
}).observe(gw, {attributes:true, attributeFilter:['class']});

// ---------- início ----------
setupSoundButton(); paintLevelStars(); setupStarsReset(); setupFullscreen(); // (sem álbum)
// volta na última fase escolhida (se ainda estiver liberada); senão, a primeira que falta fazer
{ const d = loadSave(); let i = typeof d.fase === 'number' ? d.fase : ML_FASES.findIndex((f, k) => faseOpen(k) && !faseGot(f.id));
  if(i < 0 || i >= ML_FASES.length || !faseOpen(i)) i = 0;
  faseIdx = i; fase = ML_FASES[i]; paintFases(); }
// "Zerar estrelas deste jogo" também apaga as palavras formadas
resetExtra.push({count:()=> (loadSave().words || []).length, clear:()=>{ try{ localStorage.removeItem(SAVE_KEY); }catch(e){} }, text:n => `${n} ${n === 1 ? 'palavra formada' : 'palavras formadas'}`});
paintWordsPill();
resize();
buildTrack();
snapCam();
requestAnimationFrame(frame);

// para os testes
window.ML = {get state(){ return state; }, get scale(){ return scale; }, get dpr(){ return dpr; }, get bike(){ return bike; }, get letters(){ return letters; }, get slots(){ return slots; }, get track(){ return track; }, get runT(){ return runT; }, get crashes(){ return crashes; }, input, cam, startRun, enterPlay, stepGame, update, render, pose(i){ forcePose = i; }, setFase(i){ faseIdx = i; fase = ML_FASES[i]; paintFases(); }, get faseIdx(){ return faseIdx; }, get wrongs(){ return wrongs; }, get banner(){ return banner; }, get helpOn(){ return helpOn; }, forceCrash(){ if(state === 'run') crash(true); }, freeze(v){ frozen = v; }, zoom(z){ zoomDbg = z; resize(); snapCam(); }};
})();
