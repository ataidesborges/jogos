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
// "Voltar": volta para o jogo de onde veio (ou para a página inicial)
function goBack(){
  let ref = '';
  try{ const u = new URL(document.referrer); if(u.origin === location.origin && !/loja\.html$/.test(u.pathname)) ref = u.href; }catch(e){}
  location.href = ref || 'index.html';
}
function showQuiz(){ goBack(); }
function showPicker(){ goBack(); }

setupShop();
showShop();
