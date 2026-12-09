// ============================================================
// Turma do Tio Tatá: o personagem da criança em TODOS os jogos.
//  • Ela escolhe Capivara, Tatu-bola ou Robozinho (a escolha vale no site todo).
//  • Cada acerto nos jogos dá moedas (metade dos pontos) e cada erro tira 5. Elas vão para a
//    mesma carteira da Tabuada Aventura. Na loja (loja.html) as moedas viram
//    roupas e acessórios, que o personagem usa em todos os jogos.
//  • Nos jogos, o personagem aparece na barra de cima, comemora os acertos e
//    fica triste nos erros. Tocar nele troca de personagem.
// (depende de shared-utils.js e ta-personagens.js; usa as mesmas chaves da loja)
// ============================================================
(function(){
const CHAR_KEY = 'fp-tabuada-personagem';
const WALLET_KEY = 'fp-tabuada-moedas';
const EQUIP_KEY = 'fp-tabuada-visual';
const LIST = [
  {id:'capivara', name:'Capivara'},
  {id:'tatu', name:'Tatu-bola'},
  {id:'robo', name:'Robozinho'},
];
const get = k => { try{ return localStorage.getItem(k); }catch(e){ return null; } };
const set = (k, v) => { try{ localStorage.setItem(k, v); }catch(e){} };
const NO_COINS = PAGE_ID === 'tabuada-aventura'; // lá as moedas vêm da corrida

// as roupas compradas na loja (a loja tem a sua própria função quando está aberta)
if(typeof window.shopEquipOf !== 'function'){
  window.shopEquipOf = id => { try{ return (JSON.parse(get(EQUIP_KEY)) || {})[id] || {}; }catch(e){ return {}; } };
}

const T = window.Turma = {
  list: LIST,
  charId(){ const id = get(CHAR_KEY); return LIST.some(c => c.id === id) ? id : null; },
  setChar(id){ set(CHAR_KEY, id); refresh(); document.dispatchEvent(new CustomEvent('turma:char', {detail:id})); },
  name(id){ return (LIST.find(c => c.id === id) || LIST[0]).name; },
  wallet(){ return +(get(WALLET_KEY) || 0); },
  addCoins(n){
    if(!n) return;
    const before = T.wallet(), after = Math.max(0, before + n);
    if(after === before) return; // sem moedas não dá para perder mais
    set(WALLET_KEY, after);
    renderCoins(true);
    floatCoins(after - before);
  },
  // o personagem comemora (true) ou fica tristinho (false)
  react(ok){ mood = ok ? 'win' : 'hurt'; moodT = 0; startAnim(); },
  pick: openPicker,
};

// ---------- moedas a cada acerto ----------
if(typeof addPoints === 'function' && !NO_COINS){
  const orig = addPoints;
  window.addPoints = addPoints = function(n){
    orig.apply(this, arguments);
    if(n > 0) T.addCoins(Math.max(1, Math.round(n / 2)));
  };
}
// acerto/erro (todos os jogos tocam o "ping")
if(typeof ping === 'function'){
  const origPing = ping;
  window.ping = ping = function(success){
    origPing.apply(this, arguments);
    T.react(!!success);
  };
}

// ---------- tocar nas moedas: vai para a loja (em tela cheia) ----------
// Guarda de qual jogo saiu: o "Voltar ao jogo" da loja volta para ele.
function goShop(e){
  if(e) e.preventDefault();
  const h1 = document.querySelector('.page-head h1');
  try{ sessionStorage.setItem('tt-loja-de', JSON.stringify({url:location.pathname.split('/').pop() + location.search, name:h1 ? h1.textContent.trim() : ''})); }catch(err){}
  location.href = 'loja.html?fs=1';
}
T.goShop = goShop;
// as moedinhas soltas na barra de alguns jogos também levam à loja
document.addEventListener('click', e=>{
  const c = e.target.closest('.progress-row .turma-coins, a.turma-go-shop');
  if(c && !c.closest('.turma-pill')) goShop(e);
});

// ---------- o personagem na barra do jogo ----------
let pill = null, cv = null, mood = 'idle', moodT = 0, anim = 0, t0 = 0;
function buildPill(){
  if(document.body.dataset.turma === 'off' || document.body.dataset.turma === 'none') return;
  const row = document.querySelector('#gameWindow .progress-row') || document.querySelector('.progress-row');
  if(!row) return;
  pill = document.createElement('button');
  pill.type = 'button';
  pill.className = 'turma-pill';
  pill.title = 'Suas moedas: toque para ir à loja';
  pill.innerHTML = '<canvas width="40" height="40" aria-hidden="true"></canvas><span class="turma-coins"><i class="turma-coin" aria-hidden="true"></i><b data-turma-coins>0</b></span>';
  pill.addEventListener('click', goShop); // a loja também troca o personagem
  row.insertBefore(pill, row.firstChild);
  cv = pill.querySelector('canvas');
  draw(0);
}
function draw(t){
  if(!cv) return;
  const id = T.charId() || 'capivara';
  let state = 'idle', squash = null;
  if(mood === 'win'){ state = moodT < .9 ? 'win' : 'idle'; }
  if(mood === 'hurt'){ state = moodT < .9 ? 'hurt' : 'idle'; }
  const hop = mood === 'win' && moodT < .9 ? Math.abs(Math.sin(moodT * 7)) * 2.5 : 0;
  const shake = mood === 'hurt' && moodT < .6 ? Math.sin(moodT * 40) * 2 : 0;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  if(!cv._w){ cv._w = 40; cv.width = 40 * dpr; cv.height = 40 * dpr; }
  const c = cv.getContext('2d');
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.clearRect(0, 0, 40, 40);
  const s = {capivara:.62, tatu:.72, robo:.6}[id];
  const dx = {capivara:-8, tatu:-1, robo:0}[id];
  drawChar(c, id, 20 + dx * s + shake, 37 - hop, {t, state, eq:equipOf(id), happy: mood === 'win' && moodT < 1.2}, s, squash);
}
function startAnim(){
  if(!cv) return;
  cancelAnimationFrame(anim);
  t0 = performance.now();
  const loop = now => {
    moodT = (now - t0) / 1000;
    draw(moodT);
    if(moodT < 1.3) anim = requestAnimationFrame(loop);
    else { mood = 'idle'; draw(0); }
  };
  anim = requestAnimationFrame(loop);
}
function renderCoins(bump){
  document.querySelectorAll('[data-turma-coins]').forEach(el => {
    el.textContent = T.wallet().toLocaleString('pt-BR');
    if(bump){ el.parentElement.classList.remove('bump'); void el.offsetWidth; el.parentElement.classList.add('bump'); }
  });
}
function floatCoins(n){
  const from = pill || document.querySelector('.turma-shop-link');
  if(!from) return;
  const r = from.getBoundingClientRect();
  const f = document.createElement('div');
  f.className = 'turma-float';
  f.innerHTML = `${n > 0 ? '+' : '−'}${Math.abs(n)} <i class="turma-coin"></i>`;
  if(n < 0) f.classList.add('neg');
  f.style.left = (r.left + r.width / 2) + 'px';
  f.style.top = (r.top - 4) + 'px';
  document.body.appendChild(f);
  setTimeout(() => f.remove(), 1300);
}
function paintIcons(){
  const id = T.charId() || 'capivara';
  document.querySelectorAll('canvas[data-turma-icon]').forEach(cvs => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2), w = 30;
    cvs.width = w * dpr; cvs.height = w * dpr;
    const c = cvs.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, w);
    const s = {capivara:.47, tatu:.54, robo:.45}[id], dx = {capivara:-8, tatu:-1, robo:0}[id];
    drawChar(c, id, 15 + dx * s, 28, {t:0, state:'idle', eq:equipOf(id)}, s);
  });
}
function refresh(){ draw(0); renderCoins(); paintIcons(); }

// ---------- link da loja no topo ----------
function buildShopLink(){
  if(document.body.dataset.turma === 'none') return; // jogo com personagens próprios: sem a Loja da Turma
  const top = document.querySelector('.topbar-inner');
  if(!top || top.querySelector('.turma-shop-link')) return;
  const a = document.createElement('a');
  a.className = 'turma-shop-link';
  a.href = 'loja.html';
  a.title = 'Loja: troque moedas por roupinhas';
  a.innerHTML = '<span aria-hidden="true">🛒</span><span class="turma-shop-txt">Loja</span><span class="turma-coins"><i class="turma-coin" aria-hidden="true"></i><b data-turma-coins>0</b></span>';
  const back = top.querySelector('.back-link');
  if(back) top.insertBefore(a, back); else top.appendChild(a);
}

// ---------- escolher o personagem ----------
function openPicker(opts){
  opts = opts || {};
  document.getElementById('turmaPick')?.remove();
  const cur = T.charId();
  const m = document.createElement('div');
  m.id = 'turmaPick';
  m.className = 'turma-modal';
  m.innerHTML = `<div class="turma-box" role="dialog" aria-modal="true" aria-labelledby="turmaTitle">
    <h2 id="turmaTitle">${opts.title || 'Escolha seu personagem!'}</h2>
    <p>${opts.text || 'Ele joga com você em todos os jogos. Cada acerto dá moedas para comprar roupinhas na loja.'}</p>
    <div class="turma-list"></div>
    <div class="turma-actions">
      <a class="turma-go-shop" href="loja.html">🛒 Ir à loja <span class="turma-coins"><i class="turma-coin"></i><b data-turma-coins>0</b></span></a>
      ${cur ? '<button type="button" class="turma-close">Fechar</button>' : ''}
    </div>
  </div>`;
  const list = m.querySelector('.turma-list');
  const canv = [];
  LIST.forEach(ch => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'turma-char' + (ch.id === cur ? ' chosen' : '');
    b.innerHTML = `<canvas width="120" height="110" aria-hidden="true"></canvas><span>${ch.name}</span>`;
    b.addEventListener('click', () => {
      T.setChar(ch.id);
      try{ ping(true); }catch(e){}
      say(`${ch.name}! Vamos jogar!`, 1);
      close();
      if(opts.onPick) opts.onPick(ch.id);
    });
    list.appendChild(b);
    canv.push([b.querySelector('canvas'), ch.id]);
  });
  (document.querySelector('#gameWindow.is-fs .fs-layer') || document.body).appendChild(m);
  renderCoins();
  const closeBtn = m.querySelector('.turma-close');
  if(closeBtn) closeBtn.addEventListener('click', close);
  m.addEventListener('click', e => { if(e.target === m && cur) close(); });
  let a = 0;
  const st = performance.now();
  const loop = now => {
    if(!m.isConnected) return;
    const t = (now - st) / 1000;
    canv.forEach(([cvs, id], i) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if(!cvs._w){ cvs._w = 1; cvs.width = 120 * dpr; cvs.height = 110 * dpr; }
      const c = cvs.getContext('2d');
      c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, 120, 110);
      const s = {capivara:1.55, tatu:1.8, robo:1.5}[id], dx = {capivara:-8, tatu:-1, robo:0}[id];
      const hop = Math.max(0, Math.sin(t * 3 + i * 2)) * 6;
      drawChar(c, id, 60 + dx * s, 100 - hop, {t, state: hop > 1 ? 'run' : 'idle', eq:equipOf(id)}, s);
    });
    a = requestAnimationFrame(loop);
  };
  a = requestAnimationFrame(loop);
  function close(){ cancelAnimationFrame(a); m.remove(); }
}

// ---------- começar ----------
function init(){
  buildShopLink();
  buildPill();
  renderCoins();
  paintIcons();
  // primeira vez no site: escolhe o personagem (os jogos com tela própria chamam Turma.pick)
  if(!T.charId() && document.body.dataset.turmaPick !== 'own' && document.body.dataset.turma !== 'none' && !NO_COINS) setTimeout(() => { if(!T.charId()) openPicker(); }, 600);
}
if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
window.addEventListener('storage', e => { if(e.key === WALLET_KEY || e.key === CHAR_KEY || e.key === EQUIP_KEY) refresh(); });
window.addEventListener('pageshow', refresh);
})();
