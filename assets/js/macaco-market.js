// ============================================================
// Mercado do Tio Tatá (antes Mercadinho do Macaco)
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
    letters:{}, paid:{}, stats:{sold:0, earned:0, soldBy:{}, harvested:0, letters:0}, mis:{i:0, c:0}, hat:'bone', hats:['bone'], edu:{}, bonusT:0, playT:0, intro:false};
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
// a coroa e o chapéu de fazendeiro saíram do jogo: quem estava com um deles volta para "Sem acessório"
G.hats = (G.hats || ['bone']).filter(id => MM.HATS.some(x => x.id === id));
G.houses = Array.isArray(G.houses) ? G.houses.filter(id => MM.HOUSES.some(h => h.id === id)) : [];
G.cars = Array.isArray(G.cars) ? G.cars.filter(id => MM.CARS.some(h => h.id === id)) : [];
if(!G.houses.includes(G.house)) G.house = G.houses[0] || null;
if(!G.cars.includes(G.car)) G.car = G.cars[0] || null;
G.garden = Array.isArray(G.garden) ? G.garden.filter(id => MM.GARDEN.some(g => g.id === id)) : [];
// o jardim do terreno aparece quando tem casa ou carro
const yardOn = () => !!(G.house || G.car);
const gardenParts = () => G.garden.flatMap(id => { const it = MM.GARDEN.find(g => g.id === id); return it.parts.map(r => ({id, it, x:r[0], y:r[1], w:r[2] || 1, h:r[3] || 1})); });
const yardPath = (x, y) => { const Y = MM.YARD, C = MM.CARPARK; return yardOn() && ((x === Y.gate && y >= Y.y + 5 && y < Y.y + Y.h) || (x >= C.x && x < C.x + C.w && y >= C.y && y < C.y + C.d)); };
if(!G.hats.includes('bone')) G.hats.unshift('bone');
if(!G.hats.includes(G.hat)) G.hat = 'bone';
// códigos de presente: cada um só vale uma vez neste mercado (g = 💎, m = 💰)
const GIFT_CODES = {TATA10:{g:10}, TATA3000:{m:3000}, TATA1000:{g:1000}, TATA40000:{m:40000}, TATA100000:{m:100000}, TATA200000:{m:200000}};
G.codes = Array.isArray(G.codes) ? G.codes.filter(c => typeof c === 'string') : [];
// personagem que a criança controla: o Tio Tatá ou um dos clientes. Quem for escolhido sai dos clientes
// e o Tio Tatá entra no lugar dele (assim ele nunca aparece repetido).
const HERO_CHOICES = ['macaco', ...MM.CUSTOMER_LOOKS];
if(!HERO_CHOICES.includes(G.hero)) G.hero = 'macaco';
const HERO = () => G.hero;
const custLooks = () => G.hero === 'macaco' ? MM.CUSTOMER_LOOKS : [...MM.CUSTOMER_LOOKS.filter(l => l !== G.hero), 'macaco'];
['upg', 'st', 'depot', 'cash', 'letters', 'stats', 'mis', 'edu', 'paid'].forEach(k => { G[k] = Object.assign(freshGame()[k], G[k] || {}); });
G.stats.soldBy = G.stats.soldBy || {};
// entregas com bilhete (o resto fica junto de updateDelivery)
const DELIV = {park:11, y:23.5, len:2.4, wait:150, first:45, every:[120, 180]};
// palavras do bilhete: [singular, plural, feminino?]
const DWORD = {banana:['BANANA', 'BANANAS', 1], milho:['MILHO', 'MILHOS'], maca:['MAÇÃ', 'MAÇÃS', 1], ovo:['OVO', 'OVOS'],
  morango:['MORANGO', 'MORANGOS'], leite:['LEITE', 'LEITES'], pipoca:['PIPOCA', 'PIPOCAS', 1], suco:['SUCO', 'SUCOS'],
  iogurte:['IOGURTE', 'IOGURTES'], farinha:['FARINHA', 'FARINHAS', 1], cafe:['CAFÉ', 'CAFÉS'], chocolate:['CHOCOLATE', 'CHOCOLATES'],
  uva:['UVA', 'UVAS', 1], geleia:['GELEIA', 'GELEIAS', 1], queijo:['QUEIJO', 'QUEIJOS'], pao:['PÃO', 'PÃES'], bombom:['BOMBOM', 'BOMBONS'],
  mel:['POTE DE MEL', 'POTES DE MEL', 0, 'MEL'], peixe:['PEIXE', 'PEIXES']};
// nome curto (plaquinha e balão do cliente): MEL em vez de POTE DE MEL
const dShort = k => DWORD[k] && (DWORD[k][3] || DWORD[k][0]);
const dWord = l => DWORD[l.k][l.n === 1 ? 0 : 1];
// a criança já passou do 1º nível do desafio (palavras curtas): os clientes pedem por escrito
const readsWords = () => !!(G.edu && G.edu.v2 && G.edu.lvl >= 1);
// fala de uma linha: "duas bananas", "um milho" (gravadas com a Yasmin)
const dSay = l => (DWORD[l.k][2] ? ['uma', 'duas', 'três'] : ['um', 'dois', 'três'])[l.n - 1] + ' ' + dWord(l).toLocaleLowerCase('pt-BR');
let deliv = null, delivT = DELIV.first;
// volta o caminhão que estava esperando (salvo)
if(G.dv && G.dv.items) deliv = {phase:'wait', x:DELIV.park, items:G.dv.items, left:G.dv.left || DELIV.wait, read:!!G.dv.read};
let dirty = false, resetting = false;
function save(){
  if(resetting) return;
  // estoque das prateleiras, plantações e máquinas
  places.forEach(p => {
    if(!p.owned) return;
    if(p.kind === 'field' || p.kind === 'shelf') G.st[p.id] = p.stock;
    else if(p.kind === 'machine') G.st[p.id] = {in:p.in, out:p.out};
  });
  // clientes ainda comprando (fora da fila) não são guardados: o que está na cesta deles
  // volta para a prateleira (ou o depósito) no salvamento, para não sumir ao recarregar
  const back = {};
  customers.forEach(c => { if(c.state !== 'queue') (c.basket || []).forEach(it => { back[it] = (back[it] || 0) + 1; }); });
  for(const it in back){
    places.filter(p => p.owned && p.kind === 'shelf' && p.item === it).forEach(s => { while(back[it] > 0 && G.st[s.id] < MM.SHELF_MAX){ G.st[s.id]++; back[it]--; } });
    if(back[it] > 0 && owned('depot')) G.depot[it] = (G.depot[it] || 0) + back[it];
  }
  // o que estava na mão do Chico e da equipe volta para o depósito ou prateleira (para não sumir)
  // o que a equipe tem na mão é guardado junto (volta para as prateleiras/depósito ao abrir)
  workers.forEach(w => { w.data.carry = w.carry.slice(); });
  // as letras do chão e a fila do caixa (para recarregar a página sem perder o que se via)
  // caminhão da entrega esperando (volta ao recarregar)
  if(deliv && deliv.phase !== 'out') G.dv = {items:deliv.items, left:Math.round(deliv.left), read:deliv.read}; else delete G.dv;
  G.wl = wletters.map(L => [L.ch, +L.x.toFixed(2), +L.y.toFixed(2)]);
  G.qs = places.filter(p => p.owned && p.kind === 'register').flatMap(r => r.queue.filter(c => c.state === 'queue').map(c => ({r:r.id, look:c.look, shirt:c.shirt, b:c.basket.slice(), sp:c.sp})));
  Store.save(Object.assign({}, G, {carry:player.carry, playT:Math.round(G.playT)}));
  dirty = false;
}

// ============================================================
// mapa
// ============================================================
const places = MM.PLACES.map(p => Object.assign({}, p));
const byId = {}; places.forEach(p => byId[p.id] = p);
const owned = id => G.owned.includes(id);
// altura do personagem na tela (proporção igual à do desenho do elenco)
const sprH = (id, k) => (MM.CAST_H[id] || 150) * k;
// quem é o funcionário: o 1º caixa é o Cachorro, os outros a Coelha; Macaca colhe, Gato repõe, Capivara ajuda
function workerWho(w){
  const R2 = MM.ROLES[w.role], i = workers.filter(x => x.role === w.role).indexOf(w);
  return R2.who[Math.min(Math.max(i, 0), R2.who.length - 1)];
}
ART.loadSprites(MM.SPRITE_SRC);
// cenário (loja, plantações, chão): ao chegar, o chão guardado é refeito
ART.loadScenery(MM.SCENERY_SRC, () => { mapVer++; });
const built = k => places.filter(p => p.owned && p.kind === k);
// nível do mercado: investimento (lugares comprados + melhorias + equipe) e tamanho (lugares abertos)
function marketLevel(){
  const sum = a => a.reduce((x, y) => x + y, 0);
  const own = places.filter(p => p.owned);
  const invPlaces = sum(own.map(p => p.cost || 0));
  const invUpg = sum(MM.UPGRADES.map(u => sum(u.cost.slice(0, G.upg[u.id] || 0))));
  const invTeam = sum(Object.keys(MM.ROLES).map(k => sum(MM.ROLES[k].cost.slice(0, workers.filter(w => w.role === k).length))));
  const maxInv = sum(MM.PLACES.map(p => p.cost || 0)) + sum(MM.UPGRADES.map(u => sum(u.cost))) + sum(Object.values(MM.ROLES).map(r => sum(r.cost)));
  const start = MM.PLACES.filter(p => p.start).length, total = MM.PLACES.length;
  const inv = invPlaces + invUpg + invTeam;
  const fInv = Math.min(1, Math.sqrt(inv / maxInv)), fSize = Math.max(0, Math.min(1, (own.length - start) / (total - start)));
  const score = (fInv + fSize) / 2, N = MM.MARKET_LEVELS.length;
  const lv = Math.min(N, 1 + Math.floor(score * (N - 1) + 1e-6));
  const next = lv >= N ? 1 : (score * (N - 1)) % 1;
  return {lv, name:MM.MARKET_LEVELS[lv - 1], next, inv, invPlaces, invUpg, invTeam, maxInv, fInv, fSize, places:own.length, total,
    shelves:own.filter(p => p.kind === 'shelf').length, fields:own.filter(p => p.kind === 'field').length, machines:own.filter(p => p.kind === 'machine').length,
    zones:own.filter(p => p.kind === 'zone').length, team:workers.length, upg:sum(MM.UPGRADES.map(u => G.upg[u.id] || 0))};
}
MM.marketLevel = marketLevel;
function marketLevelHTML(){
  const L = marketLevel(), n = v => Math.round(v).toLocaleString('pt-BR'), pc = v => Math.round(v * 100) + '%';
  const stars = Array.from({length:MM.MARKET_LEVELS.length}, (_, i) => `<i class="${i < L.lv ? 'on' : ''}">★</i>`).join('');
  return `<div class="mm-mlevel">
    <div class="mm-mlv-top"><span class="mm-mlv-n"><small>Nível</small>${L.lv}</span><div><b>${L.name}</b><span class="mm-mlv-st">${stars}</span>
      ${L.lv < MM.MARKET_LEVELS.length ? `<span class="mm-pbar"><i style="width:${pc(L.next)}"></i></span><small>Próximo: ${MM.MARKET_LEVELS[L.lv]}</small>` : '<small>Nível máximo!</small>'}</div></div>
    <div class="mm-mlv-bars">
      <div><span>💰 Investimento</span><span class="mm-pbar"><i style="width:${pc(L.fInv)}"></i></span><small>💰 ${n(L.inv)} investidos · lugares ${n(L.invPlaces)} · melhorias ${n(L.invUpg)} · equipe ${n(L.invTeam)}</small></div>
      <div><span>🏪 Tamanho</span><span class="mm-pbar"><i style="width:${pc(L.fSize)}"></i></span><small>${L.places} de ${L.total} lugares · ${L.zones} áreas novas · ${L.shelves} prateleiras · ${L.fields} plantações · ${L.machines} máquinas · ${L.team} ajudantes · ${L.upg} melhorias</small></div>
    </div></div>`;
}
MM.marketLevelHTML = marketLevelHTML;
// subiu de nível: festa (o primeiro cálculo só guarda o nível, sem festa)
function checkMarketLevel(){
  const L = marketLevel();
  if(!G.mlv){ G.mlv = L.lv; return; }
  if(L.lv > G.mlv){ G.mlv = L.lv; dirty = true; pendingFx.push(() => celebrate('🏆', 'Mercado nível ' + L.lv + '!', L.name, 'big')); if(!currentPanel) runPendingFx(); }
}
// o Galpão dobra o que o depósito guarda
const depotMax = () => owned('galpao') ? MM.DEPOT_MAX * 2 : MM.DEPOT_MAX;
const depotEach = () => owned('galpao') ? MM.DEPOT_EACH * 2 : MM.DEPOT_EACH;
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
    if(!p.owned && p.paid === undefined) p.paid = G.paid[p.id] || 0;   // dinheiro já posto na placa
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
  // lados de trás da loja (norte e oeste) viram parede; os da frente continuam cerca baixa (para ver dentro)
  const fl = (x, y) => inMap(x, y) && floor[y][x];
  fenceSet.forEach(k => {
    const [x, y] = k.split(',').map(Number), sides = [];
    const n = fl(x, y + 1), w = fl(x + 1, y), post = !n && !w && fl(x + 1, y + 1) && !fl(x - 1, y) && !fl(x, y - 1);
    for(const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if(fenceSet.has((x + dx) + ',' + (y + dy))) sides.push([dx, dy]);
    if(n || w || post) fences.push({x, y, wall:true, n, w, post, win:(x * 3 + y * 5) % 4 === 1});
    else fences.push({x, y, sides:sides.filter(([dx, dy]) => { const f2 = fences.find(o => o.x === x + dx && o.y === y + dy); return !f2 || !f2.wall; })});
  });
  if(typeof PARK_ITEMS !== 'undefined' && places.some(p => p.owned && p.kind === 'park')) PARK_ITEMS.forEach(it => { for(let y = it.y; y < it.y + it.h; y++) for(let x = it.x; x < it.x + it.w; x++) blocked[y][x] = true; });
  places.filter(p => p.owned && p.kind === 'home' && G.house).forEach(p => { for(let y = p.y; y < p.y + p.h; y++) for(let x = p.x; x < p.x + p.w; x++) blocked[y][x] = true; });
  places.filter(p => p.owned && p.kind !== 'zone' && p.kind !== 'park' && p.kind !== 'home').forEach(p => { for(let y = p.y; y < p.y + p.h; y++) for(let x = p.x; x < p.x + p.w; x++) if(inMap(x, y)) blocked[y][x] = true; });
  decos.forEach(d => { if(d.solid) blocked[d.ty][d.tx] = true; });
  // jardim: pergolado do carro e os enfeites comprados (os lampiões não atrapalham)
  if(yardOn()){ const g = MM.GARAGE, C = MM.CARPARK; for(let y = g.y; y < g.y + g.d; y++) for(let x = g.x; x < g.x + g.w; x++) blocked[y][x] = true;
    if(G.car) for(let y = C.y; y < C.y + C.d; y++) for(let x = C.x; x < C.x + C.w; x++) blocked[y][x] = true;
    gardenParts().forEach(q => { if(!q.it.walk) for(let y = Math.floor(q.y); y < q.y + q.h; y++) for(let x = Math.floor(q.x); x < q.x + q.w; x++) if(inMap(x, y)) blocked[y][x] = true; }); }
  buildQueues();
  if(typeof mapVer !== 'undefined') mapVer++;
}
// enfeites (árvores, flores, pedras): sorteados uma vez, longe de tudo que pode ser construído
function makeDecor(){
  let seed = 7; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const busy = (x, y, m) => places.some(p => x > p.x - 1 - m && x < p.x + p.w + m && y > p.y - 1 - m && y < p.y + p.h + m) || (y >= 19 && y <= 26) || (x >= 8 && x <= 25 && y >= 3) || (x >= MM.YARD.x - 1 && y <= MM.YARD.y + MM.YARD.h) || y >= 31;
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
      if((blocked[ny][nx] || roadTile(nx, ny)) && ni !== goal) continue;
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
let customers = [], workers = [], wletters = [], floats = [], parts = [], flyers = [], flights = [];
let time = 0, spawnT = 3, letterT = 5, rainT = 200, saveT = 0, boothLatch = false, boothStill = 0, banner = null;
const mm = {
  speed: () => MM.upg.speed(G.upg.speed || 0),
  cap: () => MM.upg.cap(G.upg.cap || 0),
  prod: () => MM.upg.prod(G.upg.prod || 0) * (G.bonusT > 0 ? 2 : 1),
  mcap: () => MM.upg.mcap(G.upg.mcap || 0),
  // a Usina Turbo deixa todas as máquinas 60% mais rápidas
  mtime: () => MM.upg.mtime(G.upg.mcap || 0) / (G.bonusT > 0 ? 2 : 1) / (owned('turbo') ? 1.6 : 1),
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
// ---------- produtos voando em arco (colher, abastecer, comprar, pagar) ----------
// de/para: funções que dão a posição na tela do mundo (px) na hora; onLand: quando chega
const HPLAYER = () => G.hero === 'macaco' ? sprH('macaco', .4) : Math.max(62, sprH(G.hero, .52));
function stackTop(a, id, H, extra = 0){
  const [x, y] = P(a.x, a.y), s = Math.max(16, H * .27), step = s * .42;
  const n = (a.carry ? a.carry.length : 0) - (a.hide || 0) + extra;
  const [hx, hy] = ART.stackBase(id, x, y, H, a.dir || 1);
  return [hx, hy - n * step];
}
function placeTop(p, z){
  if(p.kind === 'shelf') return p.look === 'stall' ? P(p.x + .5, p.y + .6, z || 26) : P(p.x + 1, p.y + .55, z || 26);
  if(p.kind === 'machine') return P(p.x + 1, p.y + 1, z || 44);
  if(p.kind === 'field') return P(p.x + p.w / 2, p.y + p.h / 2, z || (p.look === 'tree' || p.look === 'appletree' ? 50 : p.look === 'hive' ? 40 : 22));
  return P(p.x + p.w / 2, p.y + p.h / 2, z || 30);
}
function fly(item, from, to, d, onLand, size = 22){
  if(flights.length > 60){ if(onLand) onLand(); return; }
  flights.push({item, from, to, t:0, d, onLand, size, a:from(), arc:rnd(26, 40)});
}
// o Chico pega um produto: ele voa do lugar até o topo da pilha
function flyToStack(a, id, H, item, fromXY){
  a.hide = (a.hide || 0) + 1;
  fly(item, () => fromXY, () => stackTop(a, id, H, 0), .26, () => { a.hide = Math.max(0, (a.hide || 0) - 1); a.squash = Math.max(a.squash || 0, .5); });
}
// e larga: do topo da pilha até o lugar
function flyFromStack(a, id, H, item, p, onLand){
  const from = stackTop(a, id, H, 1);
  if(p.kind === 'shelf') p.hideN = (p.hideN || 0) + 1;
  fly(item, () => from, () => placeTop(p), .24, () => { if(p.kind === 'shelf') p.hideN = Math.max(0, (p.hideN || 0) - 1); if(onLand) onLand(); });
  a.squash = Math.max(a.squash || 0, .35);
}
function say2(text){ if(typeof say === 'function') say(text); }
function showBanner(text, t = 2.4, kind){ banner = {text, t, kind}; }
// aviso que continua na tela enquanto a situação durar
function hint(text){ if(banner && banner.kind === 'hint' && banner.text === text) banner.t = .6; else if(!banner || banner.kind === 'hint' || banner.t < 1.4) showBanner(text, .6, 'hint'); }

// ============================================================
// placas de compra
// ============================================================
function padRect(p){ return p.pad ? {x:p.pad[0], y:p.pad[1], w:1, h:1} : {x:p.x, y:p.y, w:p.w, h:p.h}; }
// prévia do próximo passo: placa cinza (ainda não dá para comprar) com o que falta antes.
// Aparece quando o que falta já está à venda (ou é o passo logo depois); nunca para coisas de uma área ainda fechada.
function padPreview(p){
  if(p.owned || p.cost === undefined || padVisible(p)) return null;
  const miss = (p.req || []).filter(id => !owned(id));
  if(miss.some(id => byId[id].kind === 'zone')) return null;
  const near = id => padVisible(byId[id]) || (byId[id].req || []).every(r => owned(r) || padVisible(byId[r]));
  return miss.every(near) ? miss.map(id => byId[id].name).join(' e ') : null;
}
function padVisible(p){ return !p.owned && p.cost !== undefined && (p.req || []).every(owned); }
function buildPlace(p){
  if(!G.owned.includes(p.id)) G.owned.push(p.id);
  delete G.paid[p.id];
  p.owned = true; p.paid = 0; p.bornT = time;
  if(p.kind === 'field') p.stock = Math.ceil(p.max / 2);
  if(p.kind === 'shelf') p.stock = 0;
  buildMap();
  // quem estava em cima da placa sai do caminho
  [player, ...workers, ...customers].forEach(a => { if(isBlocked(a.x | 0, a.y | 0)){ const b = nearestBeside(p, a.x, a.y); a.x = b[0]; a.y = b[1]; if(a === player || !a.goal) a.path = null; } });
  repathAll();
  const c = {x:p.x + p.w / 2, y:p.y + p.h / 2};
  confettiAt(c.x, c.y, 40); puff(c.x, c.y, 16);
  sfx('buy'); player.act = 'cheer'; player.actT = .9;
  if(p.kind === 'zone'){ celebrate('🏪', 'O mercado cresceu!', p.name, 'big'); camFocus = {x:p.x + p.w / 2, y:p.y + p.h / 2, t:4.8}; }
  else if(p.kind === 'machine' || p.kind === 'register') celebrate(p.kind === 'register' ? '🧾' : `<img src="${ART.iconURL(p.item)}" alt="">`, p.kind === 'register' ? 'Caixa novo!' : 'Máquina nova!', p.name);
  else showBanner(`🎉 Novo: ${p.name}!`, 2.6, 'good');
  // área nova ganha letras para pegar
  if(p.kind === 'zone' || p.kind === 'field') for(let i = 0; i < 2; i++) spawnLetter(null, p);
  emit('unlock:' + p.id); emit('unlock');
  paintHud(); dirty = true;
}
function updatePads(dt){
  let on = null;
  places.forEach(p => {
    if(!p.owned && p.cost !== undefined && !padVisible(p)){
      const need = padPreview(p), r = padRect(p);
      if(need && player.x > r.x && player.x < r.x + r.w && player.y > r.y && player.y < r.y + r.h) offer = {kind:'lock', p, need};
    }
    if(!padVisible(p)) return;
    const r = padRect(p);
    const inside = player.x > r.x && player.x < r.x + r.w && player.y > r.y && player.y < r.y + r.h;
    p.paid = p.paid || 0;
    if(!inside){ p.padIn = false; p.go = false; return; }
    on = p;
    if(!p.padIn){ p.padIn = true; p.go = false; if((p.gems || 0) > G.gems) showBanner(`Precisa de 💎 ${p.gems}: forme palavras no Desafio das Palavras (barraca ABC)!`, 3); }
    if((p.gems || 0) > G.gems) return;
    const left = p.cost - p.paid;
    if(left <= 0) return;
    if(!p.go || G.money <= 0){ offer = {kind:'pad', p, left}; return; }
    const rate = Math.max(30, p.cost * 1.1);
    const take = Math.min(left, G.money, Math.max(1, Math.round(rate * dt)));
    G.money -= take; p.paid += take; G.paid[p.id] = p.paid;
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
  if((typeof MMEdu !== "undefined") && MMEdu.onEvent) MMEdu.onEvent(ev, n);
  dailyEv(ev, n);
  if(!m){ freeEv(ev, n); return; }
  if(m.abs) return;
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
    // sem aviso na tela: o prêmio voa para a barra de cima (2026-12-08)
    flyTo(player.x, player.y, 'money', 'money', 5); if(m.r.g) flyTo(player.x, player.y, 'gems', 'gem', m.r.g);
    G.mis.i++; G.mis.c = 0; dirty = true;
    turmaMission();
    paintHud();
    checkMission();
  }
  paintMission();
}

// ---------- ao abrir: devolve as letras do chão e a fila do caixa que estavam lá ----------
function restoreLive(){
  (Array.isArray(G.wl) ? G.wl : []).slice(0, 8).forEach(a => {
    if(!Array.isArray(a) || typeof a[0] !== 'string' || !inMap(a[1] | 0, a[2] | 0) || isBlocked(a[1] | 0, a[2] | 0)) return;
    wletters.push({ch:a[0], x:a[1], y:a[2], ph:Math.random() * 6, pop:1, t:0});
  });
  (Array.isArray(G.qs) ? G.qs : []).slice(0, 12).forEach(q => {
    const r = byId[q && q.r];
    if(!r || !r.owned || r.kind !== 'register' || !Array.isArray(q.b)) return;
    const basket = q.b.filter(k => MM.PRODUCTS[k] && MM.PRODUCTS[k].p);
    if(!basket.length) return;
    const [qx, qy] = queueSpot(r, r.queue.length);
    const c = {x:qx, y:qy, look:custLooks().includes(q.look) ? q.look : pick(custLooks()), shirt:q.shirt | 0,
      list:[], li:0, state:'queue', path:[], wait:0, basket, t:Math.random() * 5, dir:1, sp:q.sp || 2.1, mood:null, moodT:0, paid:0, qi:r.queue.length, reg:r};
    r.queue.push(c); customers.push(c);
  });
}

// ---------- modo livre: depois da missão 24, objetivos que se repetem (cada rodada um pouco maior) ----------
function freeGoal(){
  if(G.mis.i < MM.MISSIONS.length) return null;
  if(!G.free || typeof G.free.i !== 'number'){
    const r = G.freeN || 0, d = MM.FREE[r % MM.FREE.length], k = 1 + .25 * Math.floor(r / MM.FREE.length);
    const n = Math.round(d.n * k);
    G.free = {i:r % MM.FREE.length, t:d.t.replace('{n}', n.toLocaleString('pt-BR')), n, c:0, r:{m:Math.round((d.r.m || 0) * k), g:d.r.g || 0}};
    dirty = true;
  }
  return G.free;
}
function freeEv(ev, n){
  const f = freeGoal(); if(!f || !n) return;
  const d = MM.FREE[f.i];
  if(!(ev === d.ev || (d.any && ev.startsWith(d.ev + ':')))) return;
  f.c += n; dirty = true;
  if(f.c >= f.n){
    G.money += f.r.m; G.gems += f.r.g;
    sfx('win'); confettiAt(player.x, player.y, 24);
    pendingFx.push(() => flyTo(player.x, player.y, 'money', 'money', 5));
    G.freeN = (G.freeN || 0) + 1; G.free = null; freeGoal();
    paintHud();
  }
  paintMission();
}

// ---------- sujeirinha no chão: o Chico limpa ao passar por cima (+💰1) ----------
let dirts = [], dirtT = 25;
function updateDirt(dt){
  if((dirtT -= dt) <= 0){
    dirtT = rnd(22, 38);
    if(dirts.length < 3 && G.mis.i >= 2){
      for(let i = 0; i < 30; i++){
        const x = Math.floor(rnd(0, MM.GW)), y = Math.floor(rnd(0, MM.GH));
        if(!inMap(x, y) || !floor[y][x] || isBlocked(x, y)) continue;
        if(places.some(p => p.owned && p.kind === 'register' && ((p.cashier[0] === x && p.cashier[1] === y) || (p.pay[0] === x && p.pay[1] === y)))) continue;
        if(places.some(p => padVisible(p) && rectDist(padRect(p), x + .5, y + .5) < .3)) continue;
        if(dirts.some(d => Math.abs(d.x - x - .5) + Math.abs(d.y - y - .5) < 2)) continue;
        dirts.push({x:x + rnd(.3, .7), y:y + rnd(.3, .7), v:rnd(0, 2)});
        break;
      }
    }
  }
  for(let i = dirts.length - 1; i >= 0; i--){
    const d = dirts[i];
    if(Math.hypot(d.x - player.x, d.y - player.y) < .55){
      dirts.splice(i, 1);
      G.money += 1; G.stats.earned += 1; G.stats.cleaned = (G.stats.cleaned || 0) + 1; emit('earn', 1);
      sfx('pick'); puff(d.x, d.y, 10, '#E8D3A8'); floatText(d.x, d.y, '✨ +💰1', '#15803D', 50);
      dirty = true; paintHud();
    }
  }
}

// ---------- Turma do site: moedas da loja e estrelas do jogo (sem mexer nas 💰/💎 do jogo) ----------
const TURMA_COINS = 5;                       // moedas da Turma por missão cumprida
const TURMA_STARS = [8, 16, 24];             // estrela 1, 2 e 3: ao cumprir a missão 8, 16 e 24
function turmaStars(){
  if(typeof starsAll !== 'function') return 0;
  const all = starsAll(), s = all[PAGE_ID] = all[PAGE_ID] || {got:{}};
  s.got = s.got || {}; s.total = TURMA_STARS.length;
  let nova = 0;
  TURMA_STARS.forEach(n => { if(G.mis.i >= n && !s.got['m' + n]){ s.got['m' + n] = true; nova++; } });
  starsSave(all);
  return nova;
}
function turmaMission(){
  if(window.Turma) Turma.addCoins(TURMA_COINS);
  if(turmaStars()) setTimeout(() => showBanner(`⭐ Estrela nova do Mercado! Veja na página dos jogos.`, 3, 'good'), 3000);
}
turmaStars();   // quem já tinha cumprido missões antes ganha as estrelas agora

// ---------- missões diárias (à parte das 24; renovam todo dia) ----------
const dayKey = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
function dailyRenew(){
  const k = dayKey();
  if(G.daily && G.daily.day === k && Array.isArray(G.daily.list)) return false;
  const tier = Math.min(3, G.mis.i / 6 | 0);
  let seed = [...k].reduce((a, ch) => a * 31 + ch.charCodeAt(0) | 0, 7);
  const items = places.filter(p => p.owned && p.kind === 'shelf' && MM.PRODUCTS[p.item] && MM.PRODUCTS[p.item].p).map(p => p.item);
  const item = items.length ? items[Math.abs(seed) % items.length] : 'banana';
  G.daily = {day:k, all:false, list:MM.DAILY.map((d, i) => {
    const n = d.n[tier], name = (MM.PLURAL && MM.PLURAL[item]) || MM.PRODUCTS[item].n.toLowerCase();
    return {i, t:d.t.replace('{n}', n).replace('{item}', name), ev:d.ev ? d.ev.replace('{item}', item) : null, n, c:0, r:d.r[tier], done:false};
  })};
  dirty = true;
  return true;
}
function dailyEv(ev, n){
  if(!G.daily || !n) return;
  G.daily.list.forEach(q => {
    if(q.done) return;
    const d = MM.DAILY[q.i];
    const hit = d.evs ? d.evs.includes(ev) : d.any ? (ev === q.ev || ev.startsWith(q.ev + ':')) : ev === q.ev;
    if(!hit) return;
    q.c = Math.min(q.n, q.c + n); dirty = true;
    if(q.c >= q.n){
      q.done = true;
      G.money += q.r.m || 0; G.gems += q.r.g || 0;
      sfx('win'); confettiAt(player.x, player.y, 20);
      pendingFx.push(() => { flyTo(player.x, player.y, 'money', 'money', 4); if(q.r.g) flyTo(player.x, player.y, 'gems', 'gem', q.r.g); });
      if(!G.daily.all && G.daily.list.every(x => x.done)){ G.daily.all = true; G.gems += MM.DAILY_ALL.g; }
      paintHud();
    }
  });
  paintDailyDot();
}
function paintDailyDot(){
  const left = G.daily ? G.daily.list.filter(q => !q.done).length : 0;
  document.querySelectorAll('.mm-hb[data-open=mis]').forEach(b => { b.dataset.daily = left ? left : ''; });
}
function dailyHTML(){
  if(!G.daily) return '';
  const done = G.daily.list.filter(q => q.done).length;
  return `<div class="mm-daily"><div class="mm-daily-h"><b>📅 Diárias de hoje</b><span>${done}/5 · renovam amanhã</span></div>` + G.daily.list.map(q =>
    `<div class="mm-drow${q.done ? ' done' : ''}"><span>${q.done ? '✅' : '⭐'}</span><div><b>${q.t}</b>${q.done ? '' : `<span class="mm-pbar"><i style="width:${q.c / q.n * 100}%"></i></span>`}</div><small>💰${q.r.m || 0}${q.r.g ? ' 💎' + q.r.g : ''}</small></div>`).join('') +
    `<p class="mm-daily-all">${G.daily.all ? '🌟 Você fez as 5 de hoje!' : `Faça as 5 e ganhe +💎${MM.DAILY_ALL.g} extra`}</p></div>`;
}

// ============================================================
// letras pelo mercado
// ============================================================
function letterWeights(){
  const need = (typeof MMEdu !== "undefined") ? MMEdu.neededLetters() : '';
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
  if(!spot && parkOwned() && Math.random() < .2) spot = freeTileNear(15.5, 28.5, 1.5, 4);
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
  if(rainT <= 0){ rainT = rnd(220, 300); for(let i = 0; i < 5; i++) spawnLetter(); }
  for(let i = wletters.length - 1; i >= 0; i--){
    const L = wletters[i];
    // ímã: perto do Chico a letra vem voando até ele
    const dl = Math.hypot(L.x - player.x, L.y - player.y);
    if(dl < 1.7 && state === 'play'){ L.mag = Math.min(1, (L.mag || 0) + dt * 3); const v = (2 + L.mag * 7) * dt; L.x += (player.x - L.x) / dl * Math.min(v, dl); L.y += (player.y - L.y) / dl * Math.min(v, dl); }
    if(Math.hypot(L.x - player.x, L.y - player.y) < .45){
      wletters.splice(i, 1);
      G.letters[L.ch] = (G.letters[L.ch] || 0) + 1;
      G.stats.letters++;
      if((typeof MMEdu !== "undefined")) MMEdu.onLetter(L.ch);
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
// ============================================================
// do outro lado da rua: faixa de pedestre com semáforo, carrinhos e a pracinha
// O Tio Tatá só atravessa pela faixa e com o bonequinho verde aceso.
// ============================================================
// faixas de pedestre: a da loja (colunas 19 e 20) e a das plantações, que leva ao Bairro das Fábricas (colunas 7 e 8)
const CROSSES = [{x0:19, x1:21}, {x0:7, x1:9}];
const CROSS = CROSSES[0];
const crossAt = x => CROSSES.find(c => x > c.x0 + .22 && x < c.x1 - .22);
const carOn = cw => !!cw && traffic.cars.some(c => c.x < cw.x1 && c.x + 1.5 > cw.x0);
// pode atravessar agora por essa faixa? (sinal verde e nenhum carro em cima)
const crossOpen = x => traffic.phase === 'walk' && !carOn(crossAt(x));
const LIGHT = {cars:8, walk:7};                // segundos de cada sinal
const traffic = {phase:'cars', t:LIGHT.cars, cars:[], spawnT:2};
const inRoadY = y => y > MM.ROAD_Y - .22 && y < MM.ROAD_Y + 2.22;
const onCross = x => !!crossAt(x);
const roadTile = (x, y) => (y === MM.ROAD_Y || y === MM.ROAD_Y + 1) && !CROSSES.some(c => x >= c.x0 && x < c.x1);
// pode estar nesse ponto? (fora da faixa a rua é proibida; na faixa só entra com o sinal verde)
function roadOK(x, y){
  if(!inRoadY(y)) return true;
  if(!onCross(x)) return false;
  // só entra com o verde e sem carro passando em cima da faixa
  return inRoadY(player.y) || crossOpen(x);
}
function freeP(x, y){ return free(x, y) && roadOK(x, y); }
// a pracinha (comprada): brinquedos com o lugar que ocupam no chão
const PARK_ITEMS = [
  {k:'fonte', x:15, y:28, w:2, h:2},
  {k:'balanco', x:12, y:27, w:2, h:1},
  {k:'escorregador', x:18, y:27, w:1, h:1},
  {k:'banco', x:12, y:30, w:1, h:1},
  {k:'banco', x:18, y:30, w:1, h:1},
];
const parkOwned = () => !!(byId.praca && byId.praca.owned);
// caminho de pedra da faixa até a fonte
function parkPath(x, y){
  if(!parkOwned()) return false;
  if(x >= CROSS.x0 && x < CROSS.x1 && y === MM.ROAD_Y + 3) return true;
  return x >= 14 && x <= 17 && y >= 27 && y <= 30 && !(x >= 15 && x <= 16 && y >= 28 && y <= 29);
}
let parkKids = [];
function updateParkKids(dt){
  if(!parkOwned()){ parkKids = []; return; }
  if(!parkKids.length) for(let i = 0; i < 3; i++) parkKids.push({look:custLooks()[(i * 3 + 1) % custLooks().length], x:13 + i * 2.2, y:28.5 + (i % 2), t:Math.random() * 5, dir:1, wait:rnd(1, 3), path:null, sp:1.4, seed:i});
  parkKids.forEach(k => {
    k.t += dt; k.walk = false;
    if(k.path && k.path.length){ stepAgent(k, dt, k.sp); return; }
    if((k.wait -= dt) > 0){ k.happy = Math.sin(k.t * 2 + k.seed) > .6; return; }
    k.wait = rnd(2, 5); k.happy = false;
    for(let n = 0; n < 8; n++){
      const x = 11 + Math.floor(Math.random() * 9), y = 27 + Math.floor(Math.random() * 4);
      if(!isBlocked(x, y)){ goTo(k, x + .5, y + .5); break; }
    }
  });
}
function updateTraffic(dt){
  traffic.t -= dt;
  if(traffic.t <= 0){ traffic.phase = traffic.phase === 'cars' ? 'walk' : 'cars'; traffic.t = LIGHT[traffic.phase]; }
  // carrinhos: uma faixa só, da esquerda para a direita
  if((traffic.spawnT -= dt) <= 0){
    traffic.spawnT = rnd(2.5, 6);
    const last = traffic.cars[traffic.cars.length - 1];
    if(!last || last.x > -1) traffic.cars.push({x:-5, col:pick(['#E8343F', '#2F7DE1', '#22A447', '#F59E0B', '#9225B8', '#0EA5E9']), sp:rnd(3.2, 4), v:0, kind:Math.random() < .5 ? 'a' : 'b'});
  }
  const L = 1.5;
  // alguém (Tio Tatá ou equipe) em cima de uma faixa
  const onIt = cw => [player, ...workers].some(a => inRoadY(a.y) && a.x > cw.x0 - .5 && a.x < cw.x1 + .5);
  traffic.cars.forEach((c, i) => {
    let limit = Infinity;
    const ahead = traffic.cars[i - 1];
    if(ahead) limit = ahead.x - L - .45;
    // parar antes da próxima faixa: sinal de pedestre aberto ou alguém atravessando
    const cw = CROSSES.filter(k => c.x + L <= k.x0 - .3).sort((a, b) => a.x0 - b.x0)[0];
    if(cw && (traffic.phase === 'walk' || onIt(cw))) limit = Math.min(limit, cw.x0 - .35 - L);
    const want = Math.min(c.sp, Math.max(0, (limit - c.x) * 3));
    c.v += (want - c.v) * Math.min(1, dt * 4);
    c.x = Math.min(c.x + c.v * dt, limit === Infinity ? 1e9 : Math.max(c.x, limit));
  });
  traffic.cars = traffic.cars.filter(c => c.x < MM.GW + 6);
}
// toque simples num lugar: o Chico vai andando até lá pelo caminho livre
function tapTo(px, py){
  const X = (px - W / 2) / scale + cam.x, Y = (py - H / 2) / scale + cam.y;
  let x = (X / ART.HW + Y / ART.HH) / 2, y = (Y / ART.HH - X / ART.HW) / 2;
  x = clamp(x, .5, MM.GW - .5); y = clamp(y, .5, MM.GH - .5);
  // tocou no desenho de uma coisa alta (máquina, prateleira, loja...) que fica acima do chão: vai até ela
  const hit = tappedPlace(X, Y);
  // tocou no caminhão (ou no bilhete em cima dele): perto abre o bilhete; longe vai até a calçada dele e abre ao chegar
  player.toDeliv = false;
  if(tappedTruck(X, Y)){
    player.toShop = null; player.toBooth = false; player.tapField = null;
    if(delivNear()){ player.walk = null; openDeliv(); return; }
    const tx = clamp(player.x, deliv.x + .2, deliv.x + DELIV.len - .2), ty = DELIV.y - 1.1;
    const path = findPath(player.x, player.y, tx, ty);
    if(path && path.length){ path[path.length - 1] = [tx, ty]; player.walk = path; player.walkTo = [tx, ty]; player.walkStuck = 0; player.toDeliv = true; }
    return;
  }
  // tocou numa loja ou na barraca ABC: se já está do lado, abre na hora; senão vai até o lado dela e abre ao chegar
  const want = hit && (hit.kind === 'shop' || hit.kind === 'booth') ? hit : places.find(p => p.owned && (p.kind === 'shop' || p.kind === 'booth') && rectDist(p, x, y) < .6) || null;
  if(want && rectDist(want, player.x, player.y) < 1.1){
    player.walk = null; player.toShop = null; player.toBooth = false; player.tapField = null;
    if(want.kind === 'shop') openShop(want); else openPanel('edu');
    return;
  }
  if(want){ const t = nearestBeside(want, player.x, player.y); x = t[0]; y = t[1]; }
  else if(hit && rectDist(hit, x, y) > .6){ const t = nearestBeside(hit, player.x, player.y); x = t[0]; y = t[1]; }
  // tocou na rua fora da faixa: vai até a calçada mais perto
  if(inRoadY(y) && !onCross(x)) y = y < MM.ROAD_Y + 1 ? MM.ROAD_Y - .5 : MM.ROAD_Y + 2.5;
  const path = findPath(player.x, player.y, x, y);
  if(!path || !path.length){ player.walk = null; return; }
  if(!isBlocked(x | 0, y | 0)) path[path.length - 1] = [x, y];
  player.walk = path; player.walkTo = [x, y]; player.walkStuck = 0; player.toBooth = false;
  player.toShop = want && want.kind === 'shop' ? want : null;
  if(want && want.kind === 'booth') player.toBooth = true;
  // tocou numa plantação: no caminho até ela, ele não colhe das outras (não enche a mão de banana indo ao milho)
  player.tapField = places.find(p => p.owned && p.kind === 'field' && rectDist(p, x, y) < .6) || treeAt(X, Y);
  // tocou na copa de uma árvore (que fica bem acima do chão): vai até a árvore
  if(player.tapField && rectDist(player.tapField, x, y) >= .6){ const f = player.tapField, p2 = findPath(player.x, player.y, f.x + f.w / 2, f.y + f.h / 2); if(p2 && p2.length){ player.walk = p2; player.walkTo = [f.x + f.w / 2, f.y + f.h / 2]; } }
}
// o desenho do caminhão parado (e o bilhete em cima dele) está no ponto tocado?
function tappedTruck(X, Y){
  if(!deliv || deliv.phase !== 'wait') return false;
  const [cx, cy] = P(deliv.x + DELIV.len / 2, DELIV.y, 0), top = P(deliv.x + DELIV.len / 2, DELIV.y, 130)[1];
  return Math.abs(X - cx) < 62 && Y > top && Y < cy + 22;
}
// coisa construída cujo desenho está no ponto tocado da tela (o da frente ganha)
const TALL = {home:150, turbo:120, galpao:110, landmark:150, machine:150, shop:115, depot:115, booth:120, shelf:100, register:70, trash:45};
function tappedPlace(X, Y){
  let best = null, bb = -1e9;
  places.forEach(p => {
    const h = TALL[p.kind]; if(!p.owned || !h) return;
    const [cx] = P(p.x + p.w / 2, p.y + p.h / 2), [, by] = P(p.x + p.w, p.y + p.h), hw = (p.w + p.h) * ART.HW / 2 + 6;
    if(Math.abs(X - cx) < hw && Y < by + 4 && Y > by - h && by > bb){ bb = by; best = p; }
  });
  return best;
}
// árvore cujo desenho (tronco + copa) está no ponto tocado da tela
function treeAt(X, Y){
  let best = null, bd = 1e9;
  places.forEach(p => {
    if(!p.owned || p.kind !== 'field' || p.w > 1 || p.h > 1) return;
    const [sx, sy] = P(p.x + .5, p.y + .5), d = Math.hypot(X - sx, (Y - (sy - 55)) * .7);
    if(Math.abs(X - sx) < 38 && Y > sy - 115 && Y < sy + 8 && d < bd){ bd = d; best = p; }
  });
  return best;
}
function movePlayer(dt){
  let [sx, sy] = panelOpen() ? [0, 0] : inputVec();
  let [wx, wy] = screenToWorldDir(sx, sy);
  if(Math.hypot(sx, sy) > .1){ player.walk = null; player.tapField = null; player.toBooth = false; player.toShop = null; player.toDeliv = false; }
  else if(panelOpen()) player.walk = null;
  else if(player.walk){
    let n = player.walk[0];
    while(n && !isBlocked(n[0] | 0, n[1] | 0) && Math.hypot(n[0] - player.x, n[1] - player.y) < .12){ player.walk.shift(); n = player.walk[0]; }
    // tocou num objeto (bananeira, prateleira, caixa...): anda até encostar nele
    const solid = n && isBlocked(n[0] | 0, n[1] | 0);
    if(!n || (solid && (player.walk.length > 1 || Math.max(Math.abs(n[0] - player.x), Math.abs(n[1] - player.y)) < .85)) || player.walkStuck > .3) player.walk = null;
    else {
      const dx = n[0] - player.x, dy = n[1] - player.y, d = Math.hypot(dx, dy), k = Math.min(1, d / Math.max(1e-3, mm.speed() * dt));
      wx = dx / d * k; wy = dy / d * k; sx = (dx - dy) / d; sy = (dx + dy) / d * .5;
    }
  }
  const ox = player.x, oy = player.y;
  const sp = mm.speed();
  player.vx = wx * sp; player.vy = wy * sp;
  const nx = player.x + player.vx * dt, ny = player.y + player.vy * dt;
  const step = sp * dt;
  if(freeP(nx, player.y)) player.x = nx;
  else if(Math.abs(player.vy) < Math.abs(player.vx) * .5) slideCorner(nx, 'y', step);
  if(freeP(player.x, ny)) player.y = ny;
  else if(Math.abs(player.vx) < Math.abs(player.vy) * .5) slideCorner(ny, 'x', step);
  player.x = clamp(player.x, .3, MM.GW - .3); player.y = clamp(player.y, .3, MM.GH - .3);
  if(Math.abs(sx) > .1){ const nd = sx > 0 ? 1 : -1; if(nd !== player.dir) player.turnT = .16; player.dir = nd; }
  if(Math.hypot(sx, sy) > .1) player.back = sy < -.35;
  player.moving = Math.hypot(sx, sy) > .1;
  // esperando o sinal verde na beira da faixa: não desiste do caminho
  const atLight = player.walk && player.walk[0] && inRoadY(player.walk[0][1]) && !inRoadY(player.y) && traffic.phase !== 'walk';
  if(player.walk) player.walkStuck = !atLight && Math.hypot(player.x - ox, player.y - oy) < mm.speed() * dt * .2 ? player.walkStuck + dt : 0;
}
// esbarrou numa quina andando reto: se um pouquinho para o lado estiver livre, escorrega até lá
function slideCorner(target, ax, step){
  for(const off of [.12, .24, .36, .48, .6]) for(const sg of [1, -1]){
    const o = player[ax] + sg * off;
    const ok = ax === 'y' ? freeP(target, o) : freeP(o, target);
    const nxt = player[ax] + sg * Math.min(off, step);
    if(ok && (ax === 'y' ? freeP(player.x, nxt) : freeP(nxt, player.y))){ player[ax] = nxt; return; }
  }
}
// o Chico cobra quando está no tapete do caixa ou colado na registradora (frente, trás ou lado dele):
// só não vale o lado do cliente
function atCashier(r, x, y){
  if(Math.hypot(x - r.cashier[0] - .5, y - r.cashier[1] - .5) < 1) return true;
  const ux = r.cashier[0] - r.x, uy = r.cashier[1] - r.y;
  return rectDist(r, x, y) < .95 && (x - r.x - .5) * ux + (y - r.y - .5) * uy > -.1;
}
// ============================================================
// escreva a palavra: chegou perto de uma coisa (caixa, bananeira, vaca, um bicho...)
// e aparece o botão para escrever o nome dela tocando nas letras embaralhadas
// (só palavras com a voz gravada; cada uma aparece uma vez e volta depois de um tempo)
// ============================================================
const ESC = {
  register:{_:['CAIXA']},
  field:{banana:['BANANA', 'CACHO'], maca:['MAÇÃ'], ovo:['GALINHA', 'OVO'], morango:['MORANGO'], leite:['VACA', 'LEITE'], uva:['UVA']},
  shelf:{banana:['BANANA'], maca:['MAÇÃ'], ovo:['OVO'], pipoca:['PIPOCA'], suco:['SUCO'], leite:['LEITE'], morango:['MORANGO'], uva:['UVA']},
  machine:{pipoca:['PIPOCA'], suco:['SUCO']},
  bicho:{tartaruga:'TARTARUGA', pinguim:'PINGUIM', cachorro:'CACHORRO', gato:'GATO'},
};
const escT = () => G.esc || (G.esc = {});
// palavras com acento (MAÇÃ) só a partir do meio do jogo
const escOK = w => !(/[^A-Z]/.test(w) && G.mis.i < 6) && !(escT()[w] > G.playT) && G.playT >= (G.escNext || 0);
const escPrize = w => w.length * 5 + (/[^A-Z]/.test(w) ? 10 : 0);
let escShown = null, esc = null;
function escNear(near){
  let w = null, item = null;
  for(const p of near){ const t = ESC[p.kind], l = t && (t[p.item] || t._), x = l && l.find(escOK); if(x){ w = x; item = p.item; break; } }
  if(!w) for(const a of [...customers, ...workers]){
    const x = ESC.bicho[a.role ? workerWho(a) : a.look];
    if(x && escOK(x) && Math.hypot(a.x - player.x, a.y - player.y) < 1.3){ w = x; break; }
  }
  // passou perto e não quis escrever: essa palavra volta mais tarde
  if(escShown && escShown !== w){ escT()[escShown] = G.playT + 180; G.escNext = G.playT + 25; }
  escShown = w;
  if(w) offer = {kind:'esc', w, item};
}
function escArt(w, item, cls = 'mme-pic'){
  const b = typeof ALL_WORDS !== 'undefined' && ALL_WORDS.find(x => x.word === w);
  if(b && b.art) return `<img class="${cls}" src="${b.art}" alt="">`;
  if(item && MM.PRODUCTS[item]) return `<img class="${cls}" src="${ART.iconURL(item)}" alt="">`;
  return `<span class="${cls} mm-escemo">🧾</span>`;
}
function openEsc(o){
  escShown = null;
  const extra = 'ABCDEFGLMNOPRSTUV'.split('').filter(c => !o.w.includes(c));
  const letters = [...o.w.split(''), ...[0, 1].map(() => extra.splice(Math.floor(Math.random() * extra.length), 1)[0])];
  for(let i = letters.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [letters[i], letters[j]] = [letters[j], letters[i]]; }
  esc = {w:o.w, item:o.item, tray:letters.map(x => ({x, used:false})), placed:0, errs:0, glow:false, done:null};
  currentPanel = 'esc'; panel.classList.add('show', 'edu');
  renderPanel('esc');
  setTimeout(() => say2(o.w.toLowerCase()), 250);
}
function escHTML(){
  const e = esc;
  if(e.done){
    const letters = e.w.split('').map((x, i) => `<span style="animation-delay:${i * .08}s">${x}</span>`).join('');
    return `<div class="mme-body"><div class="mme-win"><div class="mme-confetti" aria-hidden="true">${'<i></i>'.repeat(14)}</div>
      <img class="mme-winchico" src="assets/images/mercadinho/tio-tata-festa.webp" alt=""><div class="mme-wintitle ribbon">Muito bem! 🎉</div>
      ${escArt(e.w, e.item, 'mme-winpic')}<div class="mme-winword ${e.w.length > 5 ? 'long' : ''}">${letters}</div><div class="mme-prize">${e.done}</div>
      <button class="mm-big mm-play" data-esc="ok">🛒 Voltar ao mercado</button></div></div>`;
  }
  const next = e.w[e.placed];
  const slots = e.w.split('').map((x, i) => `<span class="mme-slot ${i < e.placed ? 'on' : ''}">${i < e.placed ? x : ''}</span>`).join('');
  const tray = e.tray.map((t, k) => `<button class="mme-tile ${t.used ? 'used' : ''} ${e.glow && !t.used && t.x === next ? 'glow' : ''}" data-et="${k}" ${t.used ? 'disabled' : ''}>${t.x}</button>`).join('');
  return `<div class="mme-body"><div class="mme-q"><div class="mme-ask">Escreva <b>${e.w}</b> <small>(${e.w.length} letras · ganhe 💰 ${escPrize(e.w)})</small></div>
    ${escArt(e.w, e.item)}<div class="mme-slots ${e.w.length > 6 ? 'long' : ''}">${slots}</div><div class="mme-tray">${tray}</div>
    <div class="mme-hints"><button class="mme-hint" data-esc="say">🔊 Ouvir</button><button class="mme-hint" data-esc="tip">✨ Dica</button><button class="mme-hint" data-esc="out">🚪 Sair</button></div></div></div>`;
}
function escWire(){
  panelBody.querySelectorAll('[data-et]').forEach(b => b.addEventListener('click', () => escTap(+b.dataset.et, b)));
  panelBody.querySelectorAll('[data-esc]').forEach(b => b.addEventListener('click', () => {
    const k = b.dataset.esc;
    if(k === 'say') say2(esc.w.toLowerCase());
    else if(k === 'tip'){ esc.glow = true; renderPanel('esc'); }
    else closePanel();
  }));
}
function escTap(k, b){
  const e = esc, t = e.tray[k], next = e.w[e.placed];
  if(!t || t.used || e.done) return;
  if(t.x !== next){
    // errou: a letra treme e volta; depois de 2 erros a letra certa começa a brilhar
    b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); sfx('bad'); say2(t.x.toLowerCase());
    if(++e.errs >= 2 && !e.glow){ e.glow = true; setTimeout(() => { if(currentPanel === 'esc' && esc === e) renderPanel('esc'); }, 420); }
    return;
  }
  t.used = true; e.placed++; e.errs = 0; e.glow = false; sfx('pick');
  if(e.placed >= e.w.length){
    escT()[e.w] = G.playT + 300; G.escNext = G.playT + 20;
    e.done = reward({m:escPrize(e.w)});
    emit('word');
    sfx('win'); say2('muito bem ' + e.w.toLowerCase());
  }
  renderPanel('esc');
}
function act(kind, t = .25){ player.act = kind; player.actT = Math.max(player.actT, t); }
function shelfNeeds(type, carried){
  return places.some(s => s.owned && s.kind === 'shelf' && s.item === type && s.stock + carried < MM.SHELF_MAX)
    || places.some(m => m.owned && m.kind === 'machine' && MM.PRODUCTS[m.item].from === type && m.in + carried < mm.mcap());
}
function playerInteract(dt){
  player.cd -= dt;
  const cap = mm.cap();
  // o mais perto primeiro: entre o milharal e a bananeira, vale o que o Tio Tatá está mais perto
  const near = places.filter(p => p.owned && p.kind !== 'zone' && rectDist(p, player.x, player.y) < .75)
    .sort((a, b) => rectDist(a, player.x, player.y) - rectDist(b, player.x, player.y));
  // Alfabeto do Mercado: abre o painel ao chegar
  // (só abre quando o Chico para na barraquinha: passar perto não atrapalha)
  const atBooth = near.some(p => p.kind === 'booth');
  if(atBooth) offer = {kind:'booth'};
  // lojas do outro lado da rua: abrem quando a criança toca nelas (se ela tocou de longe, abre ao chegar)
  const shopNear = near.find(p => p.kind === 'shop');
  // (sem botão "Entrar": a loja só abre quando a criança toca nela)
  if(shopNear){ if(player.toShop === shopNear && state === 'play' && !panelOpen()){ player.toShop = null; player.walk = null; openShop(shopNear); } }
  // chegou à barraca pelo botão Palavras: abre o desafio
  if(atBooth && player.toBooth && state === 'play' && !panelOpen()){ player.toBooth = false; player.walk = null; openPanel('edu'); }
  else if(G.mis.i >= 1) escNear(near);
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
    const was = r.playerCashier;
    r.playerCashier = atCashier(r, player.x, player.y);
    if(r.playerCashier && !was && G.mis.i <= 3) showBanner(r.queue && r.queue.length ? '🧾 Você está no caixa! Os clientes pagam aqui.' : '🧾 Você está no caixa! Espere o cliente chegar.', 2.2, 'good');
  });
  // (sem o aviso de mãos cheias: a palavra CHEIO já aparece em cima da pilha)
  // (sem o aviso de prateleira cheia)
  if(player.cd > 0) return;
  // só pega e larga as coisas com o Tio Tatá parado (andando, passa reto)
  if(player.moving) return;
  for(const p of near){
    if(p.kind === 'field' && p.stock > 0 && player.carry.length < cap && (!player.tapField || player.tapField === p)){
      p.stock--; player.carry.push(p.item); player.cd = .14; act('harvest', .3);
      flyToStack(player, HERO(), HPLAYER(), p.item, placeTop(p));
      sfx('pick'); G.stats.harvested++; emit('harvest:' + p.item); dirty = true; return;
    }
    if(p.kind === 'shelf'){
      const i = player.carry.lastIndexOf(p.item);
      if(i >= 0 && p.stock < MM.SHELF_MAX){ player.carry.splice(i, 1); p.stock++; flyFromStack(player, HERO(), HPLAYER(), p.item, p); player.cd = .12; act('stock', .3); sfx('put'); emit('stock:' + p.item); dirty = true; return; }
    }
    if(p.kind === 'machine'){
      const ing = MM.PRODUCTS[p.item].from, i = player.carry.lastIndexOf(ing);
      if(i >= 0 && p.in < mm.mcap()){ player.carry.splice(i, 1); p.in++; flyFromStack(player, HERO(), HPLAYER(), ing, p); player.cd = .12; act('stock', .3); sfx('put'); dirty = true; return; }
      if(p.out > 0 && player.carry.length < cap){ p.out--; player.carry.push(p.item); flyToStack(player, HERO(), HPLAYER(), p.item, placeTop(p)); player.cd = .14; act('harvest', .3); sfx('pick'); dirty = true; return; }
    }
    if(p.kind === 'depot' && player.carry.length < cap){
      const types = Object.keys(G.depot).filter(k => G.depot[k] > 0 && shelfNeeds(k, player.carry.filter(c => c === k).length));
      if(types.length){ const k = types[0]; G.depot[k]--; player.carry.push(k); flyToStack(player, HERO(), HPLAYER(), k, placeTop(p)); player.cd = .14; act('harvest', .3); sfx('pick'); dirty = true; return; }
    }
    if(p.kind === 'trash' && player.carry.length){
      const it = player.carry.pop(); flyFromStack(player, HERO(), HPLAYER(), it, p, () => puff(p.x + .5, p.y + .5, 3, '#ddd')); player.cd = .1; sfx('put'); return;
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
  const c = {x:fromRight ? MM.GW - .3 : .3, y:MM.ROAD_Y - .5 + rnd(-.15, .15), look:pick(custLooks()), shirt:Math.floor(Math.random() * 8),
    list, li:0, state:'shop', path:null, wait:0, basket:[], t:Math.random() * 5, dir:1, sp:rnd(1.9, 2.4), mood:null, moodT:0, paid:0};
  customers.push(c);
  goShelf(c);
}
function goTo(a, x, y){
  a.goal = [x, y];
  const path = findPath(a.x, a.y, x, y);
  // sem caminho: não atravessa nada; fica esperando e tenta de novo daqui a pouco
  if(!path){ a.path = []; a.repath = .7; return; }
  a.repath = 0;
  a.path = path;
  if(a.path.length) a.path[a.path.length - 1] = [x, y];
  else a.path = [[x, y]];
}
// o mapa mudou (algo foi construído): quem está andando refaz a rota
function repathAll(){
  [...workers, ...customers].forEach(a => { if(a.goal && ((a.path && a.path.length) || a.repath > 0)) goTo(a, a.goal[0], a.goal[1]); });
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
  const r = regs.sort((a, b) => a.queue.length / (a.spots ? a.spots.length : 1) - b.queue.length / (b.spots ? b.spots.length : 1))[0];
  r.queue.push(c); c.reg = r; c.state = 'queue'; c.qi = -1;
}
// lugares da fila: começa onde o cliente paga e segue pelo chão livre da loja
// (sem passar por outro caixa, prateleira ou cerca); refeito quando o mapa muda
function buildQueues(){
  const regs = places.filter(p => p.owned && p.kind === 'register');
  const reservedT = new Set();
  regs.forEach(r => { reservedT.add(r.cashier.join(',')); reservedT.add(r.pay.join(',')); });
  places.filter(p => p.owned && p.kind === 'shelf').forEach(s => { for(let x = s.x; x < s.x + s.w; x++) reservedT.add(x + ',' + (s.y + 1)); });
  // a fila nunca para na frente das porteiras (o Chico passa por elas o tempo todo)
  doorNear.clear();
  MM.DOORS.forEach(([dx, dy]) => [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(([a, b]) => { const k = (dx + a) + ',' + (dy + b); doorNear.add(k); reservedT.add(k); }));
  const used = new Set();
  regs.forEach(r => {
    const tiles = [[r.pay[0], r.pay[1]]]; used.add(r.pay.join(','));
    let dir = [r.q[0], r.q[1]], [cx, cy] = r.pay;
    for(let k = 0; k < 9; k++){
      const opts = [dir, [0, 1], [0, -1], [-dir[0], -dir[1]]];
      let ok = null;
      for(const d of opts){
        const nx = cx + d[0], ny = cy + d[1], key = nx + ',' + ny;
        if(!inMap(nx, ny) || !floor[ny][nx] || blocked[ny][nx] || used.has(key) || reservedT.has(key)) continue;
        if(Math.hypot(nx - r.pay[0], ny - r.pay[1]) < Math.hypot(cx - r.pay[0], cy - r.pay[1])) continue; // não volta
        ok = d; break;
      }
      if(!ok) break;
      cx += ok[0]; cy += ok[1]; dir = ok; used.add(cx + ',' + cy); tiles.push([cx, cy]);
    }
    // pontos a cada 0,8 casa ao longo do caminho
    const pts = tiles.map(([x, y]) => [x + .5, y + .5]), spots = [pts[0]];
    let acc = 0;
    for(let i = 1; i < pts.length; i++){
      const [ax, ay] = pts[i - 1], [bx, by] = pts[i], L = Math.hypot(bx - ax, by - ay);
      let s0 = .8 - acc;
      while(s0 <= L + 1e-6){ spots.push([ax + (bx - ax) * s0 / L, ay + (by - ay) * s0 / L]); s0 += .8; }
      acc = L - (s0 - .8);
    }
    r.spots = spots;
    r.queue && r.queue.forEach(c => { c.qi = -2; });   // a fila mudou: cada um vai para o novo lugar
  });
}
const doorNear = new Set();
function queueSpot(r, i){
  const s = r.spots || [[r.pay[0] + .5, r.pay[1] + .5]];
  if(i < s.length) return s[i];
  const [x, y] = s[s.length - 1], k = i - s.length;   // fila cheia: espera em volta do último lugar
  const a = k * 2.4, rr = .35 + .12 * (k % 3), q = [x + Math.cos(a) * rr, y + Math.sin(a) * rr];
  return isBlocked(q[0] | 0, q[1] | 0) || doorNear.has((q[0] | 0) + ',' + (q[1] | 0)) ? [x, y] : q;
}
const PATIENCE = 30, PATIENCE_FROM = 3;   // segundos de espera no caixa · só depois da missão "Venda 5 bananas"
let patMsgT = 0;
function leave(c, mood){
  c.state = 'leave'; if(mood){ c.mood = mood; c.moodT = 2.2; }
  const ex = Math.random() < .5 ? [.4, MM.ROAD_Y - .5] : [MM.GW - .4, MM.ROAD_Y - .5];
  goTo(c, ex[0], ex[1]);
}
function stepAgent(a, dt, sp){
  if(a.repath > 0){ a.repath -= dt; if(a.repath <= 0 && a.goal) goTo(a, a.goal[0], a.goal[1]); return false; }
  if(!a.path || !a.path.length) return true;
  // a equipe também espera o bonequinho verde para entrar na faixa
  if(inRoadY(a.path[0][1]) && !inRoadY(a.y) && !crossOpen(a.path[0][0])){ a.vx = a.vy = 0; return false; }
  const [tx, ty] = a.path[0], dx = tx - a.x, dy = ty - a.y, d = Math.hypot(dx, dy);
  const step = sp * dt;
  if(d <= step){ a.x = tx; a.y = ty; a.path.shift(); }
  else { a.x += dx / d * step; a.y += dy / d * step; }
  a.vx = d > 0 ? dx / d * sp : 0; a.vy = d > 0 ? dy / d * sp : 0;
  const [sxv, syv] = [(dx - dy), (dx + dy)];
  if(Math.abs(sxv) > .01) a.dir = sxv > 0 ? 1 : -1;
  a.back = syv < -.2;
  a.walk = true;
  return !a.path.length;
}
// ============================================================
// entregas com bilhete: um caminhãozinho para na rua com um pedido escrito.
// A criança lê o bilhete (ou toca em Ouvir), junta os produtos e leva até o caminhão.
// ============================================================
function delivItems(){
  // só produtos que o mercado já vende (tem prateleira)
  const sell = [...new Set(places.filter(p => p.owned && p.kind === 'shelf').map(p => p.item))].filter(k => DWORD[k]);
  if(!sell.length) return null;
  const lines = Math.min(sell.length, G.mis.i < 12 ? (Math.random() < .5 ? 1 : 2) : Math.random() < .4 ? 3 : 2);
  const ks = sell.sort(() => Math.random() - .5).slice(0, lines), cap = mm.cap();
  let room = cap;
  const items = ks.map((k, i) => { const n = Math.max(1, Math.min(3, room - (ks.length - 1 - i), 1 + Math.floor(Math.random() * 3))); room -= n; return {k, n, got:0}; }).filter(l => l.n > 0);
  return items.length ? items : null;
}
function delivRect(){ return {x:deliv.x, y:DELIV.y - .4, w:DELIV.len, h:.8}; }
function delivNear(){ return deliv && deliv.phase === 'wait' && rectDist(delivRect(), player.x, player.y) < 1.15; }
function delivText(){ return deliv.items.map(dSay).join(' e '); }
function updateDelivery(dt){
  if(!deliv){
    if(G.mis.i < 6) return;
    delivT -= dt;
    if(delivT > 0) return;
    const items = delivItems();
    if(!items){ delivT = 30; return; }
    deliv = {phase:'in', x:-6, items, left:DELIV.wait, read:false};
    sfx('pick');
    return;
  }
  if(deliv.phase === 'in'){ deliv.x = Math.min(DELIV.park, deliv.x + dt * 5); if(deliv.x >= DELIV.park) deliv.phase = 'wait'; return; }
  if(deliv.phase === 'out'){ deliv.x += dt * 6; if(deliv.x > MM.GW + 6){ deliv = null; delete G.dv; delivT = rnd(...DELIV.every); dirty = true; } return; }
  // esperando: a paciência acaba e ele vai embora (sem castigo)
  deliv.left -= dt;
  if(deliv.left <= 0){ deliv.phase = 'out'; return; }
  if(!delivNear()) return;
  if(!offer) offer = {kind:'deliv'};
  if(player.toDeliv && state === 'play' && !panelOpen()){ player.toDeliv = false; player.walk = null; openDeliv(); return; }
  if(!deliv.read || player.cd > 0 || player.moving) return;
  const l = deliv.items.find(l => l.got < l.n && player.carry.includes(l.k));
  if(!l) return;
  player.carry.splice(player.carry.lastIndexOf(l.k), 1); l.got++;
  player.cd = .14; act('stock', .3); sfx('put'); dirty = true;
  const from = stackTop(player, HERO(), HPLAYER(), 1), to = P(deliv.x + DELIV.len / 2, DELIV.y, 34);
  fly(l.k, () => from, () => to, .26);
  player.squash = Math.max(player.squash || 0, .35);
  delivCheckDone();
}
function delivCheckDone(){
  if(deliv && deliv.phase === 'wait' && deliv.items.every(x => x.got >= x.n)){
    // pedido completo: dinheiro em dobro e letras de presente (as que faltam para a palavra do desafio)
    const v = deliv.items.reduce((s, x) => s + (MM.PRODUCTS[x.k].p || 10) * x.n, 0) * 2 + 15;
    G.money += v; G.stats.earned += v; emit('earn', v);
    flyTo(deliv.x + DELIV.len / 2, DELIV.y - .6, 'money', 'money', Math.min(8, 3 + (v / 20 | 0)));
    floatText(deliv.x + DELIV.len / 2, DELIV.y - .6, '+💰' + v, '#15803D', 70);
    for(let i = 0; i < 2; i++) spawnLetter(null, {x:deliv.x + .5, y:DELIV.y - 2.2, w:1, h:1});
    sfx('win'); confettiAt(deliv.x + DELIV.len / 2, DELIV.y - .6, 26); player.act = 'cheer'; player.actT = 1;
    deliv.phase = 'out'; delete G.dv; G.delivN = (G.delivN || 0) + 1;
    setTimeout(paintMoney, 450);
  }
}
// ---------- entregador (Robô): lê o bilhete do caminhão, busca os produtos e leva ----------
// fontes: depósito, plantação, máquina (pronto) e, por último, prateleira
function courierSource(k, w){
  const ok = p => p.owned && ((p.kind === 'depot' && (G.depot[k] || 0) > 0) || (p.kind === 'field' && p.item === k && p.stock > 0) || (p.kind === 'machine' && p.item === k && p.out > 0));
  let src = places.filter(ok).sort((a, b) => rectDist(a, w.x, w.y) - rectDist(b, w.x, w.y))[0];
  if(!src) src = places.filter(p => p.owned && p.kind === 'shelf' && p.item === k && p.stock > 0).sort((a, b) => rectDist(a, w.x, w.y) - rectDist(b, w.x, w.y))[0];
  return src || null;
}
function courierNeed(){
  if(!deliv || deliv.phase !== 'wait') return null;
  // o que falta e ninguém está trazendo
  const coming = {}; workers.forEach(o => { if(o.role === 'entregador') o.carry.forEach(k => coming[k] = (coming[k] || 0) + 1); if(o.role === 'entregador' && o.cjob) coming[o.cjob.k] = (coming[o.cjob.k] || 0) + o.cjob.n; });
  return deliv.items.map(l => ({k:l.k, n:l.n - l.got - (coming[l.k] || 0)})).filter(l => l.n > 0);
}
function courierWork(w, dt, sp){
  const truckSpot = () => [deliv.x + DELIV.len / 2 + rnd(-.4, .4), MM.ROAD_Y - .45];
  if(w.state === 'idle'){
    w.wait -= dt; if(w.wait > 0) return;
    const need = courierNeed();
    if(w.carry.length && deliv && deliv.phase === 'wait'){ const [tx, ty] = truckSpot(); goTo(w, tx, ty); w.state = 'cToTruck'; return; }
    if(w.carry.length){ if(owned('depot')) w.carry.forEach(k => { G.depot[k] = (G.depot[k] || 0) + 1; }); w.carry = []; dirty = true; }   // o caminhão foi embora: guarda no depósito
    if(!need || !need.length){ w.wait = 1; if(Math.random() < .25){ const s = freeTileNear(14, 20.5, .5, 2.5); if(s){ goTo(w, s[0], s[1]); w.state = 'stroll'; } } return; }
    deliv.read = true;   // o Robô leu o bilhete
    for(const l of need){ const src = courierSource(l.k, w); if(src){ w.cjob = {k:l.k, n:Math.min(l.n, mm.cap()), src}; const b = nearestBeside(src, w.x, w.y); goTo(w, b[0], b[1]); w.state = 'cToSrc'; return; } }
    w.wait = 1.5;   // nada disponível agora: espera
  }else if(w.state === 'stroll'){
    if(stepAgent(w, dt, sp * .6)){ w.state = 'idle'; w.wait = rnd(.5, 1.5); }
  }else if(w.state === 'cToSrc'){
    if(stepAgent(w, dt, sp)){ w.state = 'cLoad'; w.lt = 0; }
  }else if(w.state === 'cLoad'){
    const j = w.cjob; w.lt -= dt; w.mode = 'harvest';
    if(w.lt > 0) return;
    w.lt = .3 / MM.upg.wspeed(G.upg.wspeed || 0);
    const s = j.src, have = s.kind === 'depot' ? (G.depot[j.k] || 0) : s.kind === 'machine' ? s.out : s.stock;
    if(have > 0 && j.n > 0){
      if(s.kind === 'depot') G.depot[j.k]--; else if(s.kind === 'machine') s.out--; else s.stock--;
      j.n--; w.carry.push(j.k);
      const who = workerWho(w); flyToStack(w, who, sprH(who, .4), j.k, placeTop(s)); dirty = true;
    }else{
      w.mode = null; w.cjob = null;
      if(!w.carry.length){ w.state = 'idle'; w.wait = .5; return; }
      if(!deliv || deliv.phase !== 'wait'){ w.state = 'idle'; return; }
      const [tx, ty] = truckSpot(); goTo(w, tx, ty); w.state = 'cToTruck';
    }
  }else if(w.state === 'cToTruck'){
    if(stepAgent(w, dt, sp)){ w.state = 'cUnload'; w.lt = 0; }
  }else if(w.state === 'cUnload'){
    w.lt -= dt; w.mode = 'stock';
    if(w.lt > 0) return;
    w.lt = .25 / MM.upg.wspeed(G.upg.wspeed || 0);
    const l = deliv && deliv.phase === 'wait' && deliv.items.find(x => x.got < x.n && w.carry.includes(x.k));
    if(l){
      w.carry.splice(w.carry.lastIndexOf(l.k), 1); l.got++; sfx('put'); dirty = true;
      const who = workerWho(w), from = stackTop(w, who, sprH(who, .4), 1), to = P(deliv.x + DELIV.len / 2, DELIV.y, 34);
      fly(l.k, () => from, () => to, .26);
      delivCheckDone();
    }else{
      w.mode = null; w.state = 'idle'; w.wait = .3;
      if(!w.carry.length) workerTrip(w);
    }
  }
}
// bilhete (painel)
function delivHTML(){
  const lines = deliv.items.map(l => `<li class="${l.got >= l.n ? 'ok' : ''}"><b>${l.n}</b> ${dWord(l)}${l.got ? `<small>${Math.min(l.got, l.n)}/${l.n}</small>` : ''}</li>`).join('');
  return `<div class="mm-note"><div class="mm-notepaper"><p class="mm-notehi">Pedido</p><ul>${lines}</ul><p class="mm-notesig">Obrigado! 🚚</p></div>
    <button type="button" class="mm-big mm-alt mm-notesay">🔊 Ouvir</button>
    <button type="button" class="mm-big mm-play mm-noteok">✔️ Vou buscar!</button></div>`;
}
function openDeliv(){
  if(!deliv) return;
  deliv.read = true; dirty = true;
  currentPanel = 'deliv'; panel.classList.remove('edu'); panel.classList.add('show');
  panelTitle.textContent = '📝 Bilhete da entrega';
  panelBody.innerHTML = delivHTML();
  panelBody.querySelector('.mm-notesay').addEventListener('click', () => say(delivText(), undefined, true));
  panelBody.querySelector('.mm-noteok').addEventListener('click', closePanel);
}

function updateCustomers(dt){
  const sh = shelvesOwned().length;
  const maxC = Math.min(22, 3 + sh * 2);
  spawnT -= dt;
  if(spawnT <= 0){ spawnT = Math.max(1.4, 7 - sh * .55) * rnd(.7, 1.3); if(customers.length < maxC) spawnCustomer(); }
  for(let i = customers.length - 1; i >= 0; i--){
    const c = customers[i]; c.t += dt; c.walk = false; c.vx = c.vy = 0;
    if(c.moodT > 0){ c.moodT -= dt; if(c.moodT <= 0) c.mood = null; }
    if(c.state === 'toShelf'){
      if(stepAgent(c, dt, c.sp)){ c.state = 'shelf'; c.wait = 0; c.takeT = .4; c.back = true; }
    }else if(c.state === 'shelf'){
      const it = c.list[c.li], s = it.shelf;
      c.takeT -= dt;
      if(s.stock > 0){
        c.wait = 0;
        if(c.takeT <= 0){
          s.stock--; it.got++; c.basket.push(it.item); c.takeT = .45; sfx('pick'); dirty = true;
          c.bhide = (c.bhide || 0) + 1; c.squash = .4;
          const from = placeTop(s), H2 = sprH(c.look, .45);
          fly(it.item, () => from, () => { const [x, y] = P(c.x, c.y); return [x - c.dir * H2 * .14, y - H2 * .32]; }, .3, () => { c.bhide = Math.max(0, c.bhide - 1); }, 18);
        }
      }else c.wait += dt;
      if(it.got >= it.n || c.wait > 6){
        if(it.got < it.n && !it.got){ c.mood = 'sad'; c.moodT = 1.6; }
        c.li++; goShelf(c);
      }
    }else if(c.state === 'queue'){
      const r = c.reg, qi = r.queue.indexOf(c);
      if(qi !== c.qi){ c.qi = qi; const [qx, qy] = queueSpot(r, qi); if(Math.hypot(qx - c.x, qy - c.y) > 1.2) goTo(c, qx, qy); else c.path = [[qx, qy]]; }
      stepAgent(c, dt, c.sp);
      if(qi === 0 && !c.path.length && !(c.repath > 0)){ c.dir = 1; c.back = false; c.payWait = (c.payWait || 0) + dt; } else c.payWait = 0;
      // paciência: o 1º da fila espera um tempo; se ninguém atende, vai embora tristinho (sem perder nada)
      if(qi === 0 && c.payWait > 0 && !r.prog && G.mis.i >= PATIENCE_FROM) c.patT = (c.patT || 0) + dt;
      if(c.patT >= PATIENCE){
        r.queue.splice(qi, 1); c.reg = null; c.patT = 0; leave(c, 'sad');
        if(!banner && (patMsgT || 0) < time){ patMsgT = time + 20; showBanner('😟 Um cliente cansou de esperar no caixa. Vá cobrar no caixa!', 3); }
      }
    }else if(c.state === 'leave'){
      if(stepAgent(c, dt, c.sp * 1.1)){ customers.splice(i, 1); }
    }
  }
  // clientes não ficam um em cima do outro: empurrãozinho suave (sem entrar em nada)
  for(let a = 0; a < customers.length; a++) for(let b = a + 1; b < customers.length; b++){
    const A = customers[a], B = customers[b];
    if(A.state === 'queue' && B.state === 'queue') continue;
    const dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy);
    if(d >= .42 || d < 1e-4) continue;
    const push = (.42 - d) * Math.min(1, dt * 5) / 2, ux = dx / d * push, uy = dy / d * push;
    if(A.state !== 'queue' && !isBlocked((A.x - ux) | 0, (A.y - uy) | 0)){ A.x -= ux; A.y -= uy; }
    if(B.state !== 'queue' && !isBlocked((B.x + ux) | 0, (B.y + uy) | 0)){ B.x += ux; B.y += uy; }
  }
  // cobrança: o primeiro da fila, com alguém no caixa
  places.filter(p => p.owned && p.kind === 'register').forEach(r => {
    const c = r.queue[0];
    if(!c || c.path.length || c.repath > 0){ r.prog = 0; return; }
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
      // as compras passam para o caixa e as notas voam para a pilha de dinheiro
      c.basket.slice(0, 4).forEach((it, k) => { const from = P(c.x, c.y, 30); setTimeout(() => fly(it, () => from, () => P(r.x + .5, r.y + .5, 34), .22, null, 16), k * 60); });
      for(let k = 0; k < Math.min(4, 1 + (total / 12 | 0)); k++){ const from = P(c.x, c.y, 36); setTimeout(() => fly('dinheiro', () => from, () => P(r.x + .35, r.y + 1.2, 10), .3, () => sfx('coin'), 20), 200 + k * 70); }
      c.squash = .6;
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
// velocidade de quem trabalha (máximo ~4,5 quadradinhos/s com tudo no máximo; antes passava de 5,7)
function wSpeed(w){ return 2.4 * (1 + .1 * (G.upg.wspeed || 0)) * (1 + .06 * (w.data.lvl - 1)); }
function wCap(w){ return (MM.ROLES[w.role].cap || 3) + (w.data.lvl - 1); }
// quanto um destino ainda precisa (descontando o que outros já estão levando)
function incoming(dst, item){ return workers.reduce((s, w) => s + (w.job && w.job.dst === dst && w.job.item === item ? (w.carry.length || w.job.n) : 0), 0); }
function reserved(src, item){ return workers.reduce((s, w) => s + (w.job && w.job.src === src && w.job.item === item && !w.job.loaded ? w.job.n : 0), 0); }
function needOf(dst, item){
  if(dst.kind === 'shelf') return MM.SHELF_MAX - dst.stock - incoming(dst, item);
  if(dst.kind === 'machine') return mm.mcap() - dst.in - incoming(dst, item);
  if(dst.kind === 'depot'){ const tot = Object.values(G.depot).reduce((a, b) => a + b, 0); return Math.min(depotMax() - tot, depotEach() - (G.depot[item] || 0)) - incoming(dst, item); }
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
    w.t += dt; w.walk = false; w.vx = w.vy = 0;
    // o macaquinho passa perto e acorda quem está cochilando
    if(w.sleep){
      w.sleepT -= dt;
      if(Math.hypot(player.x - w.x, player.y - w.y) < 1.3 || w.sleepT <= 0){
        w.sleep = false; if(w.sleepT > 0){ sfx('wake'); floatText(w.x, w.y, 'Acordei! 💪', '#2563EB', 75); }
      }
      return;
    }
    const sp = wSpeed(w);
    if(w.role === 'entregador'){ courierWork(w, dt, sp); return; }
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
          const who = workerWho(w); flyToStack(w, who, sprH(who, .4), j.item, placeTop(j.src));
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
        const room = j.dst.kind === 'shelf' ? MM.SHELF_MAX - j.dst.stock : j.dst.kind === 'machine' ? mm.mcap() - j.dst.in : Math.min(depotMax() - Object.values(G.depot).reduce((a, b) => a + b, 0), depotEach() - (G.depot[j.item] || 0));
        if(w.carry.length && room > 0){
          const it2 = w.carry.pop(), who = workerWho(w);
          flyFromStack(w, who, sprH(who, .4), it2, j.dst);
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
// ---------- animação especial de prêmio (por cima do jogo) ----------
// celebrate(ícone, título, texto): raios girando, o prêmio pulando e estrelinhas
let celebQ = [], celebT = null;
function celebrate(icon, title, sub, kind){
  celebQ.push({icon, title, sub, kind});
  if(!celebT) nextCeleb();
}
function nextCeleb(){
  const el = $('mmCeleb'), o = celebQ.shift();
  if(!o){ celebT = null; el.classList.remove('show'); return; }
  el.className = 'mm-celeb show ' + (o.kind || '');
  el.querySelector('.mm-celeb-ic').innerHTML = o.icon;
  el.querySelector('.mm-celeb-t').textContent = o.title;
  el.querySelector('.mm-celeb-s').textContent = o.sub || '';
  sfx('win');
  celebT = setTimeout(nextCeleb, 2300);
}
$('mmCeleb').addEventListener('click', () => { clearTimeout(celebT); nextCeleb(); });
// prêmios ganhos com o painel aberto: as moedas voam quando ele fecha
let pendingFx = [];
function runPendingFx(){ const fx = pendingFx; pendingFx = []; fx.forEach(f => f()); }
function reward(r){
  const msg = [];
  if(r.m){ G.money += r.m; msg.push('+💰' + r.m); pendingFx.push(() => flyTo(player.x, player.y, 'money', 'money', Math.min(10, 3 + (r.m / 15 | 0)))); }
  if(r.g){ G.gems += r.g; msg.push('+💎' + r.g); pendingFx.push(() => flyTo(player.x, player.y, 'gems', 'gem', r.g)); }
  if(r.bonus){ G.bonusT = Math.max(G.bonusT, 0) + r.bonus; msg.push(`⚡ Produção x2 por ${r.bonus}s`); }
  if(r.special){
    const s = r.special;
    if(s === 'worker'){
      const role = ['agricultor', 'caixa', 'repositor', 'auxiliar'].find(k => !canHire(k));
      if(role && hire(role, true)){ msg.push(`${MM.ROLES[role].icon} ${MM.ROLES[role].name} grátis!`); pendingFx.push(() => celebrate(faceImg(MM.ROLES[role].who[0]), 'Novo funcionário!', MM.ROLES[role].whoName[0] + ' · ' + MM.ROLES[role].name, 'team')); }
      else { G.money += 150; msg.push('+💰150'); }
    }else if(s === 'hat'){
      const h = MM.HATS.find(x => !G.hats.includes(x.id));
      if(h){ G.hats.push(h.id); G.hat = h.id; msg.push(`🎁 Acessório novo: ${h.name}!`); pendingFx.push(() => celebrate(accImg(h.id), 'Acessório novo!', h.name + ' para o Tio Tatá', 'hat')); }
      else { G.gems += 2; msg.push('+💎2'); }
    }else if(s === 'unlock'){
      // abre de graça a próxima placa que estiver à mostra
      const p = places.filter(padVisible).sort((a, b) => a.cost - b.cost)[0];
      if(p && p.kind !== 'zone' && p.kind !== 'machine'){ buildPlace(p); msg.push(`🎁 ${p.name} de presente!`); pendingFx.push(() => celebrate('🎁', 'Presente!', p.name + ' de graça', 'gift')); }
      else { G.money += 200; msg.push('+💰200'); }
    }
  }
  pendingFx.push(() => { player.act = 'cheer'; player.actT = 1.4; confettiAt(player.x, player.y, 40); });
  if(!panelOpen()) runPendingFx();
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
function paintWord(){
  const el = $('mmWord'); if(!el || !(typeof MMEdu !== "undefined")) return;
  try{ MMEdu.neededLetters(); }catch(e){ return; }   // garante que existe um desafio (só depois do init)
  const ch = MMEdu.cur;
  // sem aviso do desafio na tela: a criança vai à barraca quando precisar de 💎 para comprar
  el.hidden = true; return;
  if(!ch){ el.hidden = true; return; }
  el.hidden = false;
  // errou a última palavra: espera a próxima
  const wl = MMEdu.waitLeft ? MMEdu.waitLeft() : 0;
  if(wl){ el.innerHTML = `<span class="mm-word-lbl">Desafio das Palavras</span><span class="mm-word-t">Nova palavra em <b>${wl}s</b></span>`; el.classList.remove('ready'); return; }
  if(ch.type === 'form'){
    const used = {}; let miss = 0;
    const tiles = ch.word.split('').map(x => { used[x] = (used[x] || 0) + 1; const ok = (G.letters[x] || 0) >= used[x]; if(!ok) miss++; return `<i class="${ok ? 'ok' : ''}">${ok ? x : '?'}</i>`; }).join('');
    el.innerHTML = `<span class="mm-word-lbl">${miss ? 'Procure as letras' : 'Pronta! Monte'}</span><span class="mm-word-t">${tiles}</span>`;
    el.classList.toggle('ready', !miss);
  }else{
    el.innerHTML = `<span class="mm-word-lbl">Desafio das Palavras</span><span class="mm-word-t"><b>${ch.type === 'syl' ? 'Sílabas' : ch.type === 'vocab' ? 'Leitura' : ch.type === 'vowel' ? 'Vogais' : 'Letras'}</b> pronto!</span>`;
    el.classList.add('ready');
  }
}
function paintHud(){
  checkMarketLevel();
  paintDailyDot();
  paintMoney();
  paintWord();
  hud.lets.textContent = Object.values(G.letters).reduce((a, b) => a + b, 0);
  paintMission();
  if(currentPanel) renderPanel(currentPanel);
}
// tutorial: o Chico explica cada passo das primeiras missões num balãozinho
const TUT = [
  'Bem-vindo ao seu mercadinho! Toque na bananeira (ou siga a seta verde) e colha as bananas. Mãos cheias? Leve à prateleira!',
  'Agora leve as bananas até a prateleira. É só chegar perto que eu abasteço!',
  'Os clientes pegam as frutas e vão ao caixa. Fique no tapete verde do caixa para cobrar!',
  'O dinheiro fica em cima do caixa. Passe perto para pegar as notas!',
  'Letras aparecem pelo mercado. Pegue as letras para formar palavras!',
  'Vá até a barraca ABC e forme uma palavra. Você ganha 💎 e moedas!',
  'O milho também vende! Colha no milharal e encha a outra prateleira.',
  'Pise numa placa com preço e toque em Construir para o mercado crescer!',
  'Toque no botão Equipe e contrate um ajudante para trabalhar com você! Os 💎 você ganha formando palavras na barraca ABC.',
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
  if(!m){
    const f = freeGoal();
    if(!f){ hud.misTxt.textContent = '🏆 Todas as missões cumpridas!'; hud.misBar.style.width = '100%'; return; }
    hud.misTxt.textContent = '🔁 ' + f.t + `  (${Math.min(f.c, f.n)}/${f.n})`; hud.misBar.style.width = Math.min(100, f.c / f.n * 100) + '%'; return;
  }
  const c = m.ev === 'staff' ? workers.length : G.mis.c;
  document.querySelectorAll('.mm-hb[data-open=team]').forEach(b => b.classList.toggle('hint', m.go === 'team'));
  hud.misTxt.textContent = m.t + (m.n > 1 ? `  (${Math.min(c, m.n)}/${m.n})` : '');
  hud.misBar.style.width = Math.min(100, c / m.n * 100) + '%';
}

let currentPanel = null;
const panel = $('mmPanel'), panelBody = $('mmPanelBody'), panelTitle = $('mmPanelTitle');
function panelOpen(){ return !!currentPanel; }
// o Desafio das Palavras só abre na barraca ABC: de outro lugar, o Tio Tatá vai andando até ela
function boothNear(){ return places.some(p => p.owned && p.kind === 'booth' && rectDist(p, player.x, player.y) < 1); }
function walkToBooth(){
  const b = places.find(p => p.owned && p.kind === 'booth'); if(!b) return;
  if(panelOpen()) closePanel();
  const path = findPath(player.x, player.y, b.x + .5, b.y + .5);
  if(!path || !path.length) return;
  player.walk = path; player.walkTo = [b.x + .5, b.y + .5]; player.walkStuck = 0; player.tapField = null; player.toBooth = true;
}
function openPanel(kind){
  if(placing){ placing = null; paintPlacing(); }
  if(kind === 'deco'){ openDeco(); return; }
  if(kind === 'edu' && !boothNear()){ walkToBooth(); return; }
  if(kind === 'edu'){ currentPanel = 'edu'; panel.classList.add('show', 'edu'); MMEdu.open(panelBody, panelTitle); return; }
  currentPanel = kind; panel.classList.remove('edu'); panel.classList.add('show');
  renderPanel(kind);
}
function closePanel(){
  if(currentPanel === 'edu') MMEdu.close();
  // saiu sem terminar a palavra: ela volta daqui a pouco para tentar de novo
  if(currentPanel === 'esc' && esc && !esc.done){ escT()[esc.w] = G.playT + 90; G.escNext = G.playT + 15; }
  currentPanel = null; panel.classList.remove('show', 'edu'); save();
  runPendingFx(); paintWord();
}
// imagens pequenas (rostinho do personagem / acessório) para a animação de prêmio
function faceImg(id){ const cv2 = document.createElement('canvas'); cv2.width = cv2.height = 120; drawFace(cv2, id); return cv2.toDataURL ? `<img src="${ART.SPR.ok ? cv2.toDataURL() : ''}" alt="">` : '🎉'; }
function accImg(id){ const cv2 = document.createElement('canvas'); cv2.width = 120; cv2.height = 100; ART.hat(cv2.getContext('2d'), id, 60, 50, 3.2); return `<img src="${cv2.toDataURL()}" alt="">`; }
$('mmPanelClose').addEventListener('click', closePanel);
panel.addEventListener('pointerdown', e => { if(e.target === panel) closePanel(); });
// rostinho do personagem (do atlas) para os painéis
function drawFace(cv2, id){
  const k = cv2.getContext('2d');
  const paint = () => { k.clearRect(0, 0, cv2.width, cv2.height); ART.face(k, id, 0, 0, cv2.width, cv2.height); };
  if(ART.SPR.ok) paint(); else setTimeout(() => drawFace(cv2, id), 300);
}
const GEMTIP = `<p class="mm-tip mm-gemtip">💎 <b>Como ganhar diamantes:</b> forme palavras no Desafio das Palavras (barraca ABC). Cada desafio dá 💎1 a 💎3! As missões também dão 💎. <button type="button" class="mm-gembtn" data-go="edu">🔤 Ir ao Desafio</button></p>`;
// ============================================================
// decorar o mercado: enfeites comprados com 💎 e o letreiro com o nome do mercado
// ============================================================
const DECO_SHOP = [
  {k:'flower', name:'Flores', icon:'🌼', g:1},
  {k:'rock', name:'Pedra', icon:'🪨', g:1},
  {k:'bush', name:'Arbusto', icon:'🌳', g:2},
  {k:'lamp', name:'Poste', icon:'💡', g:3},
  {k:'tree', name:'Árvore', icon:'🌲', g:4},
];
const SIGN = {x:11.4, y:20.55, g:3, max:12};
G.deco = Array.isArray(G.deco) ? G.deco : [];
let placing = null;   // {k} colocando um enfeite · {k:'remove'} tirando
const myDecos = () => G.deco.map((d, i) => ({k:d.k, tx:d.x, ty:d.y, x:d.x + .5, y:d.y + .5, v:d.v || 0, mine:i}));
function screenToTile(px, py){
  const X = (px - W / 2) / scale + cam.x, Y = (py - H / 2) / scale + cam.y;
  return [(X / ART.HW + Y / ART.HH) / 2, (Y / ART.HH - X / ART.HW) / 2];
}
// onde pode ter enfeite: grama livre (fora da loja, da rua, das placas, das portas e dos outros enfeites)
function decoFree(tx, ty){
  if(!inMap(tx, ty) || (ty >= MM.ROAD_Y - 1 && ty <= MM.ROAD_Y + 2) || isBlocked(tx, ty) || floor[ty][tx] || parkPath(tx, ty)) return false;
  if(paveSet.has(tx + ',' + ty) || fenceSet.has(tx + ',' + ty)) return false;
  if(MM.DOORS.some(([x, y]) => Math.abs(x - tx) + Math.abs(y - ty) <= 1)) return false;
  if(places.some(p => !p.owned && p.cost !== undefined && (({x, y, w, h}) => tx >= x - 1 && tx < x + w + 1 && ty >= y - 1 && ty < y + h + 1)(padRect(p)))) return false;
  if(decos.some(d => d.tx === tx && d.ty === ty) || G.deco.some(d => d.x === tx && d.y === ty)) return false;
  if(Math.abs(tx + .5 - SIGN.x) < 1.2 && Math.abs(ty + .5 - SIGN.y) < 1) return false;
  return true;
}
function decoHTML(){
  const items = DECO_SHOP.map(it => `<button type="button" class="mm-decoit" data-deco="${it.k}" ${G.gems < it.g ? 'disabled' : ''}><canvas width="64" height="64" data-decoc="${it.k}"></canvas><b>${it.name}</b><span>💎 ${it.g}</span></button>`).join('');
  return `<div class="mm-deco"><p class="mm-tip">Escolha um enfeite e toque na grama para colocar. 💎 você ganha formando palavras na barraca ABC.</p>
    <div class="mm-decogrid">${items}</div>
    <div class="mm-decorow"><button type="button" class="mm-big mm-alt" data-deco="sign">✏️ Letreiro do mercado${G.sign ? ': <b>' + G.sign + '</b>' : ''}</button>
    ${G.deco.length ? '<button type="button" class="mm-big mm-alt" data-deco="remove">🧹 Tirar um enfeite</button>' : ''}</div></div>`;
}
// lojas do outro lado da rua
function openShop(p){ if(p.shop === 'deco') openDeco(); else if(p.shop === 'house') openBigShop('house'); else if(p.shop === 'car') openBigShop('car'); else openAccShop(); }
// Loja de Casas e Loja de Carros: compra (bem caro) e escolhe qual aparece no terreno
function openBigShop(kind){
  const L = kind === 'house' ? MM.HOUSES : MM.CARS, own = kind === 'house' ? G.houses : G.cars, cur = kind === 'house' ? G.house : G.car;
  currentPanel = 'big'; panel.classList.remove('edu'); panel.classList.add('show');
  panelTitle.textContent = kind === 'house' ? '🏠 Loja de Casas' : '🚗 Loja de Carros';
  const items = L.map(it => {
    const have = own.includes(it.id), on = cur === it.id, can = G.money >= it.m && G.gems >= it.g;
    const btn = on ? '<span class="mm-accon">✔️ No terreno</span>' : have ? `<button type="button" class="mm-small2" data-bigu="${it.id}">Usar</button>`
      : `<button type="button" class="mm-buy" data-bigb="${it.id}" ${can ? '' : 'disabled'}>💰 ${it.m.toLocaleString('pt-BR')}<br>💎 ${it.g}</button>`;
    return `<div class="mm-accit ${on ? 'on' : ''}"><canvas width="96" height="72" data-bigc="${it.id}"></canvas><b>${it.name}</b>${btn}</div>`;
  }).join('');
  panelBody.innerHTML = `<div class="mm-accshop"><p class="mm-tip">${kind === 'house' ? 'A casa aparece no terreno do Tio Tatá, do lado do mercado.' : 'O carro fica no pergolado (a garagem) do jardim do Tio Tatá.'} Junte 💰 vendendo e 💎 formando palavras!</p><div class="mm-accgrid">${items}</div>${kind === 'house' ? gardenShopHtml() : ''}</div>`;
  panelBody.querySelectorAll('[data-gardc]').forEach(c2 => { const k = c2.getContext('2d'); const r = MM.GARDEN.find(g => g.id === c2.dataset.gardc).parts[0]; ART.gardenIcon(k, c2.dataset.gardc, 48, 50, (r[2] || 1) > 1 || (r[3] || 1) > 1 ? .62 : .95); });
  panelBody.querySelectorAll('[data-gardb]').forEach(b => b.addEventListener('click', () => {
    const it = MM.GARDEN.find(x => x.id === b.dataset.gardb); if(!it || !G.house || G.money < it.m || G.gems < it.g || G.garden.includes(it.id)) return;
    G.money -= it.m; G.gems -= it.g; G.garden.push(it.id);
    dirty = true; sfx('win'); confettiAt(player.x, player.y, 30); paintHud(); buildMap();
    const r = it.parts[0]; pendingFx.push(() => { camFocus = {x:r[0] + (r[2] || 1) / 2, y:r[1] + (r[3] || 1) / 2, t:3}; celebrate(it.icon, 'Jardim novo!', it.name, 'big'); });
    closePanel();
  }));
  panelBody.querySelectorAll('[data-bigc]').forEach(c2 => { const k = c2.getContext('2d'); if(kind === 'house') ART.homeIcon(k, c2.dataset.bigc, 48, 52); else ART.bigCar(k, c2.dataset.bigc, 48, 52, 1.1, 0); });
  panelBody.querySelectorAll('[data-bigu]').forEach(b => b.addEventListener('click', () => { if(kind === 'house') G.house = b.dataset.bigu; else G.car = b.dataset.bigu; dirty = true; sfx('pick'); buildMap(); openBigShop(kind); }));
  panelBody.querySelectorAll('[data-bigb]').forEach(b => b.addEventListener('click', () => {
    const it = L.find(x => x.id === b.dataset.bigb); if(!it || G.money < it.m || G.gems < it.g || own.includes(it.id)) return;
    G.money -= it.m; G.gems -= it.g; own.push(it.id); if(kind === 'house') G.house = it.id; else G.car = it.id;
    dirty = true; sfx('win'); confettiAt(player.x, player.y, 40); paintHud(); buildMap();
    pendingFx.push(() => { const t = byId.terreno; camFocus = {x:t.x + 1.5, y:t.y + 3, t:3.5}; celebrate(it.icon, kind === 'house' ? 'Casa nova!' : 'Carro novo!', it.name, 'big'); });
    closePanel();
  }));
}
// enfeites do jardim da casa (na Loja de Casas, depois de ter uma casa)
function gardenShopHtml(){
  const items = MM.GARDEN.map(it => {
    const have = G.garden.includes(it.id), can = G.house && G.money >= it.m && G.gems >= it.g;
    const btn = have ? '<span class="mm-accon">✔️ No jardim</span>' : `<button type="button" class="mm-buy" data-gardb="${it.id}" ${can ? '' : 'disabled'}>💰 ${it.m.toLocaleString('pt-BR')}<br>💎 ${it.g}</button>`;
    return `<div class="mm-accit ${have ? 'on' : ''}"><canvas width="96" height="72" data-gardc="${it.id}"></canvas><b>${it.name}</b>${btn}</div>`;
  }).join('');
  return `<h3 class="mm-subt">🌷 Jardim da casa</h3><p class="mm-tip">${G.house ? 'Deixe o jardim bem bonito: cada enfeite tem o seu lugar no terreno.' : 'Primeiro compre uma casa. Depois dá para enfeitar o jardim!'}</p><div class="mm-accgrid">${items}</div>`;
}
// troca o personagem da criança: quem ela escolheu sai dos clientes e o Tio Tatá entra no lugar
function setHero(id){
  if(!HERO_CHOICES.includes(id) || id === G.hero) return;
  G.hero = id; dirty = true;
  const fix = a => { if(a.look === id) a.look = pick(custLooks()); };
  customers.forEach(fix); parkKids.forEach(fix);
  sfx('win'); confettiAt(player.x, player.y, 24); player.squash = 1;
  openAccShop();
}
function openAccShop(){
  currentPanel = 'acc'; panel.classList.remove('edu'); panel.classList.add('show');
  panelTitle.textContent = '🛍️ Loja do Tio Tatá';
  const items = MM.HATS.map(h => {
    const have = G.hats.includes(h.id), on = G.hat === h.id, price = MM.HAT_PRICE[h.id] || 0;
    const btn = on ? '<span class="mm-accon">✔️ Usando</span>' : have ? `<button type="button" class="mm-small2" data-use="${h.id}">Usar</button>`
      : `<button type="button" class="mm-buy" data-buyacc="${h.id}" ${G.gems < price ? 'disabled' : ''}>💎 ${price}</button>`;
    return `<div class="mm-accit ${on ? 'on' : ''}"><canvas width="72" height="60" data-accc="${h.id}"></canvas><b>${h.name}</b>${btn}</div>`;
  }).join('');
  const heroes = HERO_CHOICES.map(id => `<div class="mm-accit mm-hero ${G.hero === id ? 'on' : ''}"><canvas width="80" height="86" data-heroc="${id}"></canvas><b>${MM.HERO_NAMES[id] || id}</b>${G.hero === id ? '<span class="mm-accon">✔️ É você</span>' : `<button type="button" class="mm-small2" data-hero="${id}">Escolher</button>`}</div>`).join('');
  panelBody.innerHTML = `<div class="mm-accshop"><h3 class="mm-subt">🧒 Seu personagem</h3><p class="mm-tip">Escolha quem você vai controlar no mercado. É de graça e dá para trocar quando quiser!</p><div class="mm-accgrid">${heroes}</div>
    <h3 class="mm-subt">🎩 Acessórios do Tio Tatá</h3><p class="mm-tip">Compre acessórios para o Tio Tatá com 💎. Os 💎 você ganha formando palavras na barraca ABC!${G.hero !== 'macaco' ? ' (Eles aparecem quando você joga com o Tio Tatá.)' : ''}</p><div class="mm-accgrid">${items}</div></div>`;
  panelBody.querySelectorAll('[data-heroc]').forEach(c2 => { const k = c2.getContext('2d'), id = c2.dataset.heroc; ART.sprite(k, id, 40, 82, {t:0, mode:'idle', dir:1, h:id === 'macaco' ? 76 : 70, acc:id === 'macaco' ? G.hat : null}); });
  panelBody.querySelectorAll('[data-hero]').forEach(b => b.addEventListener('click', () => setHero(b.dataset.hero)));
  panelBody.querySelectorAll('[data-accc]').forEach(c2 => ART.hat(c2.getContext('2d'), c2.dataset.accc, 36, 30, 1.5));
  panelBody.querySelectorAll('[data-use]').forEach(b => b.addEventListener('click', () => { G.hat = b.dataset.use; dirty = true; sfx('pick'); openAccShop(); }));
  panelBody.querySelectorAll('[data-buyacc]').forEach(b => b.addEventListener('click', () => {
    const id = b.dataset.buyacc, price = MM.HAT_PRICE[id] || 0;
    if(G.gems < price || G.hats.includes(id)) return;
    G.gems -= price; G.hats.push(id); G.hat = id; dirty = true; sfx('win'); confettiAt(player.x, player.y, 24); paintHud(); openAccShop();
  }));
}
function openDeco(){
  currentPanel = 'deco'; panel.classList.remove('edu'); panel.classList.add('show');
  panelTitle.textContent = '🎨 Loja de Enfeites';
  panelBody.innerHTML = decoHTML();
  panelBody.querySelectorAll('[data-decoc]').forEach(cv2 => { const k = cv2.getContext('2d'); const sc = {flower:2.4, rock:2.6, bush:1.6, lamp:.9, tree:.62}[cv2.dataset.decoc] || 1; k.translate(32, 60); k.scale(sc, sc); ART.deco(k, {k:cv2.dataset.decoc, x:0, y:0, v:1}, 0); });
  panelBody.querySelectorAll('[data-deco]').forEach(b => b.addEventListener('click', () => {
    const k = b.dataset.deco;
    if(k === 'sign'){ openSign(); return; }
    closePanel();
    placing = {k};
    paintPlacing();
  }));
}
function paintPlacing(){
  const el = $('mmPlace'); if(!el) return;
  el.hidden = !placing;
  if(!placing) return;
  const it = DECO_SHOP.find(x => x.k === placing.k);
  $('mmPlaceTxt').textContent = placing.k === 'remove' ? '🧹 Toque no enfeite que quer tirar' : `${it.icon} Toque na grama para colocar ${it.name.toLowerCase()} (💎 ${it.g})`;
}
function placeAt(px, py){
  const [fx, fy] = screenToTile(px, py), tx = Math.floor(fx), ty = Math.floor(fy);
  if(placing.k === 'remove'){
    let best = -1, bd = 1.3;
    G.deco.forEach((d, i) => { const dd = Math.hypot(d.x + .5 - fx, d.y + .5 - fy); if(dd < bd){ bd = dd; best = i; } });
    if(best < 0){ sfx('bad'); return; }
    const d = G.deco.splice(best, 1)[0], it = DECO_SHOP.find(x => x.k === d.k);
    G.gems += it ? it.g : 0; sfx('put'); puff(d.x + .5, d.y + .5, 8); dirty = true; paintHud();
    if(!G.deco.length){ placing = null; paintPlacing(); }
    return;
  }
  const it = DECO_SHOP.find(x => x.k === placing.k);
  if(!it || G.gems < it.g){ placing = null; paintPlacing(); return; }
  if(!decoFree(tx, ty)){ sfx('bad'); return; }
  G.gems -= it.g;
  G.deco.push({k:it.k, x:tx, y:ty, v:Math.floor(Math.random() * 8)});
  sfx('buy'); confettiAt(tx + .5, ty + .5, 14); dirty = true; paintHud();
  if(G.gems < it.g){ placing = null; paintPlacing(); }
}
// letreiro: a criança escreve o nome do mercado com as letras do teclado
let signDraft = '';
function openSign(){
  signDraft = G.sign || '';
  currentPanel = 'sign'; panel.classList.remove('edu'); panel.classList.add('show');
  panelTitle.textContent = '✏️ Letreiro do mercado';
  paintSign();
}
function paintSign(){
  const keys = 'ABCDEFGHIJKLMNOPQRSTUVWXYZÇ'.split('');
  const same = signDraft === (G.sign || ''), can = signDraft.trim().length >= 2 && !same && G.gems >= SIGN.g;
  panelBody.innerHTML = `<div class="mm-sign"><p class="mm-tip">Escreva o nome do seu mercado. Ele aparece numa placa na frente da loja!</p>
    <div class="mm-signboard">${signDraft ? signDraft.replace(/ /g, '&nbsp;') : '<i>…</i>'}</div>
    <div class="mm-keys2">${keys.map(k => `<button type="button" data-k="${k}">${k}</button>`).join('')}<button type="button" data-k=" " class="wide">espaço</button><button type="button" data-k="del" class="wide">⌫ apagar</button></div>
    <button type="button" class="mm-big mm-play" id="mmSignOk" ${can ? '' : 'disabled'}>✔️ Pendurar o letreiro · 💎 ${SIGN.g}</button></div>`;
  panelBody.querySelectorAll('[data-k]').forEach(b => b.addEventListener('click', () => {
    const k = b.dataset.k;
    if(k === 'del') signDraft = signDraft.slice(0, -1);
    else if(signDraft.length < SIGN.max && !(k === ' ' && (!signDraft || signDraft.endsWith(' ')))){ signDraft += k; if(k !== ' ') say2(k.toLowerCase()); }
    paintSign();
  }));
  $('mmSignOk').addEventListener('click', () => {
    const t = signDraft.trim(); if(t.length < 2 || G.gems < SIGN.g) return;
    G.gems -= SIGN.g; G.sign = t; dirty = true; sfx('win'); confettiAt(SIGN.x, SIGN.y, 24); paintHud(); closePanel();
  });
}

function renderPanel(kind){
  if(kind === 'edu') return;
  let h = '';
  if(kind === 'esc'){ panelTitle.textContent = '✏️ Escreva a palavra'; panelBody.innerHTML = escHTML(); escWire(); return; }
  if(kind === 'upg'){
    panelTitle.textContent = '⬆️ Melhorias';
    h = '<div class="mm-list">' + MM.UPGRADES.map(u => {
      const l = G.upg[u.id] || 0, max = l >= u.cost.length, cost = u.cost[l];
      const lock = u.need === 'worker' && !workers.length ? 'Contrate alguém primeiro' : u.need === 'machine' && !built('machine').length ? 'Construa uma máquina primeiro' : '';
      const dots = u.cost.map((_, i) => `<i class="${i < l ? 'on' : ''}"></i>`).join('');
      return `<div class="mm-row"><span class="mm-ic">${u.icon}</span><div class="mm-info"><b>${u.name}</b><small>${u.desc}</small><span class="mm-dots">${dots}</span></div>
        ${max ? '<span class="mm-max">Máximo!</span>' : lock ? `<span class="mm-lock">🔒 ${lock}</span>` : `<button class="mm-buy" data-upg="${u.id}" ${G.money < cost || G.gems < (u.gems[l] || 0) ? 'disabled' : ''}>💰 ${cost}${u.gems[l] ? ' · 💎 ' + u.gems[l] : ''}</button>`}</div>`;
    }).join('') + '</div>';
  }else if(kind === 'team'){
    panelTitle.textContent = '👥 Equipe';
    h = GEMTIP + '<div class="mm-list">' + Object.keys(MM.ROLES).map(k => {
      const R2 = MM.ROLES[k], n = workers.filter(w => w.role === k).length, why = canHire(k), c = hireCost(k);
      const team = workers.filter(w => w.role === k).map(w => `<span class="mm-wk">${w.sleep ? '😴' : '⭐'.repeat(w.data.lvl)}</span>`).join('');
      const who = R2.who.map((id, i) => `<canvas class="mm-face" width="56" height="56" data-who="${id}" title="${R2.whoName[i]}"></canvas>`).join('');
      return `<div class="mm-row"><span class="mm-ic mm-ic-who" style="background:${R2.color}22">${who}</span><div class="mm-info"><b>${R2.whoName.join(' e ')} · ${R2.name} <em>(${n})</em></b><small>${R2.desc}</small>${team ? `<span class="mm-team">${team}</span>` : ''}</div>
        ${why ? `<span class="mm-lock">🔒 ${why}</span>` : `<button class="mm-buy" data-hire="${k}" ${G.money < c.m || G.gems < c.g ? 'disabled' : ''}>💰 ${c.m}${c.g ? ` · 💎 ${c.g}` : ''}</button>`}</div>`;
    }).join('') + '<p class="mm-tip">⭐ A equipe sobe de nível trabalhando (mais rápida e carrega mais). 😴 Quem cochila acorda quando o Tio Tatá passa perto!</p></div>';
  }else if(kind === 'mis'){
    panelTitle.textContent = '📋 Missões';
    dailyRenew();
    h = dailyHTML() + '<div class="mm-misttl">🎯 Missões do mercado</div><div class="mm-list">' + MM.MISSIONS.map((m, i) => {
      const st = i < G.mis.i ? 'done' : i === G.mis.i ? 'now' : 'next';
      if(i > G.mis.i + 3) return '';
      const c = i === G.mis.i ? (m.ev === 'staff' ? workers.length : G.mis.c) : i < G.mis.i ? m.n : 0;
      return `<div class="mm-row mm-mis ${st}"><span class="mm-ic">${st === 'done' ? '✅' : st === 'now' ? '🎯' : '🔒'}</span><div class="mm-info"><b>${m.t}</b><small>Prêmio: 💰${m.r.m || 0}${m.r.g ? ' · 💎' + m.r.g : ''}</small>${st === 'now' ? `<span class="mm-pbar"><i style="width:${Math.min(100, c / m.n * 100)}%"></i></span>` : ''}</div></div>`;
    }).join('') + (freeGoal() ? (f => `<div class="mm-row mm-mis now"><span class="mm-ic">🔁</span><div class="mm-info"><b>Modo livre: ${f.t}</b><small>Prêmio: 💰${f.r.m}${f.r.g ? ' · 💎' + f.r.g : ''} · objetivo nº ${(G.freeN || 0) + 1}</small><span class="mm-pbar"><i style="width:${Math.min(100, f.c / f.n * 100)}%"></i></span></div></div>`)(freeGoal()) : '') + `</div>${GEMTIP}<button type="button" class="mm-big mm-alt mm-statbtn" data-go="stats">📊 Meu mercado</button><div class="mm-stats"><span>🛒 Vendidos: <b>${G.stats.sold}</b></span><span>💰 Ganho: <b>${G.stats.earned}</b></span><span>👥 Equipe: <b>${workers.length}</b></span><span>🏪 Lugares: <b>${G.owned.length}</b></span><span>🏆 Mercado: <b>nível ${marketLevel().lv}</b></span></div>`;
  }else if(kind === 'stats'){
    panelTitle.textContent = '📊 Meu mercado';
    const S = G.stats, E2 = G.edu || {}, mins = Math.round((G.playT || 0) / 60);
    const top = Object.entries(S.soldBy || {}).sort((a, b) => b[1] - a[1])[0];
    const card = (ic, n, t) => `<div class="mm-stat"><span>${ic}</span><b>${(n || 0).toLocaleString('pt-BR')}</b><small>${t}</small></div>`;
    h = marketLevelHTML() + `<div class="mm-statgrid">
      ${card('🛒', S.sold, 'produtos vendidos')}
      ${card('💰', S.earned, 'dinheiro ganho')}
      ${card('🧺', S.harvested, 'colheitas do Tio Tatá')}
      ${card('🔤', S.letters, 'letras pegas')}
      ${card('📖', E2.words, 'palavras formadas')}
      ${card('🎯', Math.min(G.mis.i, MM.MISSIONS.length), 'missões cumpridas (de ' + MM.MISSIONS.length + ')')}
      ${card('👥', workers.length, 'ajudantes')}
      ${card('🏪', G.owned.length, 'lugares no mercado')}
      ${card('🎀', G.hats.length - 1, 'acessórios ganhos')}
      ${card('⏱️', mins, mins === 1 ? 'minuto jogando' : 'minutos jogando')}
    </div>${top ? `<p class="mm-tip">⭐ O que mais vende: <b>${MM.PRODUCTS[top[0]] ? MM.PRODUCTS[top[0]].n : top[0]}</b> (${top[1].toLocaleString('pt-BR')} vendidos)</p>` : ''}`;
  }else if(kind === 'menu'){
    panelTitle.textContent = '⏸ Pausa';
    const somOn = !$('soundBtn').classList.contains('muted');
    h = `<div class="mm-menu">
      <div class="mm-hats mm-config"><b>⚙️ Configurações</b>
        <div class="mm-cfg"><span>🔊 Som e voz</span><button class="mm-tog ${somOn ? 'on' : ''}" id="mmCfgSom">${somOn ? 'Ligado' : 'Desligado'}</button></div>
        <div class="mm-cfg"><span>🖼️ Gráficos</span><button class="mm-tog ${G.gfx === 'leve' ? '' : 'on'}" id="mmCfgGfx">${G.gfx === 'leve' ? 'Leve (aparelho simples)' : 'Bonito'}</button></div>
        <div class="mm-cfg"><span>💡 Dicas do Tio Tatá</span><button class="mm-tog ${G.tutOff ? '' : 'on'}" id="mmCfgTut">${G.tutOff ? 'Escondidas' : 'Aparecendo'}</button></div>
      </div>
      <button class="mm-big mm-alt mm-statbtn" data-go="stats">📊 Meu mercado</button>
      <button class="mm-big mm-play" id="mmResume">▶ Continuar</button>
      <button class="mm-big mm-alt" id="mmExit">✕ Sair do jogo</button>
      <div class="mm-codebox"><b>🎁 Código de presente</b><div class="mm-coderow"><input type="text" id="mmCodeIn" maxlength="20" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Digite o código" aria-label="Código de presente"><button type="button" class="mm-big mm-play" id="mmCodeOk">Usar</button></div><p class="mm-codemsg" id="mmCodeMsg" hidden></p></div>
      <button class="mm-big mm-reset" id="mmReset">🔄 Recomeçar do início</button>
      <div class="mm-resetbox" id="mmResetBox" hidden></div>
      ${frameErr ? `<p class="mm-errnote">⚠️ ${frameErr.replace(/[<>&]/g, '').slice(0, 200)}</p>` : ''}
      <p class="mm-keys">Computador: WASD ou setas para andar. O Tio Tatá faz as tarefas sozinho quando chega perto.</p></div>`;
  }
  panelBody.innerHTML = h;
  panelBody.querySelectorAll('[data-upg]').forEach(b => b.addEventListener('click', () => {
    const u = MM.UPGRADES.find(x => x.id === b.dataset.upg), l = G.upg[u.id] || 0, cost = u.cost[l], gm = u.gems[l] || 0;
    if(G.money < cost || G.gems < gm) return;
    G.money -= cost; G.gems -= gm; G.upg[u.id] = l + 1; sfx('buy'); confettiAt(player.x, player.y, 16); emit('upgrade'); dirty = true; paintHud();
  }));
  panelBody.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => { closePanel(); openPanel(b.dataset.go); }));
  panelBody.querySelectorAll('[data-hire]').forEach(b => b.addEventListener('click', () => hire(b.dataset.hire)));
  panelBody.querySelectorAll('[data-hatc]').forEach(c2 => { const k = c2.getContext('2d'); ART.hat(k, c2.dataset.hatc, 28, 22, 1.2); });
  panelBody.querySelectorAll('[data-hat]').forEach(b => b.addEventListener('click', () => { if(G.hats.includes(b.dataset.hat)){ G.hat = b.dataset.hat; dirty = true; renderPanel('menu'); } }));
  panelBody.querySelectorAll('[data-who]').forEach(c2 => drawFace(c2, c2.dataset.who));
  const cs = $('mmCfgSom'); if(cs) cs.addEventListener('click', () => { $('soundBtn').click(); renderPanel('menu'); });
  const cg = $('mmCfgGfx'); if(cg) cg.addEventListener('click', () => { G.gfx = G.gfx === 'leve' ? 'bonito' : 'leve'; dirty = true; resize(); renderPanel('menu'); });
  const ct = $('mmCfgTut'); if(ct) ct.addEventListener('click', () => { G.tutOff = !G.tutOff; dirty = true; renderPanel('menu'); paintTut(); });
  const rb = $('mmResume'); if(rb) rb.addEventListener('click', closePanel);
  const eb = $('mmExit'); if(eb) eb.addEventListener('click', () => { closePanel(); exitPlay(); });
  const zb = $('mmReset'); if(zb) zb.addEventListener('click', () => resetAsk(zb));
  const ci = $('mmCodeIn'), co = $('mmCodeOk');
  if(co){ co.addEventListener('click', () => useCode(ci.value)); ci.addEventListener('keydown', e => { e.stopPropagation(); if(e.key === 'Enter') useCode(ci.value); }); }
}
function useCode(raw){
  const code = String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const say = (t, ok) => { const msg = $('mmCodeMsg'); if(!msg) return; msg.textContent = t; msg.className = 'mm-codemsg ' + (ok ? 'ok' : 'bad'); msg.hidden = false; };
  if(!code) return say('Digite o código primeiro.', false);
  const gift = Object.prototype.hasOwnProperty.call(GIFT_CODES, code) ? GIFT_CODES[code] : null;
  if(!gift){ sfx('bad'); return say('Esse código não existe. Confira as letras!', false); }
  if(G.codes.includes(code)){ sfx('bad'); return say('Esse código já foi usado neste mercado.', false); }
  // fecha o teclado do tablet antes de mexer na tela e salva o prêmio na hora
  if(document.activeElement && document.activeElement.blur) document.activeElement.blur();
  G.codes.push(code); G.gems += gift.g || 0; G.money += gift.m || 0; sfx('win'); save(); paintHud();
  const won = [gift.m ? '💰 ' + gift.m.toLocaleString('pt-BR') : '', gift.g ? '💎 ' + gift.g.toLocaleString('pt-BR') : ''].filter(Boolean).join(' e ');
  if($('mmCodeIn')) $('mmCodeIn').value = ''; say(`Você ganhou ${won}!`, true);
}
$('mmTutClose').addEventListener('click', e => { e.stopPropagation(); G.tutOff = true; dirty = true; paintTut(); showBanner('Para ver as dicas de novo: Pausa ⏸ → Dicas do Tio Tatá', 3); });
$('mmTut').addEventListener('pointerdown', e => e.stopPropagation());
document.querySelectorAll('[data-open]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); unlockSound(); openPanel(b.dataset.open); }));

// ============================================================
// tela, câmera e desenho
// ============================================================
let W = 1, H = 1, dpr = 1, scale = 1, baseScale = 1, zoomNow = 0;
const cam = {x:0, y:0};
// quanto mais o mercado cresce, mais a câmera se afasta (para ver o mercado maior)
const zoomGoal = () => 1 - .08 * places.filter(p => p.owned && p.kind === 'zone' && !p.start).length;
let camFocus = null;   // ao comprar uma área nova, a câmera passeia por ela
function applyScale(){ scale = Math.max(.46, baseScale * (zoomNow || zoomGoal()) * (camFocus ? .86 : 1)); }
function resize(){
  const r = stage.getBoundingClientRect();
  W = Math.max(1, r.width); H = Math.max(1, r.height);
  dpr = Math.min(window.devicePixelRatio || 1, G.gfx === 'leve' ? 1 : 1.5);
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  baseScale = clamp(Math.min(W / 760, H / 520) * 1.05, .62, 1.7);
  applyScale();
}
new ResizeObserver(resize).observe(stage);
function snapCam(){ const [x, y] = P(player.x, player.y); cam.x = x; cam.y = y - 30; }

const GROUND = {grass:['#8BD45E', '#82CC56'], floor:['#FFF4DE', '#F6E6C8'], road:'#6B7280', walk:'#D1D5DB', soil:'#B98A55'};
// o chão é desenhado uma vez numa imagem guardada (refeita quando o mapa muda)
let groundK = 0, groundVer = -1, mapVer = 0;
let paveSet = new Set();   // quadradinhos da calçada das máquinas (sem flores em cima)
const GX0 = (-3 - (MM.GH + 3)) * ART.HW, GY0 = -3 * ART.HH, GWpx = (MM.GW + MM.GH + 9) * ART.HW, GHpx = (MM.GW + MM.GH + 9) * ART.HH;
// o chão é guardado em faixas (pedaços): o aparelho nunca precisa de uma imagem gigante de uma vez,
// e só as faixas que aparecem na tela são desenhadas
const GSTRIPS = 4;
let groundStrips = [];
function drawGroundCached(T, B){
  const k = Math.min(G.gfx === 'leve' ? 1 : 1.5, Math.max(.75, dpr * scale)), sh = GHpx / GSTRIPS;
  if(!groundStrips.length || Math.abs(k - groundK) > .05 || groundVer !== mapVer){
    if(!groundStrips.length) for(let i = 0; i < GSTRIPS; i++) groundStrips.push(document.createElement('canvas'));
    groundStrips.forEach((cv2, i) => {
      cv2.width = Math.ceil(GWpx * k); cv2.height = Math.ceil((sh + 2) * k);
      const g = cv2.getContext('2d'), y0 = GY0 + i * sh;
      g.setTransform(k, 0, 0, k, -GX0 * k, -y0 * k);
      g.fillStyle = ART.CEN.ok ? '#83BE51' : '#7BC94E'; g.fillRect(GX0, y0, GWpx, sh + 2);
      g.save(); g.beginPath(); g.rect(GX0, y0, GWpx, sh + 2); g.clip(); drawGround(g); g.restore();
    });
    groundK = k; groundVer = mapVer;
  }
  groundStrips.forEach((cv2, i) => { const y0 = GY0 + i * sh; if(T === undefined || (y0 + sh + 2 > T && y0 < B)) ctx.drawImage(cv2, GX0, y0, GWpx, sh + 2); });
}
function drawGround(c){
  const isFloor = (x, y) => inMap(x, y) && floor[y][x];
  // número "aleatório" fixo por quadradinho (o chão não muda a cada desenho)
  const hsh = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  // calçada das máquinas: pátio de pedra do lado de fora, ligado às portas da direita
  const pave = new Set(), mach = places.filter(p => p.owned && p.kind === 'machine');
  // Bairro das Fábricas: pátio de pedra em volta das máquinas e um caminho até a faixa das plantações
  const yard = places.filter(p => p.owned && (p.kind === 'machine' || p.yard));
  if(yard.length){
    yard.forEach(m => { for(let y = m.y - 1; y <= m.y + m.h; y++) for(let x = m.x - 1; x <= m.x + m.w; x++) if(y > MM.ROAD_Y + 2 && inMap(x, y)) pave.add(x + ',' + y); });
    const yTop = Math.min(...yard.map(m => m.y - 1));
    for(let y = MM.ROAD_Y + 3; y < yTop; y++) for(let x = CROSSES[1].x0; x < CROSSES[1].x1; x++) pave.add(x + ',' + y);
  }
  const isPave = (x, y) => pave.has(x + ',' + y);
  paveSet = pave;
  for(let y = 0; y < MM.GH + 3; y++) for(let x = -3; x < MM.GW + 3; x++){
    let col;
    if(y === MM.ROAD_Y - 1 || y === MM.ROAD_Y + 2) col = (x + y) % 2 ? '#D6D9DE' : '#CBD0D6';
    else if(y === MM.ROAD_Y || y === MM.ROAD_Y + 1) col = GROUND.road;
    else if(y > MM.ROAD_Y + 2) col = '#7BC94E';
    else if(isFloor(x, y)) col = GROUND.floor[(x + y) & 1];
    else if(isPave(x, y) || yardPath(x, y)) col = (x + y) & 1 ? '#D8D2C4' : '#CCC5B5';
    else { const v = hsh(x, y); col = v < .18 ? '#7FCB52' : v > .86 ? '#92DA66' : GROUND.grass[(x + y) & 1]; }
    // piso com imagem (se já chegou); senão, a cor
    const kind = y === MM.ROAD_Y - 1 || y === MM.ROAD_Y + 2 || isPave(x, y) || parkPath(x, y) || yardPath(x, y) ? 'calcada' : y === MM.ROAD_Y || y === MM.ROAD_Y + 1 ? 'rua' : isFloor(x, y) ? 'piso' : hsh(x + 5, y + 11) < .1 ? 'grama-flor' : 'grama';
    if(ART.CEN.ok){ ART.floorTile(c, x, y, kind); continue; }
    ART.tile(c, x, y, col, isFloor(x, y) ? 'rgba(170,130,80,.28)' : isPave(x, y) ? 'rgba(110,100,85,.45)' : null);
    if(isPave(x, y)){ const [a, b] = P(x, y + .5), [d, e] = P(x + 1, y + .5); c.strokeStyle = 'rgba(110,100,85,.3)'; c.lineWidth = 1; c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); c.stroke(); }
    // tufinhos de grama
    if(!isFloor(x, y) && !isPave(x, y) && y < MM.ROAD_Y - 1 && hsh(x + 99, y) < .35){
      const [gx, gy] = P(x + .3 + hsh(x, y + 7) * .4, y + .3 + hsh(x + 3, y) * .4);
      c.strokeStyle = '#5FAF3E'; c.lineWidth = 1.6; c.lineCap = 'round'; c.beginPath();
      c.moveTo(gx - 3, gy); c.lineTo(gx - 4, gy - 5); c.moveTo(gx, gy); c.lineTo(gx, gy - 7); c.moveTo(gx + 3, gy); c.lineTo(gx + 4, gy - 5); c.stroke();
    }
    // brilho no piso da loja (luz vinda de cima)
    if(isFloor(x, y)){ const [a1, b1] = P(x + .15, y + .15), [a2, b2] = P(x + .45, y + .15), [a3, b3] = P(x + .15, y + .45); c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.moveTo(a1, b1); c.lineTo(a2, b2); c.lineTo(a3, b3); c.closePath(); c.fill(); }
  }
  // piso da loja um pouco acima da grama: borda de pedra na frente
  for(let y = 0; y < MM.GH; y++) for(let x = 0; x < MM.GW; x++){
    if(!isFloor(x, y)) continue;
    if(!isFloor(x, y + 1)) ART.poly(c, [P(x, y + 1), P(x + 1, y + 1), P(x + 1, y + 1, -9), P(x, y + 1, -9)], '#C9A979', 'rgba(58,36,20,.5)', 1.2);
    if(!isFloor(x + 1, y)) ART.poly(c, [P(x + 1, y), P(x + 1, y + 1), P(x + 1, y + 1, -9), P(x + 1, y, -9)], '#A88857', 'rgba(58,36,20,.5)', 1.2);
  }
  // borda da calçada (meio-fio) na frente e do lado
  pave.forEach(k => {
    const [x, y] = k.split(',').map(Number);
    if(!isPave(x, y + 1) && !isFloor(x, y + 1)) ART.poly(c, [P(x, y + 1), P(x + 1, y + 1), P(x + 1, y + 1, -6), P(x, y + 1, -6)], '#B4AC9A', 'rgba(58,36,20,.4)', 1);
    if(!isPave(x + 1, y) && !isFloor(x + 1, y)) ART.poly(c, [P(x + 1, y), P(x + 1, y + 1), P(x + 1, y + 1, -6), P(x + 1, y, -6)], '#9C947F', 'rgba(58,36,20,.4)', 1);
  });
  // sombra junto das paredes do fundo (cantinho mais escuro)
  for(let y = 0; y < MM.GH; y++) for(let x = 0; x < MM.GW; x++){
    if(!isFloor(x, y)) continue;
    if(!isFloor(x, y - 1)) ART.poly(c, [P(x, y), P(x + 1, y), P(x + 1, y + .35), P(x, y + .35)], 'rgba(90,60,20,.12)');
    if(!isFloor(x - 1, y)) ART.poly(c, [P(x, y), P(x + .35, y), P(x + .35, y + 1), P(x, y + 1)], 'rgba(90,60,20,.1)');
  }
  // sombra no chão debaixo de cada coisa construída
  places.forEach(p => { if(p.owned && p.kind !== 'zone' && p.kind !== 'field' && p.kind !== 'park' && (p.kind !== 'home' || G.house)) ART.contactShadow(c, p.x, p.y, p.w, p.h, p.kind === 'machine' ? 1.3 : 1); });
  // faixa da rua
  c.strokeStyle = '#FDE68A'; c.lineWidth = 3; c.setLineDash([16, 14]);
  const a = P(-3, MM.ROAD_Y + 1), b = P(MM.GW + 3, MM.ROAD_Y + 1); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); c.setLineDash([]);
  // faixa de pedestre (listras brancas atravessando a rua)
  for(const CW of CROSSES) for(let i = 0; i < 5; i++){ const x0 = CW.x0 + .1 + i * .38; ART.poly(c, [P(x0, MM.ROAD_Y + .05), P(x0 + .22, MM.ROAD_Y + .05), P(x0 + .22, MM.ROAD_Y + 1.95), P(x0, MM.ROAD_Y + 1.95)], 'rgba(255,255,255,.92)'); }
  // caminho de terra até as plantações e as máquinas
  [[9, 14, 1, 2], [25, 13, 1, 2]].forEach(([x, y, w, h]) => { for(let j = 0; j < h; j++) for(let i = 0; i < w; i++) if(!(floor[y + j] && floor[y + j][x + i])) ART.tile(c, x + i, y + j, '#E9D9B8'); });
  // tapete na porta
  for(const [x, y] of MM.DOORS) if(!fenceSet.has(x + ',' + y) && !floor[y][x]){ let near = false; for(const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if(floor[y + dy] && floor[y + dy][x + dx]) near = true; if(near) ART.tile(c, x, y, '#E8343F'); }
}
let vign = null;
function drawScene(){
  const c = ctx;
  // plaquinhas das prateleiras escritas, para quem já lê palavras
  ART.LABEL.words = readsWords() ? Object.fromEntries(Object.keys(DWORD).map(k => [k, dShort(k)])) : null;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.fillStyle = ART.CEN.ok ? '#83BE51' : '#7BC94E'; c.fillRect(0, 0, W, H);
  c.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * (W / 2 - cam.x * scale), dpr * (H / 2 - cam.y * scale));
  const L = cam.x - W / 2 / scale, T = cam.y - H / 2 / scale, Rr = cam.x + W / 2 / scale, B = cam.y + H / 2 / scale;
  drawGroundCached(T, B);
  // placas de compra (no chão)
  places.forEach(p => { if(!p.owned && p.cost !== undefined && !padVisible(p)){ const need = padPreview(p); if(need) ART.lockPad(c, padRect(p), p.cost, p.gems, need); } });
  // placas de aumentar o mercado ficam atrás das prateleiras: são desenhadas por cima de tudo (mais abaixo)
  const drawPad = p => { const r = padRect(p); ART.pad(c, r, time, p.cost - (p.paid || 0), p.gems, G.money > 0 && (p.gems || 0) <= G.gems, (p.paid || 0) / p.cost); };
  places.forEach(p => { if(padVisible(p) && p.kind !== 'zone') drawPad(p); });
  // marca de onde o Chico está indo (toque para andar)
  if(player.walk && player.walkTo){ const [mx, my] = P(player.walkTo[0], player.walkTo[1]); const k = 1 + Math.sin(time * 8) * .12; ART.ell(c, mx, my, 16 * k, 8 * k, 'rgba(255,255,255,.35)', '#fff', 2.5); }
  // tudo que fica em pé, do fundo para a frente
  const list = [];
  const vis = (x, y, m = 3) => { const [sx, sy] = P(x, y); return sx > L - 160 && sx < Rr + 160 && sy > T - 60 && sy < B + 200; };
  const over = [];   // balões e etiquetas: por cima de tudo
  places.forEach(p => { if(padVisible(p) && p.kind === 'zone') over.push(() => drawPad(p)); });
  // tapete do caixa: onde o Chico (ou o funcionário) fica para cobrar
  places.forEach(p => { if(p.owned && p.kind === 'register'){ ART.cashMat(c, p.cashier[0], p.cashier[1], p.playerCashier, time); if(!p.playerCashier && !workers.some(w => w.role === 'caixa' && w.reg === p)) over.push(() => ART.cashSign(c, p.cashier[0], p.cashier[1], p.playerCashier, time)); } });
  // cada coisa em pé tem uma "caixa" no chão (x0..x1, y0..y1) e uma altura (h, em pixels)
  const box = (x0, y0, x1, y1, h, f) => list.push({x0, y0, x1, y1, h, f});
  const pt = (x, y, h, f) => box(x - .1, y - .1, x + .1, y + .1, h, f);
  // enfeites que a criança comprou e o letreiro do mercado
  myDecos().forEach(d => { if(vis(d.x, d.y)) box(d.tx + .2, d.ty + .2, d.tx + .8, d.ty + .8, d.k === 'tree' ? 130 : d.k === 'lamp' ? 120 : 30, () => ART.deco(c, d, time)); });
  if(G.sign) box(SIGN.x - .6, SIGN.y - .1, SIGN.x + .6, SIGN.y + .1, 50, () => { const [sx, sy] = P(SIGN.x, SIGN.y); ART.signboard(c, sx, sy, G.sign); });
  if(placing && placing.k !== 'remove') over.push(() => { for(let y = 0; y < MM.GH; y++) for(let x = 0; x < MM.GW; x++){ if(!vis(x + .5, y + .5) || !decoFree(x, y)) continue; const [cx, cy] = P(x + .5, y + .5); ART.ell(c, cx, cy, 9, 4.5, 'rgba(255,255,255,.45)'); } });
  if(placing && placing.k === 'remove') over.push(() => myDecos().forEach(d => { const [cx, cy] = P(d.x, d.y); ART.ell(c, cx, cy, 16, 8, null, '#EF4444', 3); }));
  decos.forEach(d => { if(vis(d.x, d.y) && (d.solid || !paveSet.has(d.tx + ',' + d.ty))) box(d.tx, d.ty, d.tx + 1, d.ty + 1, d.k === 'tree' ? 130 : d.k === 'lamp' ? 120 : 30, () => ART.deco(c, d, time)); });
  fences.forEach(f => {
    if(!vis(f.x + .5, f.y + .5)) return;
    if(f.wall){
      // a caixa da parede é a faixa fina junto do chão da loja
      if(f.n) box(f.x, f.y + .86, f.x + 1, f.y + 1, 60, () => ART.wall(c, f.x, f.y, {n:true, win:f.win}));
      if(f.w) box(f.x + .86, f.y, f.x + 1, f.y + 1, 60, () => ART.wall(c, f.x, f.y, {w:true, win:f.win}));
      if(f.post) box(f.x + .86, f.y + .86, f.x + 1, f.y + 1, 60, () => ART.wall(c, f.x, f.y, {post:true}));
    }else box(f.x + .2, f.y + .2, f.x + .8, f.y + .8, 40, () => ART.fence(c, f.x, f.y, f.sides));
  });
  places.forEach(p => {
    if(!p.owned || p.kind === 'zone' || p.kind === 'park' || !vis(p.x + p.w / 2, p.y + p.h / 2)) return;
    box(p.x, p.y, p.x + p.w, p.y + p.h, p.kind === 'machine' ? 130 : p.kind === 'field' ? 140 : p.kind === 'depot' ? 120 : 100, () => {
      const born = p.bornT !== undefined ? clamp((time - p.bornT) / .5, 0, 1) : 1;
      if(born < 1){ const [bx, by] = P(p.x + p.w / 2, p.y + p.h / 2); const k = 1 - Math.pow(1 - born, 3) + Math.sin(born * Math.PI) * .15; c.save(); c.translate(bx, by); c.scale(k, k); c.translate(-bx, -by); }
      if(p.kind === 'field'){ ART.field(c, p, time); if(p.stock < p.max){ const [gx, gy] = P(p.x + p.w / 2, p.y + p.h / 2, p.h > 1 ? 64 : 112); over.push(() => ART.growRing(c, gx, gy, clamp(p.gt / p.grow, 0, 1))); } }
      else if(p.kind === 'shelf') ART.shelf(c, p, time);
      else if(p.kind === 'register'){ ART.register(c, p, time, p.cash); if(p.prog > 0){ const [bx, by] = P(p.x + .5, p.y + .5, 62); ART.rr(c, bx - 16, by, 32, 6, 3, '#1F2937'); ART.rr(c, bx - 16, by, 32 * p.prog, 6, 3, '#FFD23F'); } }
      else if(p.kind === 'machine') ART.machine(c, p, time);
      else if(p.kind === 'depot') ART.depot(c, p, G.depot, time);
      else if(p.kind === 'booth') ART.booth(c, p, time, true);
      else if(p.kind === 'trash') ART.trash(c, p);
      else if(p.kind === 'shop') ART.shop(c, p, time);
      else if(p.kind === 'turbo' || p.kind === 'galpao') ART.building(c, p, time, p.kind === 'turbo' && built('machine').some(m => m.in > 0));
      else if(p.kind === 'landmark') ART.landmark(c, p, time);
      else if(p.kind === 'home') ART.home(c, p, G.house, time);
      if(born < 1) c.restore();
    });
  });
  // carro do Tio Tatá estacionado na frente do terreno
  // terreno do Tio Tatá: cerca branca, portão, pergolado com o carro e os enfeites do jardim
  if(yardOn() && vis(MM.YARD.x + 3, MM.YARD.y + 7)){
    const Y = MM.YARD, x0 = Y.x, y0 = Y.y, x1 = Y.x + Y.w, y1 = Y.y + Y.h, g = MM.GARAGE, C = MM.CARPARK;
    for(let y = y0; y < y1; y++){ box(x0 - .08, y, x0, y + 1, 16, () => ART.picket(c, x0, y, x0, y + 1)); box(x1, y, x1 + .08, y + 1, 16, () => ART.picket(c, x1, y, x1, y + 1)); }
    for(let x = x0; x < x1; x++){ box(x, y0 - .08, x + 1, y0, 16, () => ART.picket(c, x, y0, x + 1, y0)); if(x !== Y.gate) box(x, y1, x + 1, y1 + .08, 16, () => ART.picket(c, x, y1, x + 1, y1)); }
    for(const gx of [Y.gate, Y.gate + 1]) pt(gx, y1, 34, () => ART.gatePost(c, gx, y1, true));
    box(g.x, g.y, g.x + g.w, g.y + g.d, 70, () => ART.garage(c, g, G.house, time));
    if(G.car) box(C.x + .3, C.y + 1.1, C.x + C.w - .3, C.y + 1.9, 40, () => ART.parkedCar(c, G.car, C.x + C.w / 2, C.y + 1.5, time));
    gardenParts().forEach(q => box(q.x, q.y, q.x + q.w, q.y + q.h, q.id === 'arvore' ? 130 : q.id === 'lampioes' ? 60 : 40, () => ART.gardenItem(c, q.id, [q.x, q.y, q.w, q.h], time)));
  }
  // carrinhos, semáforos, brinquedos da pracinha e as crianças brincando
  traffic.cars.forEach(car => { if(vis(car.x + .75, MM.ROAD_Y + 1.5)) box(car.x, MM.ROAD_Y + 1.15, car.x + 1.5, MM.ROAD_Y + 1.85, 30, () => ART.car(c, car.x, MM.ROAD_Y + 1.5, 1.5, car.col, time, car.v > .2, car.kind)); });
  for(const [lx, ly, side] of CROSSES.flatMap(CW => [[CW.x0 - .25, MM.ROAD_Y - .3, 0], [CW.x1 + .25, MM.ROAD_Y + 2.3, 1]])) if(vis(lx, ly)) pt(lx, ly, 70, () => { const [sx, sy] = P(lx, ly); ART.trafficLight(c, sx, sy, traffic.phase === 'walk', traffic.t, side); });
  if(parkOwned()){
    PARK_ITEMS.forEach(it => { if(vis(it.x + it.w / 2, it.y + it.h / 2)) box(it.x, it.y, it.x + it.w, it.y + it.h, it.k === 'escorregador' ? 70 : 50, () => ART.parkItem(c, it, time)); });
    parkKids.forEach(k => pt(k.x, k.y, 70, () => { const [sx, sy] = P(k.x, k.y); ART.sprite(c, k.look, sx, sy, {t:k.t, mode:k.walk ? 'walk' : 'idle', dir:k.dir, back:k.back, mood:k.happy ? 'happy' : null, h:sprH(k.look, .45), seed:k.seed}); }));
  }
  // caminhão das entregas (na rua) e o pedido em cima dele
  if(deliv){
    const dx = deliv.x, dy = DELIV.y;
    box(dx, dy - .4, dx + DELIV.len, dy + .4, 50, () => ART.truck(c, dx, dy, DELIV.len, time, deliv.phase !== 'wait'));
    if(deliv.phase === 'wait') over.push(() => {
      const [sx, sy] = P(dx + DELIV.len / 2, dy, 92);
      if(!deliv.read){ const b = Math.sin(time * 5) * 3; ART.rr(c, sx - 14, sy - 18 + b, 28, 32, 5, '#FFFBEB', ART.OUT, 2); c.font = '18px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('📝', sx, sy - 2 + b); c.textBaseline = 'alphabetic'; }
      else {
        const rest = deliv.items.filter(l => l.got < l.n), lh = 16, w = 108, h = rest.length * lh + 10;
        ART.rr(c, sx - w / 2, sy - h, w, h, 7, '#FFFBEB', ART.OUT, 2);
        c.font = '800 12px Nunito, sans-serif'; c.textAlign = 'left'; c.fillStyle = '#7C2D12';
        rest.forEach((l, i) => c.fillText(`${l.n - l.got} ${DWORD[l.k][l.n - l.got === 1 ? 0 : 1]}`, sx - w / 2 + 8, sy - h + 17 + i * lh));
      }
      // paciência do caminhão
      const k = Math.max(0, deliv.left / DELIV.wait);
      ART.rr(c, sx - 22, sy + 4, 44, 5, 2.5, 'rgba(31,41,55,.5)'); ART.rr(c, sx - 22, sy + 4, 44 * k, 5, 2.5, k > .3 ? '#69C442' : '#F59E0B');
    });
  }
  dirts.forEach(d => { if(vis(d.x, d.y)) pt(d.x, d.y, 1, () => { const [sx, sy] = P(d.x, d.y); ART.dirt(c, sx, sy, d.v, time); }); });
  wletters.forEach(Lt => pt(Lt.x, Lt.y, 90, () => ART.letter(c, Lt, time)));
  customers.forEach(cu => { if(vis(cu.x, cu.y)) pt(cu.x, cu.y, 80, () => {
    const [sx, sy] = P(cu.x, cu.y);
    const bk = cu.basket.length ? cu.basket : null;
    if(!ART.sprite(c, cu.look, sx, sy, {t:cu.t, mode:cu.walk ? 'walk' : 'idle', dir:cu.dir, back:cu.back, mood:cu.mood, h:sprH(cu.look, .45), seed:cu.seed || 0, basket:bk, bhide:cu.bhide, squash:cu.squash}))
      ART.critter(c, sx, sy, {look:'urso', shirt:cu.shirt, t:cu.t, walk:cu.walk, dir:cu.dir, back:cu.back, basket:bk});
    if(cu.mood) over.push(() => ART.bubble(c, sx, sy, null, cu.mood, time));
    // pedido do cliente: depois do 1º nível do Desafio das Palavras, vem escrito (MAÇÃ) em vez da figura
    else if(cu.state === 'shelf' && cu.wait > .6){ const it = cu.list[cu.li].item; over.push(() => readsWords() && DWORD[it] ? ART.bubbleWord(c, sx, sy, dShort(it), time) : ART.bubble(c, sx, sy, it, null, time)); }
    else if(cu.state === 'queue' && cu.payWait > 1 && cu.reg && !cu.reg.prog) over.push(() => ART.bubble(c, sx, sy, 'dinheiro', null, time));   // "quero pagar!"
    if(cu.state === 'queue' && cu.patT > 3 && cu.reg && !cu.reg.prog) over.push(() => ART.patience(c, sx + 26, sy - 40, cu.patT / PATIENCE, time));

  }); });
  workers.forEach(w => pt(w.x, w.y, 90, () => {
    const [sx, sy] = P(w.x, w.y);
    const mode = w.sleep ? 'idle' : w.walk ? 'walk' : w.mode || (w.role === 'caixa' && w.reg && w.reg.prog > 0 ? 'cash' : 'idle');
    const who = workerWho(w);
    if(!ART.sprite(c, who, sx, sy, {t:w.t, dir:w.dir, back:w.back, mode, carry:w.carry, sleep:w.sleep, h:sprH(who, .4), seed:w.seed, hide:w.hide, squash:w.squash, sway:w.sway}))
      ART.monkey(c, sx, sy, {t:w.t, dir:w.dir, back:w.back && !w.sleep, mode, carry:w.carry, uniform:MM.ROLES[w.role].color, fur:'#B07A45', sleep:w.sleep, s:.92, seed:w.seed});
    const lv = w.data.lvl;
    over.push(() => { c.font = '800 10px Nunito, sans-serif'; c.textAlign = 'center'; c.fillStyle = '#fff'; c.strokeStyle = ART.OUT; c.lineWidth = 3;
      c.strokeText(MM.ROLES[w.role].icon + ' ' + lv, sx, sy + 13); c.fillText(MM.ROLES[w.role].icon + ' ' + lv, sx, sy + 13); });
  }));
  pt(player.x, player.y, 90 + player.carry.length * 9, () => {
    const [sx, sy] = P(player.x, player.y);
    // anel embaixo do jogador
    ART.ell(c, sx, sy, 20, 9, null, 'rgba(255,255,255,.75)', 2.5);
    const mode = player.actT > 0 ? player.act : player.moving ? (mm.speed() > 4.4 ? 'run' : 'walk') : 'idle';
    if(!ART.sprite(c, HERO(), sx, sy, {t:time, dir:player.dir, back:player.back && player.actT <= 0, mode, carry:player.carry, h:HPLAYER(), acc:G.hat, hide:player.hide, squash:player.squash, sway:player.sway, turn:player.turnT > 0 ? 1 - player.turnT / .16 : 0}))
      ART.monkey(c, sx, sy, {t:time, dir:player.dir, back:player.back && player.actT <= 0, mode, carry:player.carry, hat:G.hat, uniform:'#F97316'});
    if(player.carry.length >= mm.cap()) over.push(() => { c.font = '800 12px Nunito, sans-serif'; c.textAlign = 'center'; c.fillStyle = '#fff'; c.strokeStyle = '#B91C1C'; c.lineWidth = 4; const yy = sy - 84 - player.carry.length * 8.5; c.strokeText('CHEIO', sx, yy); c.fillText('CHEIO', sx, yy); });
  });
  depthSort(list).forEach(o => o.f());
  over.forEach(f => f());
  flights.forEach(f => {
    const k = clamp(f.t / f.d, 0, 1), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    const b = f.to(), x = f.a[0] + (b[0] - f.a[0]) * e, y = f.a[1] + (b[1] - f.a[1]) * e - Math.sin(k * Math.PI) * f.arc;
    const sc = 1 + Math.sin(k * Math.PI) * .25;
    ART.item(c, f.item, x, y, f.size * sc);
  });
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
  if(G.gfx !== 'leve'){
    if(!vign || vign.w !== W || vign.h !== H){ const g = c.createRadialGradient(W / 2, H * .45, Math.min(W, H) * .45, W / 2, H * .5, Math.max(W, H) * .78); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(20,40,10,.22)'); vign = {g, w:W, h:H}; }
    c.fillStyle = vign.g; c.fillRect(0, 0, W, H);
  }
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
// ---------- ordem de desenho (profundidade) ----------
// Quem está mais "para trás" (x ou y menor) é desenhado antes. Um número só (x + y) erra com
// objetos compridos: o Chico atrás da ponta de uma prateleira aparecia na frente dela.
// Aqui cada coisa tem uma caixa no chão; quando duas se cobrem na tela, a caixa que fica
// inteira atrás da outra (em x ou em y) vai antes. Depois uma ordenação topológica.
function depthSort(list){
  const n = list.length;
  list.forEach(o => {
    o.k = (o.x0 + o.x1 + o.y0 + o.y1) / 2;
    const l = (o.x0 - o.y1) * ART.HW, r = (o.x1 - o.y0) * ART.HW;
    o.sl = l; o.sr = r; o.sb = (o.x1 + o.y1) * ART.HH; o.st = (o.x0 + o.y0) * ART.HH - o.h;
    o.before = null; o.mark = 0;
  });
  list.sort((a, b) => a.k - b.k);
  for(let i = 0; i < n; i++){
    const a = list[i];
    for(let j = i + 1; j < n; j++){
      const b = list[j];
      if(a.sr <= b.sl || b.sr <= a.sl || a.sb <= b.st || b.sb <= a.st) continue;   // não se cobrem na tela
      const aBack = a.x1 <= b.x0 + 1e-3 || a.y1 <= b.y0 + 1e-3;
      const bBack = b.x1 <= a.x0 + 1e-3 || b.y1 <= a.y0 + 1e-3;
      if(aBack && !bBack) (b.before || (b.before = [])).push(a);
      else if(bBack && !aBack) (a.before || (a.before = [])).push(b);
    }
  }
  const out = [];
  const visit = o => {
    if(o.mark) return; o.mark = 1;
    if(o.before) o.before.forEach(visit);
    out.push(o);
  };
  list.forEach(visit);
  return out;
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
    const free1 = r.find(x => !workers.some(w => w.role === 'caixa' && w.reg === x));
    return free1 && !free1.playerCashier ? [free1.cashier[0] + .5, free1.cashier[1] + .5, 70] : null;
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
  // a simulação só anda durante o jogo e com nenhum painel aberto (Pausa, Palavras, Melhorias...):
  // no menu inicial e nos painéis o mercado fica congelado, sem perder nada
  const sim = state === 'play' && !panelOpen();
  if(state === 'play') movePlayer(dt);
  if(sim){
    offer = null;
    G.playT += dt;
    if(G.bonusT > 0){ G.bonusT = Math.max(0, G.bonusT - dt); }
    playerInteract(dt);
    updatePads(dt);
    updateDelivery(dt);
    updateTraffic(dt);
    updateParkKids(dt);
    updateLetters(dt);
    updateDirt(dt);
    updateProduction(dt);
    updateCustomers(dt);
    updateWorkers(dt);
    // (sem aviso de prateleira vazia: o cliente mostra no balão o que quer)
    if((dailyT -= dt) <= 0){ dailyT = 5; if(dailyRenew()) paintDailyDot(); }
  }
  if(player.actT > 0) player.actT -= dt;
  for(let i = flights.length - 1; i >= 0; i--){ const f = flights[i]; f.t += dt; if(f.t >= f.d){ flights.splice(i, 1); if(f.onLand) f.onLand(); } }
  // pilha balançando (mola), amassadinho e virada
  [player, ...workers, ...customers].forEach(a => {
    const svx = ((a.vx || 0) - (a.vy || 0)) * ART.HW;
    a.swayV = (a.swayV || 0) + ((-svx * .03 - (a.sway || 0)) * 60 - (a.swayV || 0) * 7) * dt;
    a.sway = clamp((a.sway || 0) + a.swayV * dt, -10, 10);
    if(a.squash > 0) a.squash = Math.max(0, a.squash - dt * 4);
  });
  if(player.turnT > 0) player.turnT -= dt;
  // poeirinha quando corre
  if(state === 'play' && player.moving){ player.dustT = (player.dustT || 0) - dt; if(player.dustT <= 0){ player.dustT = mm.speed() > 4.4 ? .12 : .22; parts.push({x:player.x - (player.vx || 0) * .05, y:player.y - (player.vy || 0) * .05, z:2, vx:-(player.vx || 0) * .08, vy:-(player.vy || 0) * .08, vz:rnd(20, 50), t:0, life:.45, col:'rgba(255,255,255,.75)', r:rnd(3, 5), kind:'puff'}); } }
  parts.forEach(p => { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vz -= 400 * dt; if(p.z < 0){ p.z = 0; p.vz *= -.3; p.vx *= .5; p.vy *= .5; } });
  parts = parts.filter(p => p.t < p.life);
  floats.forEach(f => f.t += dt); floats = floats.filter(f => f.t < 1.2);
  flyers.forEach(f => f.t += dt); flyers = flyers.filter(f => f.t < f.d);
  if(banner){ banner.t -= dt; if(banner.t <= 0) banner = null; }
  paintBanner();
  paintAct();
  hud.bonus.hidden = !(G.bonusT > 0);
  if(G.bonusT > 0){ const bt = `x2 ${Math.ceil(G.bonusT)}s`; if(hud.bonus.dataset.t !== bt){ hud.bonus.dataset.t = bt; hud.bonus.innerHTML = `<img class="mm-ico" src="assets/images/mercadinho/ui/ic-bonus.webp" alt="">${bt}`; } }
  checkMission();
  // câmera
  if(!zoomNow) zoomNow = zoomGoal();
  zoomNow += (zoomGoal() - zoomNow) * Math.min(1, dt * 1.5);
  if(camFocus && (camFocus.t -= dt) <= 0) camFocus = null;
  applyScale();
  const [px, py] = camFocus ? P(camFocus.x, camFocus.y) : P(player.x, player.y), ck = Math.min(1, dt * (camFocus ? 2.5 : 6));
  cam.x += (px - cam.x) * ck; cam.y += (py - 30 - cam.y) * ck;
  saveT += dt;
  if(saveT > 4){ saveT = 0; if(dirty || state === 'play') save(); }
}
// cliente parado numa prateleira vazia: avisa o que falta (de vez em quando, sem atrapalhar outro aviso)
let emptyT = 4;
function warnEmpty(dt){
  if((emptyT -= dt) > 0) return;
  emptyT = 1;
  const c = customers.find(c => c.state === 'shelf' && c.wait > 1.2 && c.list && c.list[c.li]);
  if(!c || banner) return;
  const it = c.list[c.li].item, s = places.find(p => p.owned && p.kind === 'shelf' && p.item === it);
  if(!s || s.stock > 0) return;
  const f = places.find(p => p.owned && p.kind === 'field' && p.item === it), m = places.find(p => p.owned && p.kind === 'machine' && p.item === it);
  showBanner(`📦 A ${s.name.toLowerCase()} está vazia! ${f ? 'Colha mais e abasteça a prateleira.' : m ? 'Faça mais na ' + m.name.toLowerCase() + '.' : 'Abasteça a prateleira.'}`, 3);
  emptyT = 12;
}
let dailyT = 0;
let offer = null, lastOffer = '';
const actBtn = $('mmAct');
// onde o botão verde fica: logo acima da coisa (barraca ABC, caminhão, placa); senão, logo acima da cabeça
function actAnchor(o){
  if(o.kind === 'booth'){ const b = places.find(p => p.kind === 'booth' && p.owned); if(b) return P(b.x + b.w / 2, b.y + b.h / 2, 76); }
  if(o.kind === 'deliv' && deliv){
    const [sx, sy] = P(deliv.x + DELIV.len / 2, DELIV.y, 92);
    const h = deliv.read ? deliv.items.filter(l => l.got < l.n).length * 16 + 10 : 22;
    return [sx, sy - h - 2];
  }
  if(o.kind === 'pad' && o.p) return P(o.p.x + o.p.w / 2, o.p.y + o.p.h / 2, 58);
  const stack = G.hero === 'macaco' && player.carry.length ? Math.min(player.carry.length, 10) * 7 + 8 : 0;
  return P(player.x, player.y, HPLAYER() + 14 + stack);
}
function paintAct(){
  if(!actBtn) return;
  const o = state === 'play' && !panelOpen() ? offer : null;
  let txt = '';
  if(o && o.kind === 'booth') txt = '🔤 Abrir o Desafio das Palavras';
  else if(o && o.kind === 'deliv') txt = deliv && deliv.read ? '📝 Ver o bilhete' : '📝 Ler o bilhete';
  else if(o && o.kind === 'shop') txt = `🛍️ Entrar na ${o.p.name}`;
  else if(o && o.kind === 'lock') txt = `🔒 ${o.p.name}<b>Antes: ${o.need}</b>`;
  else if(o && o.kind === 'esc') txt = `✏️ Escrever ${o.w}<b>ganhe 💰 ${escPrize(o.w)}</b>`;
  else if(o && o.kind === 'pad'){
    const gm = o.p.gems ? ' + 💎 ' + o.p.gems : '', have = Math.floor(G.money);
    // dinheiro que não dá para tudo: a criança escolhe guardar na placa (o resto paga depois)
    txt = have >= o.left ? `🏗️ Construir ${o.p.name}<b>💰 ${o.left}${gm}</b>`
      : have > 0 ? `🏗️ Guardar 💰 ${have} na placa<b>${o.p.name}: faltam 💰 ${o.left}</b>`
      : `🏗️ ${o.p.name}<b>Faltam 💰 ${o.left}</b>`;
  }
  if(txt !== lastOffer){ lastOffer = txt; actBtn.innerHTML = txt; actBtn.hidden = !txt; actBtn.classList.toggle('off', !!(o && ((o.kind === 'pad' && G.money <= 0) || o.kind === 'lock'))); }
  if(txt){ const [sx, sy] = actAnchor(o); actBtn.style.left = clamp((sx - cam.x) * scale + W / 2, 110, W - 110) + 'px'; actBtn.style.top = clamp((sy - cam.y) * scale + H / 2, 90, H - 60) + 'px'; }
}
function useAct(){
  const o = offer; if(!o || state !== 'play' || panelOpen()) return;
  if(o.kind === 'booth') openPanel('edu');
  else if(o.kind === 'deliv') openDeliv();
  else if(o.kind === 'shop') openShop(o.p);
  else if(o.kind === 'esc') openEsc(o);
  else if(o.kind === 'pad' && G.money > 0){ o.p.go = true; sfx('coin'); }
}
if(actBtn) actBtn.addEventListener('click', e => { e.stopPropagation(); useAct(); });
let lastBanner = null;
function paintBanner(){
  const el = $('mmBanner');
  if(banner !== lastBanner){
    lastBanner = banner;
    if(banner){ el.textContent = banner.text; el.className = 'mm-banner show ' + (banner.kind || ''); }
    else el.className = 'mm-banner';
  }
}
// um erro num quadro não pode parar o jogo: o próximo quadro já fica marcado antes,
// e o erro fica guardado (aparece no fim do menu Pausa) para descobrir a causa
let frameErr = null;
function frame(ts){
  requestAnimationFrame(frame);
  const dt = Math.min(.05, (ts - last) / 1000 || 0); last = ts;
  try { update(dt); } catch(e){ noteErr('u', e); }
  try { drawScene(); } catch(e){ noteErr('d', e); try { if(ctx.reset) ctx.reset(); } catch(_){} }
}
function noteErr(where, e){
  const t = where + ': ' + (e && e.message || e) + ' ' + String(e && e.stack || '').split(String.fromCharCode(10)).slice(1, 3).map(x => x.trim()).join(' | ');
  if(frameErr === t) return;
  frameErr = t; console.error(e);
  try { localStorage.setItem('mm-err', t.slice(0, 400)); } catch(_){}
  // aparece pequeno no canto da tela do jogo, para a foto mostrar o erro
  let box = $('mmErrBox');
  if(!box){ box = document.createElement('div'); box.id = 'mmErrBox'; box.className = 'mm-errbox'; gw.appendChild(box); }
  box.textContent = '⚠️ ' + t.slice(0, 220);
}
// erros fora do desenho (botões, painéis, Desafio das Palavras) também ficam anotados
window.addEventListener('error', e => noteErr('w', e.error || e.message));
window.addEventListener('unhandledrejection', e => noteErr('p', e.reason));

// ============================================================
// controles
// ============================================================
addEventListener('keydown', e => {
  if(state !== 'play') return;
  if(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)){ keys[e.code] = true; e.preventDefault(); }
  if((e.code === 'Enter' || e.code === 'Space') && offer && !panelOpen()){ useAct(); e.preventDefault(); }
  if(e.code === 'Escape'){ if(panelOpen()) closePanel(); else openPanel('menu'); }
});
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { for(const k in keys) keys[k] = false; joy.on = false; });
cv.addEventListener('pointerdown', e => {
  if(state !== 'play' || panelOpen()) return;
  unlockSound();
  const r = stage.getBoundingClientRect();
  joy.on = true; joy.id = e.pointerId; joy.ox = joy.x = e.clientX - r.left; joy.oy = joy.y = e.clientY - r.top; joy.t0 = performance.now(); joy.max = 0;
  cv.setPointerCapture(e.pointerId);
  $('mmTouchTip').classList.remove('show');
});
cv.addEventListener('pointermove', e => { if(joy.on && e.pointerId === joy.id){ const r = stage.getBoundingClientRect(); joy.x = e.clientX - r.left; joy.y = e.clientY - r.top; joy.max = Math.max(joy.max, Math.hypot(joy.x - joy.ox, joy.y - joy.oy)); } });
const endJoy = e => { if(e.pointerId === joy.id) joy.on = false; };
// toque rápido sem arrastar = andar até o lugar tocado
cv.addEventListener('pointerup', e => { const tap = joy.on && e.pointerId === joy.id && joy.max < 12 && performance.now() - joy.t0 < 450; endJoy(e); if(tap && state === 'play' && !panelOpen()){ if(placing) placeAt(joy.ox, joy.oy); else tapTo(joy.ox, joy.oy); } });
cv.addEventListener('pointercancel', endJoy);
let soundOn = false;
function unlockSound(){ if(soundOn) return; soundOn = true; try{ typeof unlockAudio === 'function' && unlockAudio(); }catch(e){} sfx('put'); }

// ---------- entrar e sair do jogo ----------
function enterPlay(){
  unlockSound();
  gw.classList.add('mm-playing');
  // tela cheia só pelo botão "Tela cheia" (2026-12-08)
  $('mmStart').classList.remove('show');
  $('mmHud').hidden = false;
  state = 'play';
  if(!G.intro){ G.intro = true; if(!TOUCH) $('mmTouchTip').textContent = '⌨️ Use as setas ou W A S D para andar (ou arraste com o mouse)'; $('mmTouchTip').classList.add('show'); setTimeout(() => $('mmTouchTip').classList.remove('show'), 6000); }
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
$('mmPlaceX').addEventListener('click', e => { e.stopPropagation(); placing = null; paintPlacing(); });
document.addEventListener('keydown', e => { if(e.key === 'Escape' && placing){ placing = null; paintPlacing(); } });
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
  if($('mmStartInfo')) $('mmStartInfo').innerHTML = has ? `💰 ${Math.floor(G.money)} · 💎 ${G.gems} · 🏪 ${G.owned.length} lugares · 📚 ${(G.edu.words || 0)} palavras` : 'Colha, abasteça, venda e forme palavras para o mercado crescer!';
  const pill = $('mmWordsPill'); if(pill){ const n = G.edu.words || 0; pill.textContent = `🔤 ${n} ${n === 1 ? 'palavra' : 'palavras'}`; }
}

// recomeçar: apaga tudo e volta ao começo. Para a criança não apagar sem querer, um adulto resolve uma conta.
function resetAsk(btn){
  const box = $('mmResetBox'); if(!box) return;
  const a = 3 + Math.floor(Math.random() * 7), b = 4 + Math.floor(Math.random() * 6);
  btn.hidden = true; box.hidden = false;
  box.innerHTML = `<b>⚠️ Recomeçar do início</b>
    <p>Isso apaga <b>tudo</b>: dinheiro, 💎, lugares, equipe, melhorias, casa, carro, jardim, missões e palavras. O mercado volta ao começo e não dá para desfazer.</p>
    <p class="mm-reset-q">Para confirmar, um adulto resolve a conta:<span>${a} × ${b} = </span><input type="number" inputmode="numeric" id="mmResetAns" aria-label="Resultado da conta" autocomplete="off"></p>
    <p class="mm-reset-err" id="mmResetErr" hidden>Conta errada. Tente de novo!</p>
    <div class="mm-reset-btns"><button type="button" class="mm-big mm-alt" id="mmResetNo">Cancelar</button><button type="button" class="mm-big mm-danger" id="mmResetYes">🗑️ Apagar tudo</button></div>`;
  const inp = $('mmResetAns'); setTimeout(() => inp.focus(), 50);
  const go = () => {
    if(parseInt(inp.value, 10) === a * b){ resetGame(); return; }
    $('mmResetErr').hidden = false; inp.value = ''; box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake'); sfx('bad');
  };
  $('mmResetYes').addEventListener('click', go);
  inp.addEventListener('keydown', e => { e.stopPropagation(); if(e.key === 'Enter') go(); });
  $('mmResetNo').addEventListener('click', () => { box.hidden = true; box.innerHTML = ''; btn.hidden = false; });
}
function resetGame(){ resetting = true; Store.clear(); location.reload(); }

// ============================================================
// começo
// ============================================================
makeDecor();
syncPlaces();
restoreLive();
G.workers.forEach(d => addWorker(d, false));
if(Array.isArray(G.carry)) player.carry = G.carry.filter(k => MM.PRODUCTS[k]).slice(0, 20);
workers.forEach(w => { if(w.role !== 'caixa'){ const s = freeTileNear(13.5, 15.5, 0, 3); if(s){ w.x = s[0]; w.y = s[1]; } } });
// produtos que estavam na mão da equipe: voltam para a prateleira do produto ou para o depósito
G.workers.forEach(d => { (d.carry || []).forEach(it => {
  const s = places.find(p => p.owned && p.kind === 'shelf' && p.item === it && p.stock < MM.SHELF_MAX);
  if(s) s.stock++; else if(owned('depot')) G.depot[it] = Math.min(depotEach(), (G.depot[it] || 0) + 1);
}); d.carry = []; });
setupSoundButton(); setupFullscreen();
MMEdu.init(G, {reward, save:() => { dirty = true; save(); }, sfx, emit:(e, n) => emit(e, n), paint:paintHud, close:closePanel, spawnLetter:ch => spawnLetter(ch)});
resize(); snapCam(); paintHud(); paintStart();
requestAnimationFrame(frame);

// para os testes
window.MMG = {courierNeed, traffic, get parkKids(){ return parkKids; }, get deliv(){ return deliv; }, openDeliv, get G(){ return G; }, player, places, byId, get customers(){ return customers; }, get workers(){ return workers; }, get wletters(){ return wletters; }, update, drawScene, openPanel, closePanel, enterPlay, hire, buildPlace, spawnLetter, save, findPath, goTo, stepAgent, get state(){ return state; }, keys, resetGame, isBlocked, reward, emit, dailyRenew, tapTo, tappedPlace, nearestBeside, get cam(){ return cam; }, get scale(){ return scale; }, get panel(){ return currentPanel; }};
})();
