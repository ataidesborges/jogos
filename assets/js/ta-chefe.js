// ============================================================
// Tabuada Aventura: Mundo 5 (Vulcão) e o CHEFÃO
//  • Fases 5-1 e 5-2 (pedras que piscam, jatos de lava, morcegos...)
//  • Chefe: o Besouro de Fogo voa na arena soltando bolas de fogo e dando
//    rasantes. Para atacá-lo é preciso ganhar PODERES: o tempo para, aparecem
//    3 cristais e a criança TOCA na resposta certa (ou teclas 1, 2, 3).
//    Depois usa o botão ⚡ (ou a tecla X): Raio, Gelo (ele congela e cai:
//    pular em cima dá dano extra) ou Chuva de estrelas. Depois de 2 acertos
//    seguidos, a próxima conta vale o Super Golpe. Vencendo, ela recupera a
//    10ª página do livro.
// (usa ta-corrida.js, ta-fases.js e ta-historia.js)
// ============================================================

// ---------- fases do vulcão ----------
Object.assign(window.LEVEL_DEFS, {
  '5-1': {
    name:'Estrada de lava', theme:4, ph:5,
    goal:'Cuidado com a lava! Pule nas pedras quando elas aparecerem e espere os jatos de fogo baixarem.',
    build(B){
      B.sign(330, 'Vulcão! 🌋 Cuidado com a lava');
      B.coins(450, GY - 36, 5);
      B.ground(760);
      // pedras que piscam sobre a lava
      B.blink(80, GY - 20, 104, 0); B.blink(250, GY - 60, 104, .7); B.blink(420, GY - 20, 104, 1.4);
      B.coins(130, GY - 120, 1); B.coins(300, GY - 170, 1); B.coins(470, GY - 120, 1);
      B.gap(590);
      B.check(40);
      // jatos de lava: passar na hora certa
      B.sign(60, 'Jatos de fogo! Espere baixar 🔥');
      B.geyser(260, 0); B.geyser(480, 1.2);
      B.coins(260, GY - 190, 1); B.coins(480, GY - 190, 1);
      B.bonus(560);
      B.ground(860);
      // bichinhos e morcegos
      B.enemy(330, 140, 60); B.bat(420, GY - 140, 90, 80);
      B.coins(120, GY - 36, 6, 50);
      B.star(420, GY - 260);
      B.ground(620);
      // pontes que caem
      B.bridge(90, GY - 14); B.bridge(240, GY - 48); B.bridge(390, GY - 14); B.bridge(540, GY - 48);
      B.coins(138, GY - 60, 1); B.coins(288, GY - 94, 1); B.coins(438, GY - 60, 1); B.coins(588, GY - 94, 1);
      B.gap(690);
      B.check(40); B.heart(140);
      // mola até a plataforma alta
      B.spring(220);
      B.plat(330, GY - 230, 160);
      B.star(410, GY - 380);
      B.coins(350, GY - 266, 3, 40);
      B.ground(720);
      // final
      B.geyser(200, .4); B.enemy(520, 150, 70);
      B.blink(720, GY - 40, 110, .5);
      B.bonus(60);
      B.flag(1000);
      B.ground(700);
      B.gap(190);
      B.ground(700);
    },
  },
  '5-2': {
    name:'Subida do vulcão', theme:4, ph:5,
    goal:'Suba o vulcão! Use as pedras que se mexem, desvie das bolas de espinho e ache os corações.',
    build(B){
      B.sign(330, 'Suba até o topo do vulcão! 🌋');
      B.ground(720);
      // escadaria de pedras que sobem e descem
      B.moving(80, GY - 40, 110, 28, 1.4, 0); B.moving(260, GY - 90, 110, 32, 1.5, 1.4); B.moving(440, GY - 140, 110, 28, 1.4, 2.8);
      B.coins(110, GY - 130, 1); B.coins(290, GY - 190, 1); B.coins(470, GY - 240, 1);
      B.star(495, GY - 330);
      B.gap(600);
      B.check(40);
      // bolas de espinho girando
      B.sign(80, 'Passe na hora certa! ⚙️');
      B.spinner(300, GY - 60, 74, 1.6, 0);
      B.spinner(560, GY - 110, 80, -1.4, 1.5);
      B.coins(240, GY - 36, 3); B.coins(520, GY - 36, 3);
      B.ground(800);
      // plataformas que andam para os lados
      B.hmove(130, GY - 50, 150, 90, 1.2, 0);
      B.hmove(430, GY - 90, 150, 90, 1.2, 2);
      B.coins(190, GY - 90, 2); B.coins(490, GY - 130, 2);
      B.gap(700);
      B.check(40); B.heart(130);
      B.bonus(220);
      // morcegos e jatos
      B.bat(560, GY - 80, 110, 90); B.geyser(700, 0); B.geyser(860, 1.1);
      B.ground(1000);
      // pedras piscando + estrela
      B.blink(80, GY - 30, 104, .2); B.blink(240, GY - 90, 104, .9); B.blink(400, GY - 150, 104, 1.6);
      B.plat(580, GY - 170, 130);
      B.star(645, GY - 300);
      B.gap(760);
      B.check(40);
      B.enemy(300, 160, 70); B.enemy(620, 140, 80);
      B.crusher(780, 72, .3);
      B.coins(120, GY - 36, 8, 50);
      B.flag(1080);
      B.ground(1450);
    },
  },
  'chefe': {
    name:'O Besouro de Fogo', theme:4, ph:5, boss:true,
    goal:'Toque na resposta certa para ganhar poderes e ataque o Besouro de Fogo!',
    build(B){
      // arena fechada (paredes que não quebram)
      B.ground(1400);            // o chão vai de -300 até 1100
      B.wallAt(-80, ARENA.x0);
      B.wallAt(ARENA.x1, 940);
      B.flag(99000);             // sem bandeira: a fase acaba quando o chefe é derrotado
    },
  },
});

// ---------- o chefe ----------
const BOSS_HP = 14;
const ARENA = {x0:40, x1:820, cx:430};
const BOSS_POWERS = {
  raio:    {name:'Raio', icon:'⚡', color:'#FACC15', shots:3, dmg:1},
  gelo:    {name:'Gelo', icon:'❄️', color:'#38BDF8', shots:1, dmg:0},
  estrelas:{name:'Chuva de estrelas', icon:'🌟', color:'#A855F7', shots:1, dmg:3},
  super:   {name:'Super Golpe', icon:'💥', color:'#F97316', shots:1, dmg:4},
};
// figuras do Besouro (todas olhando para a direita)
const BOSS_ART = {};
['voa', 'bravo', 'tonto', 'ri'].forEach(k=>{ BOSS_ART[k] = new Image(); BOSS_ART[k].src = `assets/images/chefe/${k}.webp`; });
const POWER_ORDER = ['raio', 'gelo', 'estrelas'];
// antes de cada conta vem uma ONDA de desafios: pular e desviar enquanto o
// poder carrega. [segundo em que começa, o quê]
const WAVE_SECS = 10.5;
const WAVES = [
  [[1, 'roll'], [3.4, 'roll'], [5.6, 'rain'], [8.4, 'roll']],
  [[.8, 'rain'], [3.2, 'dive'], [7.6, 'roll']],
  [[.8, 'dive'], [5, 'roll'], [6.6, 'rain'], [9, 'roll']],
];

function startBoss(r){
  r.boss = {
    hp:BOSS_HP, x:ARENA.cx, y:-130, t:0, face:-1, hit:0, frozen:0, dive:null,
    fires:[], rolls:[], shots:[], orbs:null, orbN:0, power:null, dead:0, taunt:0, combo:0, intro:2.4,
    wave:null, waveN:0,
  };
  r.camX = ARENA.cx - W / 2;
  r.x = r.check.x = ARENA.x0 + 90; r.safe = [{x:r.x, y:GY}];
}
function bossFlying(b){ return !b.frozen && !b.dive; }

function updateBoss(dt){
  const r = run, b = r.boss;
  if(!b) return;
  r.camX = ARENA.cx - W / 2; r.camY = 0;
  b.t += dt; b.hit = Math.max(0, b.hit - dt); b.taunt = Math.max(0, b.taunt - dt);
  if(b.dead){
    b.dead += dt; b.y += 220 * dt * Math.min(1, b.dead); if(b.y > GY - 30) b.y = GY - 30;
    if(Math.random() < .5) part(b.x + (Math.random() - .5) * 90, b.y + (Math.random() - .5) * 60, (Math.random() - .5) * 200, -Math.random() * 200, .7, ['#FDE047', '#FB923C', '#fff'][Math.floor(Math.random() * 3)], 5, 'star');
    if(b.dead > 2.4 && r.state === 'run'){ r.starsGot = Math.max(1, r.hearts); r.page = true; finishRun(); }
    return;
  }
  if(r.state !== 'run') return;
  const angry = b.hp <= BOSS_HP / 2;
  // a entrada: ele desce e o nome aparece
  if(b.intro > 0){
    b.intro -= dt;
    r.banner = null; // só o nome dele na tela
    b.y += (100 - b.y) * Math.min(1, dt * 3);
    updateAttackButton();
    return;
  }
  // enquanto a conta está na tela o tempo "para": dá para pensar sem pressa
  const thinking = !!b.orbs;

  // ---- movimento do besouro ----
  if(thinking){
    // fica de lado, para não tampar a conta
    b.x += (ARENA.x1 - 105 + Math.sin(b.t * .9) * 14 - b.x) * Math.min(1, dt * 3);
    b.y += (112 + Math.sin(b.t * 2) * 8 - b.y) * Math.min(1, dt * 3);
    b.face = -1;
  } else if(b.frozen > 0){
    b.frozen = Math.max(0, b.frozen - dt); // nunca negativo: senão as contas param
    b.y = Math.min(GY - 34, b.y + 420 * dt);
  } else if(b.dive){
    const d = b.dive;
    if(d.warn > 0){ d.warn -= dt; b.x += (d.from - b.x) * Math.min(1, dt * 4); b.y += (GY - 30 - b.y) * Math.min(1, dt * 4); }
    else {
      b.x += d.dir * (angry ? 430 : 360) * dt; b.y = GY - 30; b.face = d.dir;
      if((d.dir > 0 && b.x > ARENA.x1 - 40) || (d.dir < 0 && b.x < ARENA.x0 + 40)) b.dive = null;
    }
  } else {
    const tx = ARENA.cx + Math.sin(b.t * (angry ? 1.1 : .7)) * 300;
    b.face = tx > b.x ? 1 : -1;
    b.x += (tx - b.x) * Math.min(1, dt * 1.5);
    b.y += (100 + Math.sin(b.t * 2.3) * 22 - b.y) * Math.min(1, dt * 3);
  }

  // ---- a onda de desafios ----
  if(!b.wave && !b.power && !b.orbs && !b.shots.length && !b.frozen && !b.dive){
    b.wave = {t:0, i:0, plan:WAVES[b.waveN++ % WAVES.length]};
    r.banner = {text:'Pule e desvie! O poder está carregando ⚡', t:2.4};
  }
  const w = b.wave;
  if(w){
    w.t += dt * (angry ? 1.12 : 1);
    while(w.i < w.plan.length && w.t >= w.plan[w.i][0]) bossTrick(w.plan[w.i++][1]);
    // a conta só aparece quando a arena está limpa de novo
    if(w.t >= WAVE_SECS && !b.fires.length && !b.rolls.length && !b.dive){ b.wave = null; askBoss(); }
  }

  // bolas de fogo rolando pelo chão: pular por cima
  b.rolls.forEach(o=>{
    if(o.warn > 0){ o.warn -= dt; return; }
    o.x += o.dir * (angry ? 290 : 235) * dt; o.rot += o.dir * dt * 11;
    if(Math.random() < .6) part(o.x - o.dir * 14, GY - 8 - Math.random() * 14, -o.dir * 60, -50, .35, '#FB923C', 4, 'spark');
    if(Math.abs(o.x - r.x) < 22 && r.y > GY - 24) hurt();
    if(o.x < ARENA.x0 - 10 || o.x > ARENA.x1 + 10) o.gone = true;
  });
  b.rolls = b.rolls.filter(o => !o.gone);
  // fogo caindo
  if(!thinking) b.fires.forEach(f=>{
    if(f.warn > 0){ f.warn -= dt; f.y = -20; return; }
    f.vy += 900 * dt; f.y += (260 + f.vy) * dt;
    if(Math.random() < .6) part(f.x + (Math.random() - .5) * 8, f.y - 10, (Math.random() - .5) * 30, -40, .35, '#FB923C', 4, 'spark');
    if(Math.abs(f.x - r.x) < 24 && f.y > r.y - 46 && f.y < r.y + 4){ f.gone = true; hurt(); }
    if(f.y >= GY - 4){ f.gone = true; for(let i = 0; i < 8; i++) part(f.x, GY - 6, (Math.random() - .5) * 220, -Math.random() * 200, .45, '#F97316', 4, 'spark'); }
  });
  b.fires = b.fires.filter(f => !f.gone);

  // encostar no besouro
  const dx = b.x - r.x, dy = b.y - (r.y - 22);
  if(thinking){ /* parado pensando: ninguém se machuca */ }
  else if(b.frozen > 0){
    // congelado: pular em cima dá dano extra
    if(Math.abs(dx) < 58 && r.vy > 0 && r.y > b.y - 40 && r.y < b.y){
      damageBoss(1); r.vy = -620; r.jumps = 1; b.frozen = 0;
      r.banner = {text:'💥 Pisão no Besouro! Dano extra!', t:1.4}; stompSound();
    }
  } else if((b.dive && b.dive.warn <= 0) || b.y > GY - 90){
    if(Math.abs(dx) < 50 && Math.abs(dy) < 34) hurt();
  }

  if(b.orbs) b.orbs.age += dt;
  updateAttackButton();

  // ---- ataques voando até o besouro ----
  b.shots.forEach(s=>{
    s.t += dt;
    const ax = b.x - s.x, ay = b.y - s.y, d = Math.hypot(ax, ay) || 1;
    s.x += ax / d * 640 * dt; s.y += ay / d * 640 * dt;
    if(Math.random() < .7) part(s.x, s.y, (Math.random() - .5) * 60, (Math.random() - .5) * 60, .3, BOSS_POWERS[s.kind].color, 3, 'spark');
    if(d < 46){
      s.gone = true;
      if(s.kind === 'gelo'){
        damageBoss(2);
        if(!b.dead){
          b.frozen = 4; b.dive = null;
          r.banner = {text:'❄️ Congelado! Pule em cima para dar mais dano!', t:2.4};
          say('Congelou! Pule em cima!', 1);
          tone([1200, 900, 1400], .5, 'sine', .06);
        }
      } else damageBoss(s.kind === 'super' ? BOSS_POWERS.super.dmg : 1);
    }
  });
  b.shots = b.shots.filter(s => !s.gone && s.t < 3);
}

// um desafio da onda
function bossTrick(kind){
  const r = run, b = r.boss;
  if(kind === 'dive'){
    const fromLeft = r.x > ARENA.cx;
    b.dive = {warn:1.2, from:fromLeft ? ARENA.x0 + 50 : ARENA.x1 - 50, dir:fromLeft ? 1 : -1};
    r.banner = {text:'⚠️ Rasante! PULE por cima dele!', t:1.4};
    say('Pule!', 1.1);
    tone([220, 180, 220], .4, 'sawtooth', .05);
  } else if(kind === 'roll'){
    // vem do lado mais longe da criança
    const dir = r.x > ARENA.cx ? 1 : -1;
    b.rolls.push({x:dir > 0 ? ARENA.x0 + 18 : ARENA.x1 - 18, dir, warn:.8, rot:0});
    tone([200, 260], .18, 'square', .04);
  } else {
    // chuva de 3 bolas de fogo perto da criança
    [0, 1, 2].forEach(i=>{
      const x = Math.max(ARENA.x0 + 20, Math.min(ARENA.x1 - 20, r.x + (i - 1) * 130 + (Math.random() - .5) * 60));
      b.fires.push({x, y:b.y + 30, warn:.8 + i * .45, vy:0});
    });
  }
}

// abre a pergunta: 3 cristais para tocar no meio da tela
function askBoss(){
  const r = run, b = r.boss;
  const q = doorQuestion();
  const kind = b.combo >= 2 ? 'super' : POWER_ORDER[b.orbN % 3];
  if(kind !== 'super') b.orbN++;
  b.orbs = {q, kind, age:0};
  b.fires = []; b.rolls = [];
  const pw = BOSS_POWERS[kind];
  r.banner = {text:kind === 'super' ? '💥 Vale o SUPER GOLPE!' : `Toque na resposta! ${pw.icon}`, t:2.8};
  say(`${q.spoken}?`, 0.95);
  tone([660, 880], .2, 'triangle', .05);
}

function answerBoss(v){
  const r = run, b = r && r.boss;
  if(!b || !b.orbs || r.state !== 'run' || b.orbs.age < .35) return;
  const q = b.orbs.q, kind = b.orbs.kind, pw = BOSS_POWERS[kind];
  const ox = ARENA.cx + (q.opts.indexOf(v) - 1) * 200, oy = 190;
  if(v === q.ans){
    b.combo = kind === 'super' ? 0 : b.combo + 1;
    b.power = {kind, shots:pw.shots};
    if(r.hearts < 3) r.hearts++; // acertar a conta devolve um coração
    for(let k = 0; k < 24; k++){ const a = k / 24 * 6.28; part(ox, oy, Math.cos(a) * 260, Math.sin(a) * 260, .7, pw.color, 4, 'star'); }
    r.banner = {text:`✔ ${q.text} = ${q.ans}! ${pw.icon} ${pw.name}: aperte o botão ${pw.icon}`, t:2.8};
    say(`${q.spoken} é igual a ${q.ans}! ${pw.name}!`, 0.95);
    tone([523, 659, 784, 1047], .5, 'triangle', .07);
    r.happy = 1.2;
  } else {
    b.combo = 0;
    r.banner = {text:`✖ ${q.text} = ${q.ans}. O Besouro deu risada!`, t:2.6};
    say(`Ops! ${q.spoken} é ${q.ans}.`, 0.95);
    tone([330, 262, 196], .4, 'triangle', .06);
    if(typeof walletAdd === 'function') walletAdd(-5);
    b.taunt = 1.8;
  }
  b.orbs = null;
  updateAttackButton();
}

// os cristais são botões por cima do jogo
function updateOrbButtons(){
  const box = document.getElementById('taOrbs');
  if(!box) return;
  const r = run, b = r && r.boss;
  const o = b && !b.dead && r.state === 'run' ? b.orbs : null;
  box.hidden = !o;
  if(!o){ box._orbs = null; if(box.firstChild) box.innerHTML = ''; return; }
  if(box._orbs === o) return;
  box._orbs = o;
  box.style.setProperty('--orb', BOSS_POWERS[o.kind].color);
  box.innerHTML = o.q.opts.map(v => `<button type="button" class="ta-orb" aria-label="Resposta ${v}"><span>${v}</span></button>`).join('');
  [...box.children].forEach((btn, i)=>{
    const go = e => { e.preventDefault(); e.stopPropagation(); answerBoss(o.q.opts[i]); };
    btn.addEventListener('pointerdown', go);
    btn.addEventListener('click', e => { if(e.detail === 0) go(e); }); // teclado / leitor de tela
  });
}

function damageBoss(n){
  const r = run, b = r.boss;
  if(b.dead) return;
  b.hp = Math.max(0, b.hp - n); b.hit = .35; r.shake = .25;
  for(let i = 0; i < 14; i++) part(b.x, b.y, (Math.random() - .5) * 320, (Math.random() - .5) * 320, .6, '#FDE047', 4, 'star');
  tone([392, 262], .2, 'square', .06);
  if(b.hp > 0 && b.hp <= BOSS_HP / 2 && !b.angrySaid){ b.angrySaid = true; r.banner = {text:'🔥 O Besouro ficou bravo!', t:2}; say('O Besouro ficou bravo!', 1); }
  if(b.hp <= 0){
    b.dead = .01; b.orbs = null; b.power = null; b.wave = null; b.fires = []; b.rolls = []; b.shots = []; r.inv = 9;
    r.banner = {text:'🎉 Você derrotou o Besouro de Fogo!', t:3};
    say('Você derrotou o Besouro de Fogo!', 0.95);
    stopMusic(); tone([523, 659, 784, 1047, 1319], 1, 'triangle', .08);
    updateAttackButton();
  }
}

function pressAttack(){
  const r = run;
  if(!r || !r.boss || r.state !== 'run' || !r.boss.power || r.boss.dead) return;
  const b = r.boss, kind = b.power.kind, pw = BOSS_POWERS[kind];
  if(kind === 'estrelas'){
    for(let i = 0; i < 3; i++) b.shots.push({kind, x:b.x - 120 + i * 120, y:-20 - i * 40, t:0});
  } else b.shots.push({kind, x:r.x + r.face * 20, y:r.y - 34, t:0});
  tone([880, 1320], .18, 'square', .05);
  if(--b.power.shots <= 0) b.power = null;
  updateAttackButton();
}

function updateAttackButton(){
  updateOrbButtons();
  const btn = document.getElementById('taAtk');
  if(!btn) return;
  const r = run, b = r && r.boss;
  btn.hidden = !b || b.dead > 0;
  if(btn.hidden) return;
  const p = b.power && BOSS_POWERS[b.power.kind];
  const label = p ? `${p.icon}<small>${b.power.shots > 1 ? 'x' + b.power.shots : 'Atacar'}</small>` : '⚡<small>sem poder</small>';
  if(btn._label !== label){ btn._label = label; btn.innerHTML = label; }
  btn.classList.toggle('ready', !!p);
}

// ---------- desenho ----------
function drawBossArena(c){
  const r = run, b = r.boss;
  if(!b) return;
  // aviso das bolas de fogo e o fogo caindo
  b.fires.forEach(f=>{
    if(f.warn > 0){
      c.save(); c.globalAlpha = .45 + .35 * Math.abs(Math.sin(f.warn * 18));
      c.fillStyle = '#EF4444'; c.beginPath(); c.ellipse(f.x, GY - 3, 22, 6, 0, 0, Math.PI * 2); c.fill();
      c.restore();
      c.fillStyle = '#fff'; c.font = '800 18px Nunito, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('!', f.x, GY - 22);
    } else {
      [['#B91C1C', 13], ['#F97316', 9], ['#FDE047', 5]].forEach(([col, rad]) => dot(c, f.x, f.y, rad, col));
      c.fillStyle = 'rgba(251,146,60,.6)'; c.beginPath(); c.moveTo(f.x - 9, f.y); c.lineTo(f.x, f.y - 30); c.lineTo(f.x + 9, f.y); c.fill();
    }
  });
  // bolas rolando (antes, um aviso na beirada)
  b.rolls.forEach(o=>{
    if(o.warn > 0){
      c.save(); c.globalAlpha = .5 + .5 * Math.abs(Math.sin(o.warn * 16));
      c.fillStyle = '#EF4444'; c.beginPath(); c.arc(o.x, GY - 20, 15, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#fff'; c.font = '900 20px Nunito, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('!', o.x, GY - 19);
      c.restore();
      return;
    }
    c.save(); c.translate(o.x, GY - 15); c.shadowColor = '#F97316'; c.shadowBlur = 16;
    c.rotate(o.rot);
    [['#B91C1C', 16], ['#F97316', 11], ['#FDE047', 6]].forEach(([col, rad]) => dot(c, 0, 0, rad, col));
    c.fillStyle = '#7C2D12'; [[8, 4], [-7, -7], [-4, 9]].forEach(([x, y]) => dot(c, x, y, 2.6, '#7C2D12'));
    c.restore();
  });
  // ataques
  b.shots.forEach(s=>{
    const pw = BOSS_POWERS[s.kind];
    c.save(); c.shadowColor = pw.color; c.shadowBlur = 16;
    if(s.kind === 'super'){
      [['#B91C1C', 26], ['#F97316', 19], ['#FDE047', 12], ['#fff', 6]].forEach(([col, rad]) => dot(c, s.x, s.y, rad, col));
      c.globalAlpha = .6; c.fillStyle = '#FDE047'; starPath(c, s.x, s.y, 34 + Math.sin(s.t * 40) * 5, 10); c.fill();
    }
    else if(s.kind === 'estrelas'){ c.fillStyle = '#FDE047'; starPath(c, s.x, s.y, 16, 7); c.fill(); }
    else if(s.kind === 'gelo'){ c.fillStyle = '#BAE6FD'; c.beginPath(); c.arc(s.x, s.y, 11, 0, Math.PI * 2); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2; for(let k = 0; k < 3; k++){ const g = k * Math.PI / 3; c.beginPath(); c.moveTo(s.x - Math.cos(g) * 12, s.y - Math.sin(g) * 12); c.lineTo(s.x + Math.cos(g) * 12, s.y + Math.sin(g) * 12); c.stroke(); } }
    else { c.strokeStyle = '#FDE047'; c.lineWidth = 7; c.beginPath(); c.moveTo(s.x - 8, s.y - 16); c.lineTo(s.x + 3, s.y - 3); c.lineTo(s.x - 4, s.y + 2); c.lineTo(s.x + 8, s.y + 16); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.stroke(); }
    c.restore();
  });
  drawBeetle(c, b, r);
}

function drawBeetle(c, b, r){
  const key = b.dead ? 'tonto' : b.taunt > 0 ? 'ri' : (b.hp <= BOSS_HP / 2 || b.dive) ? 'bravo' : 'voa';
  const im = BOSS_ART[key];
  if(im.complete && im.naturalWidth){
    const w = key === 'bravo' ? 176 : 164, h = w * im.naturalHeight / im.naturalWidth;
    c.save();
    c.translate(b.x + (b.hit > 0 ? Math.sin(b.t * 80) * 5 : 0), b.y - 6);
    if(b.hp <= BOSS_HP / 2 && !b.frozen && !b.dead){ const g = c.createRadialGradient(0, 0, 20, 0, 0, 110); g.addColorStop(0, 'rgba(251,146,60,.55)'); g.addColorStop(1, 'rgba(251,146,60,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 110, 0, Math.PI * 2); c.fill(); }
    c.scale(b.face, 1);
    if(b.dead) c.rotate(Math.sin(b.dead * 8) * .2);
    else if(!b.frozen){ const f = Math.sin(b.t * 9); c.rotate(b.dive && b.dive.warn <= 0 ? .16 : f * .035); c.scale(1 - f * .02, 1 + f * .03); }
    if(b.hit > 0 && Math.floor(b.hit * 30) % 2) c.globalAlpha = .45;
    c.drawImage(im, -w / 2, -h / 2, w, h);
    c.restore();
  } else drawBeetleShape(c, b);
  drawBossIce(c, b);
}
// desenho simples, usado só enquanto a figura não carrega
function drawBeetleShape(c, b){
  const angry = b.hp <= BOSS_HP / 2, t = b.t;
  c.save();
  c.translate(b.x, b.y);
  if(b.dead) c.rotate(Math.min(2.6, b.dead * 3));
  c.scale(b.face, 1);
  if(angry && !b.frozen){ const g = c.createRadialGradient(0, 0, 10, 0, 0, 90); g.addColorStop(0, 'rgba(251,146,60,.55)'); g.addColorStop(1, 'rgba(251,146,60,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 90, 0, Math.PI * 2); c.fill(); }
  // asas de fogo
  if(!b.frozen && !b.dead){
    const flap = Math.sin(t * (angry ? 26 : 18)) * .35;
    [-1, 1].forEach(sd=>{
      c.save(); c.translate(-8, -18); c.rotate(-.6 * sd - flap * sd - .2);
      const g = c.createLinearGradient(0, 0, -70, -20); g.addColorStop(0, 'rgba(239,68,68,.9)'); g.addColorStop(1, 'rgba(253,224,71,.65)');
      c.fillStyle = g; c.beginPath(); c.ellipse(-36, -6 * sd, 40, 15, sd * .2, 0, Math.PI * 2); c.fill();
      c.restore();
    });
  }
  // patas
  c.strokeStyle = '#1C1917'; c.lineWidth = 6; c.lineCap = 'round';
  [-30, -4, 22].forEach((px, i)=>{ const k = b.frozen ? 0 : Math.sin(t * 12 + i) * 4; c.beginPath(); c.moveTo(px, 16); c.lineTo(px - 8, 30 + k); c.stroke(); });
  // carapaça
  const sh = c.createRadialGradient(-14, -18, 6, 0, 0, 60);
  sh.addColorStop(0, '#F87171'); sh.addColorStop(.55, angry ? '#B91C1C' : '#991B1B'); sh.addColorStop(1, '#450A0A');
  c.fillStyle = sh; c.strokeStyle = '#1C1917'; c.lineWidth = 3;
  c.beginPath(); c.ellipse(-8, 0, 46, 32, 0, 0, Math.PI * 2); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(-10, -31); c.quadraticCurveTo(-2, 0, -10, 31); c.stroke();
  [[-26, -10], [-28, 12], [6, 14]].forEach(([x, y]) => dot(c, x, y, 5.5, '#FB923C'));
  // cabeça
  c.fillStyle = '#292524'; c.beginPath(); c.ellipse(36, -2, 24, 22, 0, 0, Math.PI * 2); c.fill(); c.stroke();
  // chifres
  c.strokeStyle = '#1C1917'; c.lineWidth = 7;
  c.beginPath(); c.moveTo(36, -20); c.quadraticCurveTo(36, -46, 54, -48); c.stroke();
  c.beginPath(); c.moveTo(48, -16); c.quadraticCurveTo(62, -30, 74, -24); c.stroke();
  // olhos bravos (ou tontinhos)
  [[34, -6], [50, -6]].forEach(([x, y])=>{
    dot(c, x, y, 7, '#FEF9C3');
    if(b.dead){ c.strokeStyle = '#111'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 3, y - 3); c.lineTo(x + 3, y + 3); c.moveTo(x + 3, y - 3); c.lineTo(x - 3, y + 3); c.stroke(); }
    else dot(c, x + 2, y + 1, 3.2, '#111');
  });
  c.strokeStyle = '#FB923C'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(26, -17); c.lineTo(40, -11); c.moveTo(58, -17); c.lineTo(46, -11); c.stroke();
  // boca
  c.fillStyle = '#7F1D1D'; c.beginPath();
  if(b.taunt > 0) c.arc(43, 9, 9, 0, Math.PI); else c.arc(43, 13, 7, Math.PI, 0);
  c.fill();
  if(b.hit > 0){ c.globalCompositeOperation = 'source-atop'; c.globalCompositeOperation = 'lighter'; c.globalAlpha = b.hit * 1.6; c.fillStyle = '#fff'; c.beginPath(); c.ellipse(0, 0, 55, 36, 0, 0, Math.PI * 2); c.fill(); }
  c.restore();
}
function drawBossIce(c, b){
  // gelo em volta
  if(b.frozen > 0){
    c.save(); c.globalAlpha = .55 + (b.frozen < 1 ? Math.sin(b.t * 30) * .2 : 0);
    c.fillStyle = '#BAE6FD'; c.strokeStyle = '#fff'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(b.x - 62, b.y + 34); c.lineTo(b.x - 54, b.y - 30); c.lineTo(b.x - 10, b.y - 52); c.lineTo(b.x + 46, b.y - 36); c.lineTo(b.x + 70, b.y + 4); c.lineTo(b.x + 58, b.y + 34); c.closePath(); c.fill(); c.stroke();
    c.restore();
    c.fillStyle = '#fff'; c.font = '900 16px Nunito, sans-serif'; c.textAlign = 'center'; c.fillText('PULE! ⬇', b.x, b.y - 62);
  }
}

// barra de vida do chefe e a conta no alto
function drawBossHud(c){
  const r = run, b = r.boss;
  if(!b) return;
  const w = 260, x = W / 2 - w / 2, y = 56;
  c.save();
  c.fillStyle = 'rgba(28,25,23,.75)'; rr(c, x - 44, y - 6, w + 56, 30, 15); c.fill();
  c.font = '20px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  const face = BOSS_ART.ri;
  if(face.complete && face.naturalWidth) c.drawImage(face, x - 44, y - 8, 36, 36 * face.naturalHeight / face.naturalWidth);
  else c.fillText('🐞', x - 26, y + 10);
  c.fillStyle = '#44403C'; rr(c, x, y + 3, w, 12, 6); c.fill();
  const f = b.hp / BOSS_HP;
  c.fillStyle = f > .5 ? '#22C55E' : f > .25 ? '#F59E0B' : '#EF4444';
  if(f > 0){ rr(c, x, y + 3, w * f, 12, 6); c.fill(); }
  // o poder carregando enquanto a criança desvia
  if(b.wave && !b.dead && b.intro <= 0){
    const k = Math.min(1, b.wave.t / WAVE_SECS);
    c.fillStyle = 'rgba(28,25,23,.75)'; rr(c, W / 2 - 92, y + 30, 184, 22, 11); c.fill();
    c.fillStyle = '#FACC15'; if(k > .05){ rr(c, W / 2 - 89, y + 33, 178 * k, 16, 8); c.fill(); }
    c.font = '800 12px Nunito, sans-serif'; c.lineWidth = 3; c.strokeStyle = 'rgba(28,25,23,.9)'; c.strokeText('⚡ carregando poder', W / 2, y + 42); c.fillStyle = '#fff'; c.fillText('⚡ carregando poder', W / 2, y + 42);
  }
  if(b.orbs && !b.dead){
    c.fillStyle = '#fff'; c.strokeStyle = BOSS_POWERS[b.orbs.kind].color; c.lineWidth = 4;
    rr(c, W / 2 - 115, y + 32, 230, 52, 26); c.fill(); c.stroke();
    c.fillStyle = '#1E1B4B'; c.font = '900 32px Nunito, sans-serif'; c.fillText(`${b.orbs.q.text} = ?`, W / 2, y + 59);
  }
  c.restore();
  drawBossIntro(c);
}
// a entrada do chefe: o nome dele aparece grande
function drawBossIntro(c){
  const b = run.boss;
  if(!b || b.intro <= 0 || run.state !== 'run') return;
  c.save(); c.globalAlpha = Math.max(0, Math.min(1, b.intro * 2, (2.4 - b.intro) * 4));
  c.fillStyle = 'rgba(127,29,29,.88)'; c.fillRect(0, 196, W, 72);
  c.fillStyle = '#FDE047'; c.fillRect(0, 196, W, 4); c.fillRect(0, 264, W, 4);
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.font = '700 34px Fredoka, Nunito, sans-serif'; c.fillStyle = '#fff'; c.fillText('👑 O BESOURO DE FOGO 👑', W / 2, 223);
  c.font = '800 17px Nunito, sans-serif'; c.fillStyle = '#FDE68A'; c.fillText('Use a tabuada para ganhar poderes!', W / 2, 251);
  c.restore();
}
