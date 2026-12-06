// ============================================================
// Mercadinho do Macaco — o mercado do macaquinho Chico
// Colher → levar → abastecer → os clientes compram → cobrar no caixa → pegar o dinheiro
// → comprar placas (prateleiras, plantações, máquinas, corredores) → contratar a equipe.
// As palavras (Alfabeto do Mercado, mm-palavras.js) dão gemas 💎, que abrem as partes grandes.
// (dados: mm-dados.js · desenhos: mm-arte.js)
// ============================================================
(function(){
const $ = id => document.getElementById(id);
const gw = $('gameWindow'), stage = $('mmStage'), cv = $('mmCanvas'), ctx = cv.getContext('2d');
const {P} = ART;
const SAVE_KEY = 'mm-save-v1';
const TOUCH = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];

// ============================================================
// salvar (localStorage hoje; a mesma interface serve para salvar na nuvem depois)
// ============================================================
const Store = {
  load(){ try{ return JSON.parse(localStorage.getItem(SAVE_KEY)); }catch(e){ return null; } },
  save(d){ try{ localStorage.setItem(SAVE_KEY, JSON.stringify(d)); }catch(e){} },
  clear(){ try{ localStorage.removeItem(SAVE_KEY); }catch(e){} },
};
function freshGame(){
  return {v:SAVE_V, money:20, gems:0, owned:MM.PLACES.filter(p => p.start).map(p => p.id), upg:{}, workers:[], st:{}, depot:{}, cash:{},
    letters:{}, stats:{sold:0, earned:0, soldBy:{}, harvested:0, letters:0}, mis:{i:0, c:0}, hat:'bone', hats:['bone'], edu:{}, bonusT:0, playT:0, intro:false};
}
// versão do esquema do salvamento: v1 (Mercadinho do Macaco) → v2 (Mercadinho do Macaco)
const SAVE_V = 2;
function migrate(d){
  if(!d || typeof d !== 'object' || Array.isArray(d)) return null;          // dado estragado: começa de novo
  const num = (v, def) => (typeof v === 'number' && isFinite(v) && v >= 0) ? v : def;
  d.money = num(d.money, 20); d.gems = num(d.gems, 0); d.playT = num(d.playT, 0);
  if(!Array.isArray(d.owned)) d.owned = [];
  d.owned = d.owned.filter(id => MM.PLACES.some(p => p.id === id));
  MM.PLACES.forEach(p => { if(p.start && !d.owned.includes(p.id)) d.owned.push(p.id); }); // v2: o milho já vem pronto
  if(!Array.isArray(d.workers)) d.workers = [];
  d.workers = d.workers.filter(w => w && MM.ROLES[w.role]);
  if(!Array.isArray(d.hats)) d.hats = ['bone'];
  const OLD = {palha:'oculos', chef:'gravata', cartola:'estrela', capacete:'capa'};   // v2: chapéus viraram acessórios
  d.hats = [...new Set(d.hats.map(h => OLD[h] || h))].filter(h => MM.HATS.some(x => x.id === h));
  if(OLD[d.hat]) d.hat = OLD[d.hat];
  if(!d.hats.includes('bone')) d.hats.unshift('bone');
  if(!d.hats.includes(d.hat)) d.hat = 'bone';
  if(!d.mis || typeof d.mis.i !== 'number') d.mis = {i:0, c:0};
  d.v = SAVE_V;
  return d;
}
let G = Object.assign(freshGame(), migrate(Store.load()) || {});
['upg', 'st', 'depot', 'cash', 'letters', 'stats', 'mis', 'edu'].forEach(k => { G[k] = Object.assign(freshGame()[k], G[k] || {}); });
G.stats.soldBy = G.stats.soldBy || {};
let dirty = false, resetting = false;
function save(){
  if(resetting) return;
  G.playT = Math.round(G.playT);
  // estoque das prateleiras, plantações e máquinas
  places.forEach(p => {
    if(!p.owned) return;
    if(p.kind === 'field' || p.kind === 'shelf') G.st[p.id] = p.stock;
    else if(p.kind === 'machine') G.st[p.id] = {in:p.in, out:p.out};
  });
  // o que estava na mão do Chico e da equipe volta para o depósito ou prateleira (para não sumir)
  Store.save(Object.assign({}, G, {carry:player.carry}));
  dirty = false;
}

// ============================================================
// mapa
// ============================================================
const places = MM.PLACES.map(p => Object.assign({}, p));
const byId = {}; places.forEach(p => byId[p.id] = p);
const owned = id => G.owned.includes(id);
// altura do personagem na tela (proporção igual à do desenho do elenco)
const sprH = (id, k) => (MM.SPRITES[id] ? MM.SPRITES[id][3] : 150) * k;
// quem é o funcionário: o 1º caixa é o Cachorro, os outros a Coelha; Macaca colhe, Gato repõe, Capivara ajuda
function workerWho(w){
  const R2 = MM.ROLES[w.role], i = workers.filter(x => x.role === w.role).indexOf(w);
  return R2.who[Math.min(Math.max(i, 0), R2.who.length - 1)];
}
ART.loadSprites(MM.SPRITE_SRC);
const built = k => places.filter(p => p.owned && p.kind === k);
let blocked = [], floor = [], fenceSet = new Set(), fences = [], decos = [];
const inMap = (x, y) => x >= 0 && y >= 0 && x < MM.GW && y < MM.GH;
const isBlocked = (x, y) => !inMap(x, y) || blocked[y][x];

function syncPlaces(){
  places.forEach(p => {
    p.owned = owned(p.id);
    if(p.kind === 'field'){ if(p.stock === undefined) p.stock = G.st[p.id] ?? (p.start ? 2 : p.max); p.gt = p.gt || 0; }
    if(p.kind === 'shelf' && p.stock === undefined) p.stock = G.st[p.id] ?? (p.start ? 3 : 0);
    if(p.kind === 'machine' && p.in === undefined){ const s = G.st[p.id] || {}; p.in = s.in || 0; p.out = s.out || 0; p.prog = 0; }
    if(p.kind === 'register'){ p.queue = p.queue || []; p.cash = G.cash[p.id] || 0; p.prog = p.prog || 0; }
  });
  buildMap();
}
function buildMap(){
  blocked = []; floor = [];
  for(let y = 0; y < MM.GH; y++){ blocked.push(new Array(MM.GW).fill(false)); floor.push(new Array(MM.GW).fill(false)); }
  places.filter(p => p.owned && p.kind === 'zone').forEach(z => { for(let y = z.y; y < z.y + z.h; y++) for(let x = z.x; x < z.x + z.w; x++) floor[y][x] = true; });
  // cerca em volta do chão da loja (menos nas portas)
  fenceSet = new Set(); fences = [];
  const door = new Set(MM.DOORS.map(d => d[0] + ',' + d[1]));
  for(let y = 0; y < MM.GH; y++) for(let x = 0; x < MM.GW; x++){
    if(floor[y][x]) continue;
    let near = false;
    for(let dy = -1; dy <= 1; dy++) for(let dx = -1; dx <= 1; dx++) if(inMap(x + dx, y + dy) && floor[y + dy][x + dx]) near = true;
    if(near && !door.has(x + ',' + y)){ fenceSet.add(x + ',' + y); blocked[y][x] = true; }
  }
  fenceSet.forEach(k => {
    const [x, y] = k.split(',').map(Number), sides = [];
    for(const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if(fenceSet.has((x + dx) + ',' + (y + dy))) sides.push([dx, dy]);
    fences.push({x, y, sides});
  });
  places.filter(p => p.owned && p.kind !== 'zone').forEach(p => { for(let y = p.y; y < p.y + p.h; y++) for(let x = p.x; x < p.x + p.w; x++) if(inMap(x, y)) blocked[y][x] = true; });
  decos.forEach(d => { if(d.solid) blocked[d.ty][d.tx] = true; });
  if(typeof mapVer !== 'undefined') mapVer++;
}
// enfeites (árvores, flores, pedras): sorteados uma vez, longe de tudo que pode ser construído
function makeDecor(){
  let seed = 7; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const busy = (x, y, m) => places.some(p => x > p.x - 1 - m && x < p.x + p.w + m && y > p.y - 1 - m && y < p.y + p.h + m) || (y >= 19 && y <= 26) || (x >= 8 && x <= 25 && y >= 3);
  const out = [];
  for(let i = 0; i < 400 && out.length < 70; i++){
    const x = Math.floor(r() * MM.GW), y = Math.floor(r() * MM.GH);
    const k = r() < .3 ? 'tree' : r() < .5 ? 'bush' : r() < .8 ? 'flower' : 'rock';
    if(busy(x, y, k === 'tree' ? 1 : 0) || x === 8 || x === 25 || x === 4 || x === 1 && k === 'tree') continue;
    if(out.some(d => Math.abs(d.tx - x) + Math.abs(d.ty - y) < (k === 'tree' ? 3 : 1))) continue;
    out.push({k, tx:x, ty:y, x:x + .5, y:y + .5, v:Math.floor(r() * 8), solid:k === 'tree' || k === 'rock'});
  }
  for(let x = 1; x < MM.GW; x += 5) out.push({k:'lamp', tx:x, ty:22, x:x + .5, y:22.15, v:0, solid:false});
  decos = out;
}

// ---------- caminhos (busca em largura, 8 direções sem cortar quina) ----------
function findPath(sx, sy, tx, ty){
  sx = clamp(Math.floor(sx), 0, MM.GW - 1); sy = clamp(Math.floor(sy), 0, MM.GH - 1);
  tx = clamp(Math.floor(tx), 0, MM.GW - 1); ty = clamp(Math.floor(ty), 0, MM.GH - 1);
  if(sx === tx && sy === ty) return [];
  const N = MM.GW * MM.GH, prev = new Int32Array(N).fill(-1), q = [sy * MM.GW + sx];
  prev[q[0]] = q[0];
  const goal = ty * MM.GW + tx;
  for(let h = 0; h < q.length; h++){
    const cur = q[h]; if(cur === goal) break;
    const cx = cur % MM.GW, cy = (cur / MM.GW) | 0;
    for(const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]){
      const nx = cx + dx, ny = cy + dy;
      if(!inMap(nx, ny)) continue;
      const ni = ny * MM.GW + nx;
      if(prev[ni] !== -1) continue;
      if(blocked[ny][nx] && ni !== goal) continue;
      if(dx && dy && (blocked[cy][nx] || blocked[ny][cx])) continue;
      prev[ni] = cur; q.push(ni);
    }
  }
  if(prev[goal] === -1) return null;
  const path = []; let c = goal;
  while(c !== prev[c]){ path.push([c % MM.GW + .5, ((c / MM.GW) | 0) + .5]); c = prev[c]; }
  return path.reverse();
}
// casa livre mais perto de um lugar (para ficar ao lado dele)
function besideTiles(p){
  const out = [];
  for(let y = p.y - 1; y <= p.y + p.h; y++) for(let x = p.x - 1; x <= p.x + p.w; x++){
    if(x >= p.x && x < p.x + p.w && y >= p.y && y < p.y + p.h) continue;
    const diag = (x < p.x || x >= p.x + p.w) && (y < p.y || y >= p.y + p.h);
    if(!diag && !isBlocked(x, y)) out.push([x + .5, y + .5]);
  }
  return out;
}
function nearestBeside(p, fx, fy){
  if(p.kind === 'register') return [p.cashier[0] + .5, p.cashier[1] + .5];
  if(p.kind === 'shelf'){ const f = [[p.x + .5, p.y + 1.5], [p.x + 1.5, p.y + 1.5]].filter(([x, y]) => !isBlocked(x | 0, y | 0)); if(f.length) return f.sort((a, b) => dist2(a, fx, fy) - dist2(b, fx, fy))[0]; }
  const t = besideTiles(p);
  if(!t.length) return [p.x + p.w / 2, p.y + p.h + .5];
  return t.sort((a, b) => dist2(a, fx, fy) - dist2(b, fx, fy))[0];
}
const dist2 = (a, x, y) => (a[0] - x) ** 2 + (a[1] - y) ** 2;
// distância de um ponto até o retângulo de um lugar
function rectDist(p, x, y){
  const dx = Math.max(p.x - x, 0, x - (p.x + p.w)), dy = Math.max(p.y - y, 0, y - (p.y + p.h));
  return Math.hypot(dx, dy);
}

// ============================================================
// personagens
// ============================================================
const player = {x:13.5, y:16.5, vx:0, vy:0, dir:1, back:false, carry:[], cd:0, act:null, actT:0, t:0};
let customers = [], workers = [], wletters = [], floats = [], parts = [], flyers = [];
let time = 0, spawnT = 3, letterT = 5, rainT = 200, saveT = 0, boothLatch = false, boothStill = 0, banner = null;
const mm = {
  speed: () => MM.upg.speed(G.upg.speed || 0),
  cap: () => MM.upg.cap(G.upg.cap || 0),
  prod: () => MM.upg.prod(G.upg.prod || 0) * (G.bonusT > 0 ? 2 : 1),
  mcap: () => MM.upg.mcap(G.upg.mcap || 0),
  mtime: () => MM.upg.mtime(G.upg.mcap || 0) / (G.bonusT > 0 ? 2 : 1),
};

// ---------- som (pequenos sons feitos na hora) ----------
let actx = null;
function sfx(kind){
  if(typeof audioEnabled !== 'undefined' && !audioEnabled) return;
  try{
    actx = actx || (typeof audioCtx !== 'undefined' && audioCtx) || new (window.AudioContext || window.webkitAudioContext)();
    if(actx.state !== 'running') actx.resume();
    const now = actx.currentTime;
    const tone = (f, t0, d, type = 'sine', v = .12, f2) => {
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = type; o.frequency.setValueAtTime(f, now + t0); if(f2) o.frequency.exponentialRampToValueAtTime(f2, now + t0 + d);
      g.gain.setValueAtTime(0, now + t0); g.gain.linearRampToValueAtTime(v, now + t0 + .01); g.gain.exponentialRampToValueAtTime(.001, now + t0 + d);
      o.connect(g); g.connect(actx.destination); o.start(now + t0); o.stop(now + t0 + d + .02);
    };
    if(kind === 'pick') tone(620 + Math.random() * 120, 0, .08, 'triangle', .08, 900);
    else if(kind === 'put') tone(500, 0, .08, 'triangle', .07, 380);
    else if(kind === 'cash'){ tone(1320, 0, .09, 'square', .05); tone(1760, .07, .14, 'square', .05); }
    else if(kind === 'coin') tone(1500 + Math.random() * 300, 0, .06, 'square', .03);
    else if(kind === 'buy'){ [523, 659, 784, 1046].forEach((f, i) => tone(f, i * .07, .18, 'triangle', .09)); }
    else if(kind === 'letter'){ tone(880, 0, .1, 'sine', .1, 1320); tone(1320, .08, .15, 'sine', .08); }
    else if(kind === 'win'){ [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, i * .09, .25, 'triangle', .1)); }
    else if(kind === 'bad') tone(220, 0, .18, 'sawtooth', .05, 160);
    else if(kind === 'wake') tone(700, 0, .12, 'sine', .08, 1200);
  }catch(e){}
}

// ---------- efeitos ----------
function floatText(x, y, text, col = '#15803D', z = 60){ floats.push({x, y, z, text, col, t:0}); }
function puff(x, y, n = 10, col = '#fff'){ for(let i = 0; i < n; i++) parts.push({x, y, z:rnd(0, 20), vx:rnd(-1.2, 1.2), vy:rnd(-1.2, 1.2), vz:rnd(40, 120), t:0, life:rnd(.5, .9), col, r:rnd(3, 7), kind:'puff'}); }
function confettiAt(x, y, n = 30){ const cols = ['#FFD23F', '#E8343F', '#2F7DE1', '#22A447', '#F472B6', '#9225B8']; for(let i = 0; i < n; i++) parts.push({x, y, z:rnd(20, 60), vx:rnd(-2.5, 2.5), vy:rnd(-2.5, 2.5), vz:rnd(150, 320), t:0, life:rnd(1, 1.6), col:pick(cols), r:rnd(3, 5), kind:'conf', rot:rnd(0, 6)}); }
// dinheiro / letra voando até a barra de cima
function flyTo(wx, wy, target, kind, n = 1){
  for(let i = 0; i < n; i++) flyers.push({wx, wy, target, kind, t:-i * .05, d:rnd(.45, .65)});
}
function say2(text){ if(typeof say === 'function') say(text); }
function showBanner(text, t = 2.4, kind){ banner = {text, t, kind}; }

// ============================================================
// placas de compra
// ============================================================
function padRect(p){ return p.pad ? {x:p.pad[0], y:p.pad[1], w:1, h:1} : {x:p.x, y:p.y, w:p.w, h:p.h}; }
function padVisible(p){ return !p.owned && p.cost !== undefined && (p.req || []).every(owned); }
function buildPlace(p){
  if(!G.owned.includes(p.id)) G.owned.push(p.id);
  p.owned = true; p.paid = 0; p.bornT = time;
  if(p.kind === 'field') p.stock = Math.ceil(p.max / 2);
  if(p.kind === 'shelf') p.stock = 0;
  buildMap();
  // quem estava em cima da placa sai do caminho
  [player, ...workers, ...customers].forEach(a => { if(isBlocked(a.x | 0, a.y | 0)){ const b = nearestBeside(p, a.x, a.y); a.x = b[0]; a.y = b[1]; a.path = null; } });
  const c = {x:p.x + p.w / 2, y:p.y + p.h / 2};
  confettiAt(c.x, c.y, 40); puff(c.x, c.y, 16);
  sfx('buy'); player.act = 'cheer'; player.actT = .9;
  showBanner(p.kind === 'zone' ? `🎉 ${p.name}! O mercado cresceu` : `🎉 Novo: ${p.name}!`, 2.6, 'good');
  // área nova ganha letras para pegar
  if(p.kind === 'zone' || p.kind === 'field') for(let i = 0; i < 2; i++) spawnLetter(null, p);
  emit('unlock:' + p.id); emit('unlock');
  paintHud(); dirty = true;
}
function updatePads(dt){
  let on = null;
  places.forEach(p => {
    if(!padVisible(p)) return;
    const r = padRect(p);
    const inside = player.x > r.x && player.x < r.x + r.w && player.y > r.y && player.y < r.y + r.h;
    p.paid = p.paid || 0;
    if(!inside){ p.padIn = false; return; }
    on = p;
    if(!p.padIn){ p.padIn = true; if((p.gems || 0) > G.gems) showBanner(`Precisa de 💎 ${p.gems}: forme palavras no Desafio das Palavras (barraca ABC)!`, 3); }
    if((p.gems || 0) > G.gems) return;
    const left = p.cost - p.paid;
    if(left <= 0 || G.money <= 0) return;
    const rate = Math.max(30, p.cost * 1.1);
    const take = Math.min(left, G.money, Math.max(1, Math.round(rate * dt)));
    G.money -= take; p.paid += take;
    if(Math.random() < .5) sfx('coin');
    if(Math.random() < .35) flyers.push({wx:player.x, wy:player.y, target:'pad', px:r.x + r.w / 2, py:r.y + r.h / 2, kind:'money', t:0, d:.35, rev:true});
    if(p.paid >= p.cost){ G.gems -= (p.gems || 0); buildPlace(p); }
    paintMoney();
  });
  return on;
}

// ============================================================
// missões
// ============================================================
function emit(ev, n = 1){
  const m = MM.MISSIONS[G.mis.i];
  if(window.MMEdu && MMEdu.onEvent) MMEdu.onEvent(ev, n);
  if(!m || m.abs) return;
  if(m.ev === ev){ G.mis.c += n; checkMission(); }
}
function checkMission(){
  const m = MM.MISSIONS[G.mis.i];
  if(!m) return;
  if(m.abs && m.ev === 'staff') G.mis.c = workers.length;
  if(m.ev.startsWith('unlock:') && owned(m.ev.slice(7))) G.mis.c = m.n;
  if(G.mis.c >= m.n){
    G.money += m.r.m || 0; G.gems += m.r.g || 0;
    sfx('win'); confettiAt(player.x, player.y, 30); player.act = 'cheer'; player.actT = 1;
    showBanner(`✅ Missão cumprida! +💰${m.r.m || 0}${m.r.g ? ' +💎' + m.r.g : ''}`, 2.8, 'good');
    G.mis.i++; G.mis.c = 0; dirty = true;
    paintHud();
    checkMission();
  }
  paintMission();
}

// ============================================================
// letras pelo mercado
// ============================================================
function letterWeights(){
  const need = window.MMEdu ? MMEdu.neededLetters() : '';
  return need;
}
function freeTileNear(cx, cy, r0, r1){
  for(let i = 0; i < 40; i++){
    const a = Math.random() * Math.PI * 2, r = rnd(r0, r1);
    const x = Math.floor(cx + Math.cos(a) * r), y = Math.floor(cy + Math.sin(a) * r);
    if(!inMap(x, y) || isBlocked(x, y) || y >= MM.ROAD_Y - 1) continue;
    if(places.some(p => padVisible(p) && rectDist(padRect(p), x + .5, y + .5) < .2)) continue;
    if(wletters.some(L => Math.hypot(L.x - x - .5, L.y - y - .5) < 1.2)) continue;
    return [x + .5, y + .5];
  }
  return null;
}
function spawnLetter(ch, near){
  if(wletters.length >= 8) return;
  const need = letterWeights();
  if(!ch){
    if(need && Math.random() < .75) ch = pick(need.split(''));
    else ch = Math.random() < .45 ? pick('AEIOU'.split('')) : pick('BCDFGLMNPRSTVZ'.split(''));
  }
  let spot = null;
  if(near) spot = freeTileNear(near.x + near.w / 2, near.y + near.h / 2, 1.2, 3);
  if(!spot && Math.random() < .6){ const fs = built('field'); if(fs.length){ const f = pick(fs); spot = freeTileNear(f.x + f.w / 2, f.y + f.h / 2, 1.2, 2.6); } }
  if(!spot) spot = freeTileNear(player.x, player.y, 2.5, 7);
  if(!spot) return;
  wletters.push({ch, x:spot[0], y:spot[1], ph:Math.random() * 6, pop:0, t:0});
}
function updateLetters(dt){
  const need = letterWeights();
  wletters.forEach(L => { L.t += dt; L.pop = Math.min(1, L.pop + dt * 3); L.need = need.includes(L.ch); });
  letterT -= dt;
  const want = need ? 5 : 3;
  if(letterT <= 0){ letterT = need ? rnd(5, 8) : rnd(10, 16); if(wletters.length < want) spawnLetter(); }
  // chuva de letras de vez em quando
  rainT -= dt;
  if(rainT <= 0){ rainT = rnd(220, 300); showBanner('🌟 Chuva de letras! Pegue todas!', 2.6, 'good'); for(let i = 0; i < 5; i++) spawnLetter(); }
  for(let i = wletters.length - 1; i >= 0; i--){
    const L = wletters[i];
    if(Math.hypot(L.x - player.x, L.y - player.y) < .75){
      wletters.splice(i, 1);
      G.letters[L.ch] = (G.letters[L.ch] || 0) + 1;
      G.stats.letters++;
      if(window.MMEdu) MMEdu.onLetter(L.ch);
      sfx('letter'); puff(L.x, L.y, 8, '#FFD23F');
      floatText(L.x, L.y, L.ch + '!', '#9225B8', 70);
      flyTo(L.x, L.y, 'letters', 'letter:' + L.ch);
      say2(L.ch.toLowerCase());
      emit('letter'); dirty = true;
      paintHud();
    }
  }
}

// ============================================================
// jogador
// ============================================================
const keys = {};
const joy = {on:false, id:null, ox:0, oy:0, x:0, y:0};
function inputVec(){
  let sx = 0, sy = 0;
  if(keys.ArrowLeft || keys.KeyA) sx -= 1;
  if(keys.ArrowRight || keys.KeyD) sx += 1;
  if(keys.ArrowUp || keys.KeyW) sy -= 1;
  if(keys.ArrowDown || keys.KeyS) sy += 1;
  if(joy.on){
    const dx = joy.x - joy.ox, dy = joy.y - joy.oy, d = Math.hypot(dx, dy);
    if(d > 6){ const k = Math.min(1, d / 50); sx = dx / d * k; sy = dy / d * k; }
  }
  const m = Math.hypot(sx, sy);
  if(m > 1){ sx /= m; sy /= m; }
  return [sx, sy];
}
// direção da tela → direção no mapa isométrico
function screenToWorldDir(sx, sy){
  const u = sx / ART.HW, v = sy / ART.HH * .5; // a tela "achata" o y pela metade
  const wx = (u + v * 2) / 2, wy = (v * 2 - u) / 2;
  const m = Math.hypot(wx, wy);
  return m ? [wx / m * Math.hypot(sx, sy), wy / m * Math.hypot(sx, sy)] : [0, 0];
}
const R = .28;
function free(x, y){
  for(const [dx, dy] of [[-R, -R], [R, -R], [R, R], [-R, R]]) if(isBlocked(Math.floor(x + dx), Math.floor(y + dy))) return false;
  return true;
}
function movePlayer(dt){
  const [sx, sy] = panelOpen() ? [0, 0] : inputVec();
  const [wx, wy] = screenToWorldDir(sx, sy);
  const sp = mm.speed();
  player.vx = wx * sp; player.vy = wy * sp;
  const nx = player.x + player.vx * dt, ny = player.y + player.vy * dt;
  if(free(nx, player.y)) player.x = nx;
  if(free(player.x, ny)) player.y = ny;
  player.x = clamp(player.x, .3, MM.GW - .3); player.y = clamp(player.y, .3, MM.ROAD_Y - .3);
  if(Math.abs(sx) > .1) player.dir = sx > 0 ? 1 : -1;
  if(Math.hypot(sx, sy) > .1) player.back = sy < -.35;
  player.moving = Math.hypot(sx, sy) > .1;
}
function act(kind, t = .25){ player.act = kind; player.actT = Math.max(player.actT, t); }
function shelfNeeds(type, carried){
  return places.some(s => s.owned && s.kind === 'shelf' && s.item === type && s.stock + carried < MM.SHELF_MAX)
    || places.some(m => m.owned && m.kind === 'machine' && MM.PRODUCTS[m.item].from === type && m.in + carried < mm.mcap());
}
function playerInteract(dt){
  player.cd -= dt;
  const cap = mm.cap();
  const near = places.filter(p => p.owned && p.kind !== 'zone' && rectDist(p, player.x, player.y) < .75);
  // Alfabeto do Mercado: abre o painel ao chegar
  // (só abre quando o Chico para na barraquinha: passar perto não atrapalha)
  const atBooth = near.some(p => p.kind === 'booth');
  boothStill = atBooth && !player.moving ? boothStill + dt : 0;
  if(boothStill > .35 && !boothLatch && !panelOpen()){ boothLatch = true; openPanel('edu'); }
  if(!atBooth && rectDist(byId.booth, player.x, player.y) > 1.3) boothLatch = false;
  // caixa: pegar o dinheiro e cobrar
  places.filter(p => p.owned && p.kind === 'register').forEach(r => {
    if(r.cash > 0 && rectDist(r, player.x, player.y) < 1.5){
      const v = r.cash; r.cash = 0; G.cash[r.id] = 0;
      G.money += v; G.stats.earned += v; emit('earn', v);
      flyTo(r.x + .5, r.y + .5, 'money', 'money', Math.min(8, 2 + Math.floor(v / 15)));
      floatText(r.x + .5, r.y + .5, '+💰' + v, '#15803D', 70);
      sfx('cash'); act('cash', .6); dirty = true;
      setTimeout(paintMoney, 450);
    }
    r.playerCashier = Math.hypot(player.x - r.cashier[0] - .5, player.y - r.cashier[1] - .5) < .8;
  });
  if(player.cd > 0) return;
  for(const p of near){
    if(p.kind === 'field' && p.stock > 0 && player.carry.length < cap){
      p.stock--; player.carry.push(p.item); player.cd = .14; act('harvest', .3);
      sfx('pick'); G.stats.harvested++; emit('harvest:' + p.item); dirty = true; return;
    }
    if(p.kind === 'shelf'){
      const i = player.carry.lastIndexOf(p.item);
      if(i >= 0 && p.stock < MM.SHELF_MAX){ player.carry.splice(i, 1); p.stock++; player.cd = .12; act('stock', .3); sfx('put'); emit('stock:' + p.item); dirty = true; return; }
    }
    if(p.kind === 'machine'){
      const ing = MM.PRODUCTS[p.item].from, i = player.carry.lastIndexOf(ing);
      if(i >= 0 && p.in < mm.mcap()){ player.carry.splice(i, 1); p.in++; player.cd = .12; act('stock', .3); sfx('put'); dirty = true; return; }
      if(p.out > 0 && player.carry.length < cap){ p.out--; player.carry.push(p.item); player.cd = .14; act('harvest', .3); sfx('pick'); dirty = true; return; }
    }
    if(p.kind === 'depot' && player.carry.length < cap){
      const types = Object.keys(G.depot).filter(k => G.depot[k] > 0 && shelfNeeds(k, player.carry.filter(c => c === k).length));
      if(types.length){ const k = types[0]; G.depot[k]--; player.carry.push(k); player.cd = .14; act('harvest', .3); sfx('pick'); dirty = true; return; }
    }
    if(p.kind === 'trash' && player.carry.length){
      player.carry.pop(); player.cd = .1; puff(p.x + .5, p.y + .5, 3, '#ddd'); sfx('put'); return;
    }
  }
}

// ============================================================
// plantações e máquinas
// ============================================================
function updateProduction(dt){
  places.forEach(p => {
    if(!p.owned) return;
    if(p.kind === 'field' && p.stock < p.max){
      p.gt += dt * mm.prod();
      if(p.gt >= p.grow){ p.gt = 0; p.stock++; }
    }
    if(p.kind === 'machine'){
      if(p.in > 0 && p.out < mm.mcap()){
        p.prog += dt / mm.mtime();
        if(p.prog >= 1){ p.prog = 0; p.in--; p.out++; puff(p.x + 1.2, p.y + 1.9, 4); }
      }else p.prog = 0;
    }
  });
}

// ============================================================
// clientes
// ============================================================
function shelvesOwned(){ return places.filter(p => p.owned && p.kind === 'shelf'); }
function spawnCustomer(){
  const sh = shelvesOwned(); if(!sh.length) return;
  const list = [], k = Math.random() < .55 ? 1 : 2;
  const pool = sh.slice();
  for(let i = 0; i < k && pool.length; i++){
    const s = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
    list.push({shelf:s, item:s.item, n:Math.random() < .5 ? 1 : Math.random() < .7 ? 2 : 3, got:0});
  }
  const fromRight = Math.random() < .5;
  const c = {x:fromRight ? MM.GW - .3 : .3, y:MM.ROAD_Y + .5 + Math.random() * .8, look:pick(MM.CUSTOMER_LOOKS), shirt:Math.floor(Math.random() * 8),
    list, li:0, state:'shop', path:null, wait:0, basket:[], t:Math.random() * 5, dir:1, sp:rnd(1.9, 2.4), mood:null, moodT:0, paid:0};
  customers.push(c);
  goShelf(c);
}
function goTo(a, x, y){
  const path = findPath(a.x, a.y, x, y);
  a.path = path ? path : [[x, y]];
  if(a.path.length) a.path[a.path.length - 1] = [x, y];
  else a.path = [[x, y]];
}
function goShelf(c){
  const it = c.list[c.li];
  if(!it){ goQueue(c); return; }
  const s = it.shelf, opts = [[s.x + .5, s.y + 1.5], [s.x + 1.5, s.y + 1.5]].filter(([x, y]) => !isBlocked(x | 0, y | 0));
  const [tx, ty] = opts.length ? pick(opts) : [s.x + 1, s.y + 1.4];
  goTo(c, tx + rnd(-.15, .15), ty + rnd(-.1, .15));
  c.state = 'toShelf'; c.wait = 0;
}
function goQueue(c){
  if(!c.basket.length){ leave(c, 'sad'); return; }
  const regs = places.filter(p => p.owned && p.kind === 'register');
  const r = regs.sort((a, b) => a.queue.length - b.queue.length)[0];
  r.queue.push(c); c.reg = r; c.state = 'queue'; c.qi = -1;
}
function queueSpot(r, i){ return [r.pay[0] + .5 + r.q[0] * i * .85, r.pay[1] + .5 + r.q[1] * i * .85 + (i ? (i % 2 ? .12 : -.12) : 0)]; }
function leave(c, mood){
  c.state = 'leave'; if(mood){ c.mood = mood; c.moodT = 2.2; }
  const ex = Math.random() < .5 ? [.4, MM.ROAD_Y + .8] : [MM.GW - .4, MM.ROAD_Y + .8];
  goTo(c, ex[0], ex[1]);
}
function stepAgent(a, dt, sp){
  if(!a.path || !a.path.length) return true;
  const [tx, ty] = a.path[0], dx = tx - a.x, dy = ty - a.y, d = Math.hypot(dx, dy);
  const step = sp * dt;
  if(d <= step){ a.x = tx; a.y = ty; a.path.shift(); }
  else { a.x += dx / d * step; a.y += dy / d * step; }
  const [sxv, syv] = [(dx - dy), (dx + dy)];
  if(Math.abs(sxv) > .01) a.dir = sxv > 0 ? 1 : -1;
  a.back = syv < -.2;
  a.walk = true;
  return !a.path.length;
}
function updateCustomers(dt){
  const sh = shelvesOwned().length;
  const maxC = Math.min(22, 3 + sh * 2);
  spawnT -= dt;
  if(spawnT <= 0){ spawnT = Math.max(1.4, 7 - sh * .55) * rnd(.7, 1.3); if(customers.length < maxC) spawnCustomer(); }
  for(let i = customers.length - 1; i >= 0; i--){
    const c = customers[i]; c.t += dt; c.walk = false;
    if(c.moodT > 0){ c.moodT -= dt; if(c.moodT <= 0) c.mood = null; }
    if(c.state === 'toShelf'){
      if(stepAgent(c, dt, c.sp)){ c.state = 'shelf'; c.wait = 0; c.takeT = .4; c.back = true; }
    }else if(c.state === 'shelf'){
      const it = c.list[c.li], s = it.shelf;
      c.takeT -= dt;
      if(s.stock > 0){
        c.wait = 0;
        if(c.takeT <= 0){ s.stock--; it.got++; c.basket.push(it.item); c.takeT = .45; sfx('pick'); dirty = true; }
      }else c.wait += dt;
      if(it.got >= it.n || c.wait > 18){
        if(it.got < it.n && !it.got){ c.mood = 'sad'; c.moodT = 1.6; }
        c.li++; goShelf(c);
      }
    }else if(c.state === 'queue'){
      const r = c.reg, qi = r.queue.indexOf(c);
      if(qi !== c.qi){ c.qi = qi; const [qx, qy] = queueSpot(r, qi); if(Math.hypot(qx - c.x, qy - c.y) > 2.5) goTo(c, qx, qy); else c.path = [[qx, qy]]; }
      stepAgent(c, dt, c.sp);
      if(qi === 0 && !c.path.length){ c.dir = 1; c.back = false; }
    }else if(c.state === 'leave'){
      if(stepAgent(c, dt, c.sp * 1.1)){ customers.splice(i, 1); }
    }
  }
  // cobrança: o primeiro da fila, com alguém no caixa
  places.filter(p => p.owned && p.kind === 'register').forEach(r => {
    const c = r.queue[0];
    if(!c || c.path.length){ r.prog = 0; return; }
    const cashierW = workers.find(w => w.role === 'caixa' && w.reg === r && w.state === 'work' && !w.sleep);
    if(!r.playerCashier && !cashierW){ return; }
    r.prog += dt / (.35 + c.basket.length * .22) * (cashierW ? MM.upg.wspeed(G.upg.wspeed || 0) : 1.3);
    if(r.playerCashier){ act('cash', .2); }
    if(r.prog >= 1){
      r.prog = 0;
      let total = 0;
      c.basket.forEach(it => { total += MM.PRODUCTS[it].p; G.stats.soldBy[it] = (G.stats.soldBy[it] || 0) + 1; emit('sell:' + it); });
      G.stats.sold += c.basket.length; emit('sell', c.basket.length);
      r.cash += total; G.cash[r.id] = r.cash;
      floatText(r.x + .5, r.y + .5, '+' + total, '#15803D', 55);
      sfx('cash');
      if(cashierW){ cashierW.served = (cashierW.served || 0) + 1; workerTrip(cashierW); }
      r.queue.shift();
      // às vezes o cliente deixa uma letra de presente
      if(Math.random() < .12){ spawnLetter(null, {x:r.pay[0], y:r.pay[1] + 1, w:1, h:1}); floatText(c.x, c.y, '🎁 letra!', '#9225B8', 80); }
      c.basket = []; leave(c, 'happy');
      dirty = true;
    }
  });
}

// ============================================================
// equipe
// ============================================================
function hireCost(role){
  const R2 = MM.ROLES[role], n = workers.filter(w => w.role === role).length;
  if(n >= R2.cost.length) return null;
  return {m:R2.cost[n], g:R2.gems[n]};
}
function canHire(role){
  const R2 = MM.ROLES[role];
  if(R2.need === 'depot' && !owned('depot')) return 'Precisa do depósito';
  if(R2.need === 'machine' && !built('machine').length) return 'Precisa de uma máquina';
  if(role === 'caixa' && workers.filter(w => w.role === 'caixa').length >= built('register').length) return 'Um por caixa: compre outro caixa';
  if(!hireCost(role)) return 'Equipe completa';
  return null;
}
function hire(role, free){
  const c = hireCost(role);
  if(!c || canHire(role)) return false;
  if(!free){ if(G.money < c.m || G.gems < c.g) return false; G.money -= c.m; G.gems -= c.g; }
  const w = {role, lvl:1, trips:0};
  G.workers.push(w);
  addWorker(w, true);
  sfx('buy'); confettiAt(13.5, 19.5, 20);
  showBanner(`${MM.ROLES[role].icon} ${MM.ROLES[role].name} contratado!`, 2.4, 'good');
  emit('hire'); checkMission(); paintHud(); dirty = true;
  return true;
}
function addWorker(data, entering){
  const w = {data, role:data.role, x:13.5 + rnd(-.3, .3), y:entering ? 20.5 : 17.5, carry:[], state:'idle', path:null, t:Math.random() * 5, dir:1, sleep:false, restN:0, job:null, wait:0, seed:Math.random() * 10};
  if(data.role === 'caixa'){ const used = workers.filter(o => o.role === 'caixa').map(o => o.reg); w.reg = built('register').find(r => !used.includes(r)); }
  workers.push(w);
}
function workerLevel(d){ let l = 1; MM.WORKER_LEVELS.forEach((n, i) => { if(d.trips >= n) l = i + 1; }); return Math.min(5, l); }
function workerTrip(w){
  w.data.trips++;
  const l = workerLevel(w.data);
  if(l > w.data.lvl){ w.data.lvl = l; floatText(w.x, w.y, '⭐ Nível ' + l, '#B45309', 80); sfx('letter'); }
  w.restN++;
  const every = MM.upg.restEvery(G.upg.stamina || 0) * (w.role === 'caixa' ? 2 : 1);
  if(w.restN >= every){ w.restN = 0; w.sleep = true; w.sleepT = MM.upg.restTime(G.upg.stamina || 0); }
  dirty = true;
}
function wSpeed(w){ return 2.5 * MM.upg.wspeed(G.upg.wspeed || 0) * (1 + .08 * (w.data.lvl - 1)); }
function wCap(w){ return (MM.ROLES[w.role].cap || 3) + (w.data.lvl - 1); }
// quanto um destino ainda precisa (descontando o que outros já estão levando)
function incoming(dst, item){ return workers.reduce((s, w) => s + (w.job && w.job.dst === dst && w.job.item === item ? (w.carry.length || w.job.n) : 0), 0); }
function reserved(src, item){ return workers.reduce((s, w) => s + (w.job && w.job.src === src && w.job.item === item && !w.job.loaded ? w.job.n : 0), 0); }
function needOf(dst, item){
  if(dst.kind === 'shelf') return MM.SHELF_MAX - dst.stock - incoming(dst, item);
  if(dst.kind === 'machine') return mm.mcap() - dst.in - incoming(dst, item);
  if(dst.kind === 'depot'){ const tot = Object.values(G.depot).reduce((a, b) => a + b, 0); return Math.min(MM.DEPOT_MAX - tot, MM.DEPOT_EACH - (G.depot[item] || 0)) - incoming(dst, item); }
  return 0;
}
function supplyOf(src, item){
  if(src.kind === 'field') return src.item === item ? src.stock - reserved(src, item) : 0;
  if(src.kind === 'depot') return (G.depot[item] || 0) - reserved(src, item);
  if(src.kind === 'machine') return src.item === item ? src.out - reserved(src, item) : 0;
  return 0;
}
function destsFor(item, role){
  const out = [];
  if(role !== 'agricultor' || true){
    places.forEach(p => { if(!p.owned) return; if(p.kind === 'shelf' && p.item === item) out.push(p); if(p.kind === 'machine' && MM.PRODUCTS[p.item].from === item) out.push(p); });
  }
  return out;
}
function planJob(w){
  const role = w.role, cap = wCap(w), opts = [];
  const add = (src, dst, item) => {
    const n = Math.min(cap, needOf(dst, item), supplyOf(src, item));
    if(n <= 0) return;
    const cost = Math.hypot(w.x - src.x, w.y - src.y) + Math.hypot(src.x - dst.x, src.y - dst.y) - n * 1.5 - (dst.kind === 'shelf' ? (MM.SHELF_MAX - dst.stock) * 1.2 : 0);
    opts.push({src, dst, item, n, cost});
  };
  const depot = owned('depot') ? byId.depot : null;
  if(role === 'agricultor'){
    built('field').forEach(f => {
      destsFor(f.item).forEach(d => add(f, d, f.item));
      if(depot) add(f, depot, f.item);
    });
    // o depósito só quando nada mais precisa: custo maior
    opts.forEach(o => { if(o.dst === depot) o.cost += 12; });
  }else if(role === 'repositor' && depot){
    Object.keys(G.depot).forEach(item => destsFor(item).forEach(d => add(depot, d, item)));
  }else if(role === 'auxiliar'){
    built('machine').forEach(m => {
      destsFor(m.item).forEach(d => add(m, d, m.item));
      const ing = MM.PRODUCTS[m.item].from;
      built('field').filter(f => f.item === ing).forEach(f => add(f, m, ing));
      if(depot) add(depot, m, ing);
    });
  }
  if(!opts.length) return null;
  opts.sort((a, b) => a.cost - b.cost);
  return opts[0];
}
function updateWorkers(dt){
  workers.forEach(w => {
    w.t += dt; w.walk = false;
    // o macaquinho passa perto e acorda quem está cochilando
    if(w.sleep){
      w.sleepT -= dt;
      if(Math.hypot(player.x - w.x, player.y - w.y) < 1.3 || w.sleepT <= 0){
        w.sleep = false; if(w.sleepT > 0){ sfx('wake'); floatText(w.x, w.y, 'Acordei! 💪', '#2563EB', 75); }
      }
      return;
    }
    const sp = wSpeed(w);
    if(w.role === 'caixa'){
      if(!w.reg){ const used = workers.filter(o => o !== w && o.role === 'caixa').map(o => o.reg); w.reg = built('register').find(r => !used.includes(r)); }
      if(!w.reg) return;
      const tx = w.reg.cashier[0] + .5, ty = w.reg.cashier[1] + .5;
      if(w.state !== 'work'){
        if(!w.path || w.state !== 'go'){ goTo(w, tx, ty); w.state = 'go'; }
        if(stepAgent(w, dt, sp)){ w.state = 'work'; w.dir = -1; w.back = false; }
      }
      return;
    }
    if(w.state === 'idle'){
      w.wait -= dt;
      if(w.wait > 0) return;
      const j = planJob(w);
      if(!j){ w.wait = .8; if(Math.random() < .3){ const s = freeTileNear(w.x, w.y, .5, 2); if(s){ goTo(w, s[0], s[1]); w.state = 'stroll'; } } return; }
      w.job = j; const b = nearestBeside(j.src, w.x, w.y); goTo(w, b[0], b[1]); w.state = 'toSrc';
    }else if(w.state === 'stroll'){
      if(stepAgent(w, dt, sp * .6)) { w.state = 'idle'; w.wait = rnd(.5, 1.5); }
    }else if(w.state === 'toSrc'){
      if(stepAgent(w, dt, sp)){ w.state = 'load'; w.lt = 0; }
    }else if(w.state === 'load'){
      const j = w.job; w.lt -= dt; w.mode = 'harvest';
      if(w.lt <= 0){
        w.lt = .3 / MM.upg.wspeed(G.upg.wspeed || 0);
        const n = j.src.kind === 'field' ? j.src.stock : j.src.kind === 'depot' ? (G.depot[j.item] || 0) : j.src.out;
        if(n > 0 && w.carry.length < j.n){
          if(j.src.kind === 'field') j.src.stock--; else if(j.src.kind === 'depot') G.depot[j.item]--; else j.src.out--;
          w.carry.push(j.item); if(j.src.kind === 'field') emit('harvest:' + j.item, 0);
        }else{
          w.mode = null; j.loaded = true;
          if(!w.carry.length){ w.job = null; w.state = 'idle'; w.wait = .3; return; }
          const b = nearestBeside(j.dst, w.x, w.y); goTo(w, b[0], b[1]); w.state = 'toDst';
        }
      }
    }else if(w.state === 'toDst'){
      if(stepAgent(w, dt, sp)){ w.state = 'unload'; w.lt = 0; }
    }else if(w.state === 'unload'){
      const j = w.job; w.lt -= dt; w.mode = 'stock';
      if(w.lt <= 0){
        w.lt = .25 / MM.upg.wspeed(G.upg.wspeed || 0);
        const room = j.dst.kind === 'shelf' ? MM.SHELF_MAX - j.dst.stock : j.dst.kind === 'machine' ? mm.mcap() - j.dst.in : Math.min(MM.DEPOT_MAX - Object.values(G.depot).reduce((a, b) => a + b, 0), MM.DEPOT_EACH - (G.depot[j.item] || 0));
        if(w.carry.length && room > 0){
          w.carry.pop();
          if(j.dst.kind === 'shelf') j.dst.stock++; else if(j.dst.kind === 'machine') j.dst.in++; else G.depot[j.item] = (G.depot[j.item] || 0) + 1;
          dirty = true;
        }else{
          w.mode = null;
          if(w.carry.length){ // sobrou: guarda no depósito ou joga fora
            if(owned('depot') && j.dst !== byId.depot){ w.job = {src:j.dst, dst:byId.depot, item:j.item, n:w.carry.length, loaded:true}; const b = nearestBeside(byId.depot, w.x, w.y); goTo(w, b[0], b[1]); w.state = 'toDst'; return; }
            w.carry = [];
          }
          w.job = null; w.state = 'idle'; w.wait = .2; workerTrip(w);
        }
      }
    }
  });
}

// ============================================================
// recompensas das palavras (chamadas pelo Alfabeto do Mercado)
// ============================================================
function reward(r){
  const msg = [];
  if(r.m){ G.money += r.m; msg.push('+💰' + r.m); flyTo(player.x, player.y, 'money', 'money', 5); }
  if(r.g){ G.gems += r.g; msg.push('+💎' + r.g); flyTo(player.x, player.y, 'gems', 'gem', r.g); }
  if(r.bonus){ G.bonusT = Math.max(G.bonusT, 0) + r.bonus; msg.push(`⚡ Produção x2 por ${r.bonus}s`); }
  if(r.special){
    const s = r.special;
    if(s === 'worker'){
      const role = ['agricultor', 'caixa', 'repositor', 'auxiliar'].find(k => !canHire(k));
      if(role && hire(role, true)) msg.push(`${MM.ROLES[role].icon} ${MM.ROLES[role].name} grátis!`);
      else { G.money += 150; msg.push('+💰150'); }
    }else if(s === 'hat'){
      const h = MM.HATS.find(x => !G.hats.includes(x.id));
      if(h){ G.hats.push(h.id); G.hat = h.id; msg.push(`🎁 Acessório novo: ${h.name}!`); }
      else { G.gems += 2; msg.push('+💎2'); }
    }else if(s === 'unlock'){
      // abre de graça a próxima placa que estiver à mostra
      const p = places.filter(padVisible).sort((a, b) => a.cost - b.cost)[0];
      if(p && !(p.gems > 0)){ buildPlace(p); msg.push(`🎁 ${p.name} de presente!`); }
      else { G.money += 200; msg.push('+💰200'); }
    }
  }
  player.act = 'cheer'; player.actT = 1.2;
  confettiAt(player.x, player.y, 30);
  dirty = true; save();
  setTimeout(paintHud, 500);
  return msg.join(' · ');
}

// ============================================================
// interface (barra de cima, painéis)
// ============================================================
const hud = {money:$('mmMoney'), gems:$('mmGems'), lets:$('mmLetters'), mis:$('mmMission'), misBar:$('mmMisBar'), misTxt:$('mmMisTxt'), bonus:$('mmBonus')};
let shownMoney = G.money;
function paintMoney(){ hud.money.textContent = Math.floor(G.money).toLocaleString('pt-BR'); hud.gems.textContent = G.gems; }
function paintHud(){
  paintMoney();
  hud.lets.textContent = Object.values(G.letters).reduce((a, b) => a + b, 0);
  paintMission();
  if(currentPanel) renderPanel(currentPanel);
}
// tutorial: o Chico explica cada passo das primeiras missões num balãozinho
const TUT = [
  'Bem-vindo ao seu mercadinho! Siga a seta verde até a bananeira e colha as bananas.',
  'Agora leve as bananas até a prateleira. É só chegar perto que eu abasteço!',
  'Os clientes pegam as frutas e vão ao caixa. Fique no caixa para cobrar!',
  'O dinheiro fica em cima do caixa. Passe perto para pegar as notas!',
  'Letras aparecem pelo mercado. Pegue as letras para formar palavras!',
  'Vá até a barraca ABC e forme uma palavra. Você ganha 💎 e moedas!',
  'O milho também vende! Colha no milharal e encha a outra prateleira.',
  'Pise nas placas com preço para comprar coisas novas e o mercado crescer!',
  'Toque no botão Equipe e contrate um ajudante para trabalhar com você!',
];
function paintTut(){
  const el = $('mmTut'); if(!el) return;
  const t = !G.tutOff && !$('mmHud').hidden ? TUT[G.mis.i] : null;
  el.classList.toggle('show', !!t);
  if(t) $('mmTutTxt').innerHTML = t;
}
function paintMission(){
  paintTut();
  const m = MM.MISSIONS[G.mis.i];
  if(!m){ hud.misTxt.textContent = '🏆 Todas as missões cumpridas!'; hud.misBar.style.width = '100%'; return; }
  const c = m.ev === 'staff' ? workers.length : G.mis.c;
  document.querySelectorAll('.mm-hb[data-open=team]').forEach(b => b.classList.toggle('hint', m.go === 'team'));
  hud.misTxt.textContent = m.t + (m.n > 1 ? `  (${Math.min(c, m.n)}/${m.n})` : '');
  hud.misBar.style.width = Math.min(100, c / m.n * 100) + '%';
}

let currentPanel = null;
const panel = $('mmPanel'), panelBody = $('mmPanelBody'), panelTitle = $('mmPanelTitle');
function panelOpen(){ return !!currentPanel; }
function openPanel(kind){
  if(kind === 'edu'){ currentPanel = 'edu'; panel.classList.add('show', 'edu'); MMEdu.open(panelBody, panelTitle); return; }
  currentPanel = kind; panel.classList.remove('edu'); panel.classList.add('show');
  renderPanel(kind);
}
function closePanel(){
  if(currentPanel === 'edu') MMEdu.close();
  currentPanel = null; panel.classList.remove('show', 'edu'); save();
}
$('mmPanelClose').addEventListener('click', closePanel);
panel.addEventListener('pointerdown', e => { if(e.target === panel) closePanel(); });
// rostinho do personagem (do atlas) para os painéis
function drawFace(cv2, id){
  const f = MM.SPRITES[id], k = cv2.getContext('2d');
  const paint = () => { const h = f[3] * .62, s = Math.min(cv2.width / f[2], cv2.height / h); k.clearRect(0, 0, cv2.width, cv2.height);
    k.drawImage(ART.SPR.img, f[0], f[1], f[2], h, (cv2.width - f[2] * s) / 2, cv2.height - h * s, f[2] * s, h * s); };
  if(ART.SPR.ok) paint(); else setTimeout(() => drawFace(cv2, id), 300);
}
function renderPanel(kind){
  if(kind === 'edu') return;
  let h = '';
  if(kind === 'upg'){
    panelTitle.textContent = '⬆️ Melhorias';
    h = '<div class="mm-list">' + MM.UPGRADES.map(u => {
      const l = G.upg[u.id] || 0, max = l >= u.cost.length, cost = u.cost[l];
      const lock = u.need === 'worker' && !workers.length ? 'Contrate alguém primeiro' : u.need === 'machine' && !built('machine').length ? 'Construa uma máquina primeiro' : '';
      const dots = u.cost.map((_, i) => `<i class="${i < l ? 'on' : ''}"></i>`).join('');
      return `<div class="mm-row"><span class="mm-ic">${u.icon}</span><div class="mm-info"><b>${u.name}</b><small>${u.desc}</small><span class="mm-dots">${dots}</span></div>
        ${max ? '<span class="mm-max">Máximo!</span>' : lock ? `<span class="mm-lock">🔒 ${lock}</span>` : `<button class="mm-buy" data-upg="${u.id}" ${G.money < cost ? 'disabled' : ''}>💰 ${cost}</button>`}</div>`;
    }).join('') + '</div>';
  }else if(kind === 'team'){
    panelTitle.textContent = '👥 Equipe';
    h = '<div class="mm-list">' + Object.keys(MM.ROLES).map(k => {
      const R2 = MM.ROLES[k], n = workers.filter(w => w.role === k).length, why = canHire(k), c = hireCost(k);
      const team = workers.filter(w => w.role === k).map(w => `<span class="mm-wk">${w.sleep ? '😴' : '⭐'.repeat(w.data.lvl)}</span>`).join('');
      const who = R2.who.map((id, i) => `<canvas class="mm-face" width="56" height="56" data-who="${id}" title="${R2.whoName[i]}"></canvas>`).join('');
      return `<div class="mm-row"><span class="mm-ic mm-ic-who" style="background:${R2.color}22">${who}</span><div class="mm-info"><b>${R2.whoName.join(' e ')} · ${R2.name} <em>(${n})</em></b><small>${R2.desc}</small>${team ? `<span class="mm-team">${team}</span>` : ''}</div>
        ${why ? `<span class="mm-lock">🔒 ${why}</span>` : `<button class="mm-buy" data-hire="${k}" ${G.money < c.m || G.gems < c.g ? 'disabled' : ''}>💰 ${c.m}${c.g ? ` · 💎 ${c.g}` : ''}</button>`}</div>`;
    }).join('') + '<p class="mm-tip">⭐ A equipe sobe de nível trabalhando (mais rápida e carrega mais). 😴 Quem cochila acorda quando o Chico passa perto!</p></div>';
  }else if(kind === 'mis'){
    panelTitle.textContent = '📋 Missões';
    h = '<div class="mm-list">' + MM.MISSIONS.map((m, i) => {
      const st = i < G.mis.i ? 'done' : i === G.mis.i ? 'now' : 'next';
      if(i > G.mis.i + 3) return '';
      const c = i === G.mis.i ? (m.ev === 'staff' ? workers.length : G.mis.c) : i < G.mis.i ? m.n : 0;
      return `<div class="mm-row mm-mis ${st}"><span class="mm-ic">${st === 'done' ? '✅' : st === 'now' ? '🎯' : '🔒'}</span><div class="mm-info"><b>${m.t}</b><small>Prêmio: 💰${m.r.m || 0}${m.r.g ? ' · 💎' + m.r.g : ''}</small>${st === 'now' ? `<span class="mm-pbar"><i style="width:${Math.min(100, c / m.n * 100)}%"></i></span>` : ''}</div></div>`;
    }).join('') + `</div><div class="mm-stats"><span>🛒 Vendidos: <b>${G.stats.sold}</b></span><span>💰 Ganho: <b>${G.stats.earned}</b></span><span>👥 Equipe: <b>${workers.length}</b></span><span>🏪 Lugares: <b>${G.owned.length}</b></span></div>`;
  }else if(kind === 'menu'){
    panelTitle.textContent = '⏸ Pausa';
    const somOn = !$('soundBtn').classList.contains('muted');
    h = `<div class="mm-menu">
      <div class="mm-hats mm-config"><b>⚙️ Configurações</b>
        <div class="mm-cfg"><span>🔊 Som e voz</span><button class="mm-tog ${somOn ? 'on' : ''}" id="mmCfgSom">${somOn ? 'Ligado' : 'Desligado'}</button></div>
        <div class="mm-cfg"><span>🖼️ Gráficos</span><button class="mm-tog ${G.gfx === 'leve' ? '' : 'on'}" id="mmCfgGfx">${G.gfx === 'leve' ? 'Leve (aparelho simples)' : 'Bonito'}</button></div>
        <div class="mm-cfg"><span>🐵 Dicas do Chico</span><button class="mm-tog ${G.tutOff ? '' : 'on'}" id="mmCfgTut">${G.tutOff ? 'Escondidas' : 'Aparecendo'}</button></div>
      </div>
      <div class="mm-hats"><b>Acessórios do Chico</b><div>${MM.HATS.map(x => `<button class="mm-hat ${G.hat === x.id ? 'on' : ''} ${G.hats.includes(x.id) ? '' : 'lockd'}" data-hat="${x.id}" title="${x.name}">${G.hats.includes(x.id) ? '' : '🔒'}<canvas width="56" height="44" data-hatc="${x.id}"></canvas></button>`).join('')}</div><small>Ganhe acessórios formando palavras grandes!</small></div>
      <button class="mm-big mm-play" id="mmResume">▶ Continuar</button>
      <button class="mm-big mm-alt" id="mmExit">✕ Sair do jogo</button>
      <button class="mm-small" id="mmReset">Começar o mercado do zero</button>
      <p class="mm-keys">Computador: WASD ou setas para andar. O Chico faz as tarefas sozinho quando chega perto.</p></div>`;
  }
  panelBody.innerHTML = h;
  panelBody.querySelectorAll('[data-upg]').forEach(b => b.addEventListener('click', () => {
    const u = MM.UPGRADES.find(x => x.id === b.dataset.upg), l = G.upg[u.id] || 0, cost = u.cost[l];
    if(G.money < cost) return;
    G.money -= cost; G.upg[u.id] = l + 1; sfx('buy'); confettiAt(player.x, player.y, 16); emit('upgrade'); dirty = true; paintHud();
  }));
  panelBody.querySelectorAll('[data-hire]').forEach(b => b.addEventListener('click', () => hire(b.dataset.hire)));
  panelBody.querySelectorAll('[data-hatc]').forEach(c2 => { const k = c2.getContext('2d'); ART.hat(k, c2.dataset.hatc, 28, 22, 1.2); });
  panelBody.querySelectorAll('[data-hat]').forEach(b => b.addEventListener('click', () => { if(G.hats.includes(b.dataset.hat)){ G.hat = b.dataset.hat; dirty = true; renderPanel('menu'); } }));
  panelBody.querySelectorAll('[data-who]').forEach(c2 => drawFace(c2, c2.dataset.who));
  const cs = $('mmCfgSom'); if(cs) cs.addEventListener('click', () => { $('soundBtn').click(); renderPanel('menu'); });
  const cg = $('mmCfgGfx'); if(cg) cg.addEventListener('click', () => { G.gfx = G.gfx === 'leve' ? 'bonito' : 'leve'; dirty = true; resize(); renderPanel('menu'); });
  const ct = $('mmCfgTut'); if(ct) ct.addEventListener('click', () => { G.tutOff = !G.tutOff; dirty = true; renderPanel('menu'); paintTut(); });
  const rb = $('mmResume'); if(rb) rb.addEventListener('click', closePanel);
  const eb = $('mmExit'); if(eb) eb.addEventListener('click', () => { closePanel(); exitPlay(); });
  const zb = $('mmReset'); if(zb) zb.addEventListener('click', () => {
    if(zb.dataset.sure){ resetGame(); return; }
    zb.dataset.sure = 1; zb.textContent = 'Tem certeza? Toque de novo para apagar tudo'; zb.classList.add('danger');
  });
}
$('mmTutClose').addEventListener('click', e => { e.stopPropagation(); G.tutOff = true; dirty = true; paintTut(); showBanner('Para ver as dicas de novo: Pausa ⏸ → Dicas do Chico', 3); });
$('mmTut').addEventListener('pointerdown', e => e.stopPropagation());
document.querySelectorAll('[data-open]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); unlockSound(); openPanel(b.dataset.open); }));

// ============================================================
// tela, câmera e desenho
// ============================================================
let W = 1, H = 1, dpr = 1, scale = 1;
const cam = {x:0, y:0};
function resize(){
  const r = stage.getBoundingClientRect();
  W = Math.max(1, r.width); H = Math.max(1, r.height);
  dpr = Math.min(window.devicePixelRatio || 1, G.gfx === 'leve' ? 1 : 1.5);
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  scale = clamp(Math.min(W / 760, H / 520) * 1.05, .62, 1.7);
}
new ResizeObserver(resize).observe(stage);
function snapCam(){ const [x, y] = P(player.x, player.y); cam.x = x; cam.y = y - 30; }

const GROUND = {grass:['#8BD45E', '#82CC56'], floor:['#FFF4DE', '#F6E6C8'], road:'#6B7280', walk:'#D1D5DB', soil:'#B98A55'};
// o chão é desenhado uma vez numa imagem guardada (refeita quando o mapa muda)
let groundCv = null, groundK = 0, groundVer = -1, mapVer = 0;
const GX0 = (-3 - (MM.GH + 3)) * ART.HW, GY0 = -3 * ART.HH, GWpx = (MM.GW + MM.GH + 9) * ART.HW, GHpx = (MM.GW + MM.GH + 9) * ART.HH;
function drawGroundCached(){
  const k = Math.min(G.gfx === 'leve' ? 1 : 1.5, Math.max(.75, dpr * scale));
  if(!groundCv || Math.abs(k - groundK) > .05 || groundVer !== mapVer){
    groundCv = groundCv || document.createElement('canvas');
    groundCv.width = Math.ceil(GWpx * k); groundCv.height = Math.ceil(GHpx * k);
    const g = groundCv.getContext('2d');
    g.setTransform(k, 0, 0, k, -GX0 * k, -GY0 * k);
    g.fillStyle = '#7BC94E'; g.fillRect(GX0, GY0, GWpx, GHpx);
    drawGround(g);
    groundK = k; groundVer = mapVer;
  }
  ctx.drawImage(groundCv, GX0, GY0, GWpx, GHpx);
}
function drawGround(c){
  for(let y = 0; y < MM.GH + 3; y++) for(let x = -3; x < MM.GW + 3; x++){
    let col;
    if(y === MM.ROAD_Y - 1 || y === MM.ROAD_Y + 2) col = (x + y) % 2 ? '#D6D9DE' : '#CBD0D6';
    else if(y === MM.ROAD_Y || y === MM.ROAD_Y + 1) col = GROUND.road;
    else if(y > MM.ROAD_Y + 2) col = '#7BC94E';
    else if(inMap(x, y) && floor[y][x]) col = GROUND.floor[(x + y) & 1];
    else col = GROUND.grass[(x * 7 + y * 3) % 5 === 0 ? 1 : (x + y) & 1];
    ART.tile(c, x, y, col, inMap(x, y) && floor[y][x] ? 'rgba(180,150,100,.25)' : null);
  }
  // faixa da rua
  c.strokeStyle = '#FDE68A'; c.lineWidth = 3; c.setLineDash([16, 14]);
  const a = P(-3, MM.ROAD_Y + 1), b = P(MM.GW + 3, MM.ROAD_Y + 1); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); c.setLineDash([]);
  // caminho de terra até as plantações e as máquinas
  [[9, 14, 1, 2], [25, 13, 1, 2]].forEach(([x, y, w, h]) => { for(let j = 0; j < h; j++) for(let i = 0; i < w; i++) if(!(floor[y + j] && floor[y + j][x + i])) ART.tile(c, x + i, y + j, '#E9D9B8'); });
  // tapete na porta
  for(const [x, y] of MM.DOORS) if(!fenceSet.has(x + ',' + y) && !floor[y][x]){ let near = false; for(const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if(floor[y + dy] && floor[y + dy][x + dx]) near = true; if(near) ART.tile(c, x, y, '#E8343F'); }
}
function drawScene(){
  const c = ctx;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.fillStyle = '#7BC94E'; c.fillRect(0, 0, W, H);
  c.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * (W / 2 - cam.x * scale), dpr * (H / 2 - cam.y * scale));
  const L = cam.x - W / 2 / scale, T = cam.y - H / 2 / scale, Rr = cam.x + W / 2 / scale, B = cam.y + H / 2 / scale;
  drawGroundCached();
  // placas de compra (no chão)
  places.forEach(p => { if(padVisible(p)){ const r = padRect(p); ART.pad(c, r, time, p.cost - (p.paid || 0), p.gems, G.money > 0 && (p.gems || 0) <= G.gems, (p.paid || 0) / p.cost); } });
  // tudo que fica em pé, do fundo para a frente
  const list = [];
  const vis = (x, y, m = 3) => { const [sx, sy] = P(x, y); return sx > L - 160 && sx < Rr + 160 && sy > T - 60 && sy < B + 200; };
  decos.forEach(d => { if(vis(d.x, d.y)) list.push({d:d.x + d.y, f:() => ART.deco(c, d, time)}); });
  fences.forEach(f => { if(vis(f.x + .5, f.y + .5)) list.push({d:f.x + f.y + 1, f:() => ART.fence(c, f.x, f.y, f.sides)}); });
  places.forEach(p => {
    if(!p.owned || p.kind === 'zone' || !vis(p.x + p.w / 2, p.y + p.h / 2)) return;
    list.push({d:p.x + p.y + (p.w + p.h) / 2, f:() => {
      const born = p.bornT !== undefined ? clamp((time - p.bornT) / .5, 0, 1) : 1;
      if(born < 1){ const [bx, by] = P(p.x + p.w / 2, p.y + p.h / 2); const k = 1 - Math.pow(1 - born, 3) + Math.sin(born * Math.PI) * .15; c.save(); c.translate(bx, by); c.scale(k, k); c.translate(-bx, -by); }
      if(p.kind === 'field') ART.field(c, p, time);
      else if(p.kind === 'shelf') ART.shelf(c, p, time);
      else if(p.kind === 'register'){ ART.register(c, p, time, p.cash); if(p.prog > 0){ const [bx, by] = P(p.x + .5, p.y + .5, 62); ART.rr(c, bx - 16, by, 32, 6, 3, '#1F2937'); ART.rr(c, bx - 16, by, 32 * p.prog, 6, 3, '#FFD23F'); } }
      else if(p.kind === 'machine') ART.machine(c, p, time);
      else if(p.kind === 'depot') ART.depot(c, p, G.depot, time);
      else if(p.kind === 'booth') ART.booth(c, p, time, true);
      else if(p.kind === 'trash') ART.trash(c, p);
      if(born < 1) c.restore();
    }});
  });
  wletters.forEach(Lt => list.push({d:Lt.x + Lt.y + .1, f:() => ART.letter(c, Lt, time)}));
  customers.forEach(cu => { if(vis(cu.x, cu.y)) list.push({d:cu.x + cu.y, f:() => {
    const [sx, sy] = P(cu.x, cu.y);
    const bk = cu.basket.length ? cu.basket : null;
    if(!ART.sprite(c, cu.look, sx, sy, {t:cu.t, mode:cu.walk ? 'walk' : 'idle', dir:cu.dir, h:sprH(cu.look, .45), seed:cu.seed || 0, basket:bk}))
      ART.critter(c, sx, sy, {look:'urso', shirt:cu.shirt, t:cu.t, walk:cu.walk, dir:cu.dir, back:cu.back, basket:bk});
    if(cu.mood) ART.bubble(c, sx, sy, null, cu.mood, time);
    else if(cu.state === 'shelf' && cu.wait > .6){ ART.bubble(c, sx, sy, cu.list[cu.li].item, null, time); }
  }}); });
  workers.forEach(w => list.push({d:w.x + w.y, f:() => {
    const [sx, sy] = P(w.x, w.y);
    const mode = w.sleep ? 'idle' : w.walk ? 'walk' : w.mode || (w.role === 'caixa' && w.reg && w.reg.prog > 0 ? 'cash' : 'idle');
    const who = workerWho(w);
    if(!ART.sprite(c, who, sx, sy, {t:w.t, dir:w.dir, mode, carry:w.carry, sleep:w.sleep, h:sprH(who, .4), seed:w.seed}))
      ART.monkey(c, sx, sy, {t:w.t, dir:w.dir, back:w.back && !w.sleep, mode, carry:w.carry, uniform:MM.ROLES[w.role].color, fur:'#B07A45', sleep:w.sleep, s:.92, seed:w.seed});
    const lv = w.data.lvl;
    c.font = '800 10px Nunito, sans-serif'; c.textAlign = 'center'; c.fillStyle = '#fff'; c.strokeStyle = ART.OUT; c.lineWidth = 3;
    c.strokeText(MM.ROLES[w.role].icon + ' ' + lv, sx, sy + 13); c.fillText(MM.ROLES[w.role].icon + ' ' + lv, sx, sy + 13);
  }}));
  list.push({d:player.x + player.y + .05, f:() => {
    const [sx, sy] = P(player.x, player.y);
    // anel embaixo do jogador
    ART.ell(c, sx, sy, 20, 9, null, 'rgba(255,255,255,.75)', 2.5);
    const mode = player.actT > 0 ? player.act : player.moving ? (mm.speed() > 4.4 ? 'run' : 'walk') : 'idle';
    if(!ART.sprite(c, 'macaco', sx, sy, {t:time, dir:player.dir, mode, carry:player.carry, h:sprH('macaco', .4), acc:G.hat}))
      ART.monkey(c, sx, sy, {t:time, dir:player.dir, back:player.back && player.actT <= 0, mode, carry:player.carry, hat:G.hat, uniform:'#F97316'});
    if(player.carry.length >= mm.cap()){ c.font = '800 12px Nunito, sans-serif'; c.textAlign = 'center'; c.fillStyle = '#fff'; c.strokeStyle = '#B91C1C'; c.lineWidth = 4; const yy = sy - 84 - player.carry.length * 8.5; c.strokeText('CHEIO', sx, yy); c.fillText('CHEIO', sx, yy); }
  }});
  list.sort((a, b) => a.d - b.d).forEach(o => o.f());
  // seta do objetivo
  const g = guideTarget();
  if(g && !panelOpen()){ const [gx, gy] = P(g[0], g[1], g[2] || 60); ART.arrow(c, gx, gy, time); }
  // partículas e textos
  parts.forEach(p => {
    const [sx, sy] = P(p.x, p.y, p.z);
    const a = 1 - p.t / p.life;
    c.globalAlpha = Math.max(0, a);
    if(p.kind === 'conf'){ c.save(); c.translate(sx, sy); c.rotate(p.rot + p.t * 8); c.fillStyle = p.col; c.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); c.restore(); }
    else ART.ell(c, sx, sy, p.r * (1 + p.t), p.r * (1 + p.t), p.col);
    c.globalAlpha = 1;
  });
  floats.forEach(f => {
    const [sx, sy] = P(f.x, f.y, f.z + f.t * 50);
    c.globalAlpha = Math.max(0, 1 - f.t / 1.2);
    c.font = '800 18px Nunito, sans-serif'; c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = '#fff';
    c.strokeText(f.text, sx, sy); c.fillStyle = f.col; c.fillText(f.text, sx, sy);
    c.globalAlpha = 1;
  });
  // tela: joystick e voos até a barra
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  if(joy.on){
    ART.ell(c, joy.ox, joy.oy, 52, 52, 'rgba(255,255,255,.28)', 'rgba(255,255,255,.8)', 3);
    const dx = joy.x - joy.ox, dy = joy.y - joy.oy, d = Math.hypot(dx, dy), k = d > 50 ? 50 / d : 1;
    ART.ell(c, joy.ox + dx * k, joy.oy + dy * k, 24, 24, 'rgba(255,255,255,.9)', 'rgba(0,0,0,.25)', 2);
  }
  flyers.forEach(f => {
    if(f.t < 0) return;
    const k = clamp(f.t / f.d, 0, 1), e = k * k;
    const [wx, wy] = P(f.wx, f.wy, 40);
    let ax = (wx - cam.x) * scale + W / 2, ay = (wy - cam.y) * scale + H / 2, bx, by;
    if(f.target === 'pad'){ const [px, py] = P(f.px, f.py); bx = (px - cam.x) * scale + W / 2; by = (py - cam.y) * scale + H / 2; }
    else { const el = f.target === 'gems' ? hud.gems : f.target === 'letters' ? hud.lets : hud.money; const r = el.getBoundingClientRect(), sr = stage.getBoundingClientRect(); bx = r.left - sr.left + 4; by = r.top - sr.top + r.height / 2; }
    const x = ax + (bx - ax) * e, y = ay + (by - ay) * e - Math.sin(k * Math.PI) * 60;
    if(f.kind === 'money') ART.item(c, 'dinheiro', x, y, 26);
    else if(f.kind === 'gem'){ c.font = '22px sans-serif'; c.textAlign = 'center'; c.fillText('💎', x, y + 8); }
    else { ART.rr(c, x - 13, y - 13, 26, 26, 7, '#FFD23F', ART.OUT, 2); c.fillStyle = ART.OUT; c.font = '600 18px Fredoka, Nunito, sans-serif'; c.textAlign = 'center'; c.fillText(f.kind.slice(7), x, y + 6); }
  });
}
// para onde a seta verde aponta (missão atual)
function guideTarget(){
  const m = MM.MISSIONS[G.mis.i];
  if(!m || G.mis.i > 14) return null;
  const go = m.go || '';
  const center = p => [p.x + p.w / 2, p.y + p.h / 2, p.kind === 'field' ? 90 : 70];
  if(go.startsWith('field:') || go.startsWith('shelf:')){
    const it = go.split(':')[1];
    if(go.startsWith('shelf:') || m.ev.startsWith('stock')){ if(player.carry.includes(it)){ const s = places.find(p => p.owned && p.kind === 'shelf' && p.item === it); if(s) return center(s); } }
    if(player.carry.length >= mm.cap() || (go.startsWith('field:') && player.carry.filter(x => x === it).length >= 3 && false)){ const s = places.find(p => p.owned && p.kind === 'shelf' && p.item === it); if(s) return center(s); }
    const f = places.filter(p => p.owned && p.kind === 'field' && p.item === it).sort((a, b) => b.stock - a.stock)[0];
    return f ? center(f) : null;
  }
  if(go === 'register'){
    const r = places.filter(p => p.owned && p.kind === 'register');
    const withCash = r.find(x => x.cash > 0);
    if(withCash) return [withCash.x + .5, withCash.y + .5, 60];
    if(player.carry.length){ const s = places.find(p => p.owned && p.kind === 'shelf' && player.carry.includes(p.item) && p.stock < MM.SHELF_MAX); if(s) return center(s); }
    const q = r.find(x => x.queue.length && !workers.some(w => w.role === 'caixa' && w.reg === x));
    if(q) return [q.cashier[0] + .5, q.cashier[1] + .5, 70];
    const empty = places.find(p => p.owned && p.kind === 'shelf' && p.stock < 3);
    if(empty && !player.carry.length){ const f = places.filter(p => p.owned && p.kind === 'field' && p.item === empty.item).sort((a, b) => b.stock - a.stock)[0]; if(f) return center(f); }
    return null;
  }
  if(go === 'letter'){ const L = wletters.slice().sort((a, b) => Math.hypot(a.x - player.x, a.y - player.y) - Math.hypot(b.x - player.x, b.y - player.y))[0]; return L ? [L.x, L.y, 75] : null; }
  if(go === 'booth'){
    // faltam letras para a palavra: a seta mostra a letra com estrelinha mais perto
    const need = letterWeights();
    const L = need && wletters.filter(l => need.includes(l.ch)).sort((a, b) => Math.hypot(a.x - player.x, a.y - player.y) - Math.hypot(b.x - player.x, b.y - player.y))[0];
    return L ? [L.x, L.y, 75] : center(byId.booth);
  }
  if(go.startsWith('pad:')){ const p = byId[go.slice(4)]; if(p && padVisible(p)){ const r = padRect(p); return [r.x + r.w / 2, r.y + r.h / 2, 70]; } }
  return null;
}

// ============================================================
// laço principal
// ============================================================
let state = 'menu', last = 0;
function update(dt){
  time += dt;
  if(state === 'play'){
    G.playT += dt;
    if(G.bonusT > 0){ G.bonusT = Math.max(0, G.bonusT - dt); }
    movePlayer(dt);
    if(!panelOpen()) playerInteract(dt);
    updatePads(dt);
    updateLetters(dt);
  }
  updateProduction(dt);
  updateCustomers(dt);
  updateWorkers(dt);
  if(player.actT > 0) player.actT -= dt;
  parts.forEach(p => { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vz -= 400 * dt; if(p.z < 0){ p.z = 0; p.vz *= -.3; p.vx *= .5; p.vy *= .5; } });
  parts = parts.filter(p => p.t < p.life);
  floats.forEach(f => f.t += dt); floats = floats.filter(f => f.t < 1.2);
  flyers.forEach(f => f.t += dt); flyers = flyers.filter(f => f.t < f.d);
  if(banner){ banner.t -= dt; if(banner.t <= 0) banner = null; }
  paintBanner();
  hud.bonus.hidden = !(G.bonusT > 0);
  if(G.bonusT > 0) hud.bonus.textContent = `⚡ x2 ${Math.ceil(G.bonusT)}s`;
  checkMission();
  // câmera
  const [px, py] = P(player.x, player.y);
  cam.x += (px - cam.x) * Math.min(1, dt * 6); cam.y += (py - 30 - cam.y) * Math.min(1, dt * 6);
  saveT += dt;
  if(saveT > 4){ saveT = 0; if(dirty || state === 'play') save(); }
}
let lastBanner = null;
function paintBanner(){
  const el = $('mmBanner');
  if(banner !== lastBanner){
    lastBanner = banner;
    if(banner){ el.textContent = banner.text; el.className = 'mm-banner show ' + (banner.kind || ''); }
    else el.className = 'mm-banner';
  }
}
function frame(ts){
  const dt = Math.min(.05, (ts - last) / 1000 || 0); last = ts;
  update(dt);
  drawScene();
  requestAnimationFrame(frame);
}

// ============================================================
// controles
// ============================================================
addEventListener('keydown', e => {
  if(state !== 'play') return;
  if(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)){ keys[e.code] = true; e.preventDefault(); }
  if(e.code === 'Escape'){ if(panelOpen()) closePanel(); else openPanel('menu'); }
});
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { for(const k in keys) keys[k] = false; joy.on = false; });
cv.addEventListener('pointerdown', e => {
  if(state !== 'play' || panelOpen()) return;
  unlockSound();
  const r = stage.getBoundingClientRect();
  joy.on = true; joy.id = e.pointerId; joy.ox = joy.x = e.clientX - r.left; joy.oy = joy.y = e.clientY - r.top;
  cv.setPointerCapture(e.pointerId);
  $('mmTouchTip').classList.remove('show');
});
cv.addEventListener('pointermove', e => { if(joy.on && e.pointerId === joy.id){ const r = stage.getBoundingClientRect(); joy.x = e.clientX - r.left; joy.y = e.clientY - r.top; } });
const endJoy = e => { if(e.pointerId === joy.id) joy.on = false; };
cv.addEventListener('pointerup', endJoy); cv.addEventListener('pointercancel', endJoy);
let soundOn = false;
function unlockSound(){ if(soundOn) return; soundOn = true; try{ typeof unlockAudio === 'function' && unlockAudio(); }catch(e){} sfx('put'); }

// ---------- entrar e sair do jogo ----------
function enterPlay(){
  unlockSound();
  gw.classList.add('mm-playing');
  const b = $('fsBtn');
  if(b && !gw.classList.contains('is-fs')) b.click();
  $('mmStart').classList.remove('show');
  $('mmHud').hidden = false;
  state = 'play';
  if(!G.intro){ G.intro = true; $('mmTouchTip').classList.add('show'); setTimeout(() => $('mmTouchTip').classList.remove('show'), 6000); }
  setTimeout(() => { resize(); snapCam(); }, 80);
  paintHud();
}
function exitPlay(){
  save();
  state = 'menu';
  gw.classList.remove('mm-playing');
  $('mmHud').hidden = true;
  paintTut();
  const b = $('fsBtn');
  if(b && gw.classList.contains('is-fs')) b.click();
  $('mmStart').classList.add('show');
  paintStart();
  setTimeout(() => { resize(); snapCam(); }, 80);
}
$('mmPlayBtn').addEventListener('click', enterPlay);
let wasFs = false;
new MutationObserver(() => {
  const fs = gw.classList.contains('is-fs');
  if(wasFs && !fs && state === 'play' && !panelOpen()) openPanel('menu');
  wasFs = fs;
}).observe(gw, {attributes:true, attributeFilter:['class']});
addEventListener('pagehide', save);
document.addEventListener('visibilitychange', () => { if(document.hidden) save(); });
function paintStart(){
  const has = G.playT > 5;
  $('mmPlayBtn').textContent = has ? '▶ CONTINUAR' : '▶ JOGAR';
  $('mmStartInfo').innerHTML = has ? `💰 ${Math.floor(G.money)} · 💎 ${G.gems} · 🏪 ${G.owned.length} lugares · 📚 ${(G.edu.words || 0)} palavras` : 'Colha, abasteça, venda e forme palavras para o mercado crescer!';
  const pill = $('mmWordsPill'); if(pill){ const n = G.edu.words || 0; pill.textContent = `🐵 ${n} ${n === 1 ? 'palavra' : 'palavras'}`; }
}

function resetGame(){ resetting = true; Store.clear(); location.reload(); }

// ============================================================
// começo
// ============================================================
makeDecor();
syncPlaces();
G.workers.forEach(d => addWorker(d, false));
if(Array.isArray(G.carry)) player.carry = G.carry.filter(k => MM.PRODUCTS[k]).slice(0, 20);
workers.forEach(w => { if(w.role !== 'caixa'){ const s = freeTileNear(13.5, 15.5, 0, 3); if(s){ w.x = s[0]; w.y = s[1]; } } });
setupSoundButton(); setupFullscreen();
MMEdu.init(G, {reward, save:() => { dirty = true; save(); }, sfx, emit:(e, n) => emit(e, n), paint:paintHud, close:closePanel, spawnLetter:ch => spawnLetter(ch)});
resize(); snapCam(); paintHud(); paintStart();
requestAnimationFrame(frame);

// para os testes
window.MMG = {get G(){ return G; }, player, places, byId, get customers(){ return customers; }, get workers(){ return workers; }, get wletters(){ return wletters; }, update, drawScene, openPanel, closePanel, enterPlay, hire, buildPlace, spawnLetter, save, findPath, get state(){ return state; }, keys, resetGame, isBlocked, reward};
})();
