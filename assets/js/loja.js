// ============================================================
// Loja da Turma (loja.html): a mesma loja da Tabuada Aventura, sozinha.
// Aqui só ficam as peças que a loja espera da página do jogo.
// (depende de shared-utils.js, ta-personagens.js e ta-loja.js)
// ============================================================
const $ = id => document.getElementById(id);
const CHAR_KEY = 'fp-tabuada-personagem';
const CHARS = [
  {id:'capivara', name:'Capivara'},
  {id:'tatu', name:'Tatu-bola'},
  {id:'robo', name:'Robozinho'},
];
let charId = (()=>{ try{ return localStorage.getItem(CHAR_KEY); }catch(e){ return null; } })();
if(!CHARS.some(c => c.id === charId)) charId = null;
const taRun = {hidden:true}, taQuiz = {}, taPick = {};
const taTrackChar = document.createElement('canvas');
let nextTimer = 0;
function stopRun(){}
function tone(freqs, dur, type, vol){
  if(!audioEnabled) return;
  try{
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    if(audioCtx.state !== 'running') audioCtx.resume();
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = type || 'square';
    o.connect(g); g.connect(audioCtx.destination);
    const t = audioCtx.currentTime;
    freqs.forEach((f, i) => o.frequency.setValueAtTime(f, t + i * dur / freqs.length));
    g.gain.setValueAtTime(vol || .05, t);
    g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.start(t); o.stop(t + dur);
  }catch(e){}
}
// "Voltar": volta para o jogo de onde veio (ou para a página inicial).
// O jogo guarda de onde a criança saiu (shared-utils.js); se não tiver, usa o
// endereço anterior. O botão mostra o nome do jogo, para as menores saberem.
function backTarget(){
  try{
    const d = JSON.parse(sessionStorage.getItem('tt-loja-de') || 'null');
    if(d && d.url && !/loja\.html/.test(d.url)) return d;
  }catch(e){}
  try{
    const u = new URL(document.referrer);
    if(u.origin === location.origin && !/loja\.html$/.test(u.pathname) && !/index\.html$|\/$/.test(u.pathname)) return {url:u.href, name:''};
  }catch(e){}
  return null;
}
function goBack(){
  const t = backTarget();
  location.href = t ? t.url : 'index.html';
}
(function backLabels(){
  const t = backTarget();
  const btn = document.getElementById('taShopClose');
  if(btn) btn.textContent = t ? `◀ Voltar ao jogo${t.name ? ': ' + t.name : ''}` : '◀ Voltar ao início';
  // o mesmo botão também lá em cima, para não precisar rolar a loja inteira
  const shop = document.getElementById('taShop');
  if(btn && shop && !document.getElementById('taShopTopBack')){
    const top = btn.cloneNode(true);
    top.id = 'taShopTopBack';
    top.classList.add('shop-top-back');
    top.addEventListener('click', goBack);
    shop.insertBefore(top, shop.firstChild);
  }
  // o botão redondo do canto também volta para o jogo
  const fab = document.querySelector('.home-fab');
  if(fab && t){ fab.href = t.url; fab.title = 'Voltar ao jogo'; fab.setAttribute('aria-label', 'Voltar ao jogo'); fab.querySelector('span').textContent = '◀'; }
})();
function showQuiz(){ goBack(); }
function showPicker(){ goBack(); }

setupShop();
showShop();
