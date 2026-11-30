// ============================================================
// Utilidades compartilhadas — Tio Tatá - Jogos
// (depende de word-bank.js já ter sido carregado antes)
// ============================================================

// ---------- Todas as palavras (para o álbum de figurinhas) ----------
const ALL_WORDS = [...WORDS.facil, ...WORDS.medio];

// ---------- Ícones (traço simples, herdam a cor do texto) ----------
const ICONS = {
  soundOn:  '<path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/>',
  soundOff: '<path d="M11 5 6 9H3v6h3l5 4z"/><path d="m22 9-6 6"/><path d="m16 9 6 6"/>',
  expand:   '<path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3"/>',
  voiceOn:  '<path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 8.6 8.6 0 0 1-3.8-.9L3 21l1.9-5.2A8.4 8.4 0 0 1 12 3a8.4 8.4 0 0 1 9 8.5z"/><path d="M8 11h.01M12 11h.01M16 11h.01"/>',
  voiceOff: '<path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 8.6 8.6 0 0 1-3.8-.9L3 21l1.9-5.2A8.4 8.4 0 0 1 12 3a8.4 8.4 0 0 1 9 8.5z"/><path d="M3 3l18 18"/>',
  shrink:   '<path d="M8 3v3a2 2 0 0 1-2 2H3M21 8h-3a2 2 0 0 1-2-2V3M3 16h3a2 2 0 0 1 2 2v3M16 21v-3a2 2 0 0 1 2-2h3"/>',
};
function icon(name){
  return `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;
}

// ---------- Som ligado/desligado (lembrado entre visitas) ----------
let audioEnabled = localStorage.getItem('fp-som') !== 'off';

function setupSoundButton(){
  const btn = document.getElementById('soundBtn');
  if(!btn) return;
  const paint = ()=>{
    btn.innerHTML = icon(audioEnabled ? 'soundOn' : 'soundOff');
    btn.classList.toggle('muted', !audioEnabled);
    btn.setAttribute('aria-label', audioEnabled ? 'Desligar o som' : 'Ligar o som');
  };
  paint();
  btn.addEventListener('click', ()=>{
    audioEnabled = !audioEnabled;
    localStorage.setItem('fp-som', audioEnabled ? 'on' : 'off');
    paint();
    if(!audioEnabled) stopSpeech();
  });
}

// ---------- Voz ligada/desligada (só a fala; os efeitos sonoros continuam) ----------
// Os jogos que têm o botão #voiceBtn deixam a criança calar a voz. Mesmo com a
// voz desligada, o botão "ouvir" (quando a criança pede) ainda fala.
let voiceEnabled = localStorage.getItem('fp-voz') !== 'off';

function setupVoiceButton(){
  const btn = document.getElementById('voiceBtn');
  if(!btn) return;
  const paint = ()=>{
    btn.innerHTML = icon(voiceEnabled ? 'voiceOn' : 'voiceOff') + `<span>${voiceEnabled ? 'Voz' : 'Sem voz'}</span>`;
    btn.classList.toggle('muted', !voiceEnabled);
    btn.setAttribute('aria-pressed', String(!voiceEnabled));
    btn.title = voiceEnabled ? 'Desligar a voz que fala' : 'Ligar a voz que fala';
  };
  paint();
  btn.addEventListener('click', ()=>{
    voiceEnabled = !voiceEnabled;
    localStorage.setItem('fp-voz', voiceEnabled ? 'on' : 'off');
    paint();
    if(!voiceEnabled) stopSpeech();
    if(voiceEnabled) say('Voz ligada!', 1);
  });
}

// ---------- Fala (voz do navegador, sempre em português) ----------
// Escolhe a melhor voz em português que o aparelho tiver (as vozes "naturais"
// soam bem menos robóticas) e NUNCA usa voz em inglês: se o aparelho não tiver
// voz em português, o jogo fica em silêncio em vez de falar errado.
let ptVoice = null;
let voicesReady = false;

function scoreVoice(v){
  const name = v.name.toLowerCase();
  const lang = (v.lang || '').toLowerCase().replace('_', '-');
  let s = 0;
  if(lang === 'pt-br') s += 100;            // português do Brasil
  else if(lang.startsWith('pt')) s += 40;   // português de Portugal (melhor que inglês)
  else return -1;                           // qualquer outra língua: nunca
  if(/natural|neural|online|premium|enhanced|aprimorad/.test(name)) s += 50; // vozes naturais
  if(/francisca|thalita|leticia|letícia|brenda|giovanna|yara|elza|manuela/.test(name)) s += 25; // Edge (Microsoft)
  if(/google/.test(name)) s += 30;          // Chrome / Android
  if(/luciana|felipe|fernanda/.test(name)) s += 20; // iPhone / iPad / Mac
  if(/maria|daniel|heloisa|helena/.test(name) && !/natural|online/.test(name)) s -= 10; // antigas do Windows (robóticas)
  if(/daniel|antonio|antônio|felipe|ricardo/.test(name)) s -= 3; // empate: prefere voz feminina, como a da professora
  if(v.localService === false) s += 5;      // vozes na nuvem costumam ser melhores
  return s;
}

function pickVoice(){
  if(!('speechSynthesis' in window)) return;
  const voices = speechSynthesis.getVoices();
  if(!voices.length) return;
  voicesReady = true;
  let best = null, bestScore = -1;
  voices.forEach(v => { const s = scoreVoice(v); if(s > bestScore){ best = v; bestScore = s; } });
  ptVoice = best; // null se não houver nenhuma voz em português
  const btn = document.getElementById('soundBtn');
  if(btn) btn.title = ptVoice ? `Som ligado · voz: ${ptVoice.name}` : 'Este aparelho não tem voz em português';
}
if('speechSynthesis' in window){
  pickVoice();
  speechSynthesis.addEventListener ? speechSynthesis.addEventListener('voiceschanged', pickVoice)
                                   : (speechSynthesis.onvoiceschanged = pickVoice);
}

// ---------- Falas gravadas (voz do Piper, gratuita) ----------
// Todas as falas do site foram gravadas antes em arquivos de som
// (assets/audio/falas). Assim a voz funciona em qualquer tablet ou celular,
// mesmo sem voz em português no aparelho. Frases que não existem inteiras são
// montadas com pedaços gravados (números, palavras). Se faltar algum pedaço,
// usa a voz do navegador.
let falas = null; // texto normalizado -> nome do arquivo
try{
  fetch('assets/audio/falas.json', {cache:'no-cache'}).then(r => r.ok ? r.json() : null).then(j => { falas = j; }).catch(()=>{});
}catch(e){}
const FALAS_DIR = 'assets/audio/falas/';
const clipCache = new Map();
let speechToken = 0, speechSources = [];
let speechEndAt = 0, speechLoading = -1; // até quando a voz está falando (para o jogo esperar)
// quanto falta (ms) para a voz terminar de falar
function speechLeftMs(){
  let left = speechEndAt - performance.now();
  if(speechLoading === speechToken) left = Math.max(left, 400); // ainda carregando os pedaços
  if('speechSynthesis' in window && (speechSynthesis.speaking || speechSynthesis.pending)) left = Math.max(left, 300);
  return Math.max(0, left);
}

// iPhone/iPad: o áudio do jogo é "mídia" (toca mesmo com a chavinha do silencioso)
try{ if(navigator.audioSession) navigator.audioSession.type = 'playback'; }catch(e){}
let silentEl = null;
function unlockAudio(){
  try{
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    // 'interrupted' acontece no iPhone depois de ligação, bloqueio de tela ou outro app
    if(audioCtx.state !== 'running') audioCtx.resume();
    if(audioCtx.state !== 'running' || !unlockAudio.done){ // um somzinho vazio dentro do toque libera o áudio
      const s = audioCtx.createBufferSource(); s.buffer = audioCtx.createBuffer(1, 1, 22050);
      s.connect(audioCtx.destination); s.start(0); unlockAudio.done = true;
    }
    // iPhone antigo (sem audioSession): um <audio> mudo tocando faz o som sair mesmo no silencioso
    if(!navigator.audioSession && /iP(hone|ad|od)|Macintosh/.test(navigator.userAgent) && 'ontouchend' in document && !silentEl){
      silentEl = new Audio('assets/audio/silencio.mp3');
      silentEl.loop = true; silentEl.volume = 0; silentEl.setAttribute('playsinline', '');
      const p = silentEl.play(); if(p && p.catch) p.catch(()=>{ silentEl = null; });
    }
  }catch(e){}
}
document.addEventListener('visibilitychange', () => {
  if(document.visibilityState === 'visible' && audioCtx && audioCtx.state !== 'running') try{ audioCtx.resume(); }catch(e){}
});
['pointerdown', 'touchstart', 'touchend', 'click', 'keydown'].forEach(ev => document.addEventListener(ev, unlockAudio, {capture:true, passive:true}));

// ---------- iPhone/iPad: nada de zoom sem querer dentro dos jogos ----------
// O Safari ignora o "user-scalable=no": dois dedos nos botões (andar + pular)
// viram "pinça" e dois toques rápidos viram zoom. Dentro da janela do jogo, bloqueia.
(function noGameZoom(){
  const inGame = e => e.target && e.target.closest && e.target.closest('.game-window');
  ['gesturestart', 'gesturechange', 'gestureend'].forEach(ev =>
    document.addEventListener(ev, e => { if(inGame(e) || document.body.classList.contains('fs-lock')) e.preventDefault(); }, {passive:false}));
  document.addEventListener('touchmove', e => {
    if(e.touches.length > 1 && (inGame(e) || document.body.classList.contains('fs-lock'))) e.preventDefault();
  }, {passive:false});
  let lastEnd = 0;
  document.addEventListener('touchend', e => {
    const now = Date.now();
    // segundo toque rápido em área sem botão (fundo, canvas): não deixa virar zoom
    if(now - lastEnd < 350 && inGame(e) && !e.target.closest('button, a, input, select, textarea, [role="button"], .tile, .card')) e.preventDefault();
    lastEnd = now;
  }, {passive:false});
})();

const NUM_UNITS = ['zero','um','dois','três','quatro','cinco','seis','sete','oito','nove','dez','onze','doze','treze','catorze','quinze','dezesseis','dezessete','dezoito','dezenove'];
const NUM_TENS = ['','','vinte','trinta','quarenta','cinquenta','sessenta','setenta','oitenta','noventa'];
const NUM_HUND = ['','cento','duzentos','trezentos','quatrocentos','quinhentos','seiscentos','setecentos','oitocentos','novecentos'];
function numWords(n){
  if(n < 20) return NUM_UNITS[n];
  if(n < 100) return NUM_TENS[Math.floor(n / 10)] + (n % 10 ? ' e ' + NUM_UNITS[n % 10] : '');
  if(n === 100) return 'cem';
  if(n < 1000) return NUM_HUND[Math.floor(n / 100)] + (n % 100 ? ' e ' + numWords(n % 100) : '');
  if(n < 1000000){ const k = Math.floor(n / 1000), r = n % 1000; return (k === 1 ? 'mil' : numWords(k) + ' mil') + (r ? (r < 100 || r % 100 === 0 ? ' e ' : ' ') + numWords(r) : ''); }
  return String(n);
}
const AUDIO_EMOJI = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}\u{20E3}\u{2190}-\u{21FF}\u{2300}-\u{23FF}\u{25A0}-\u{25FF}]/gu;
function audioKey(t){ // igual ao script que gravou as falas
  return String(t).toLocaleLowerCase('pt-BR').replace(AUDIO_EMOJI, ' ')
    .replace(/\d+/g, d => ' ' + numWords(+d) + ' ')
    .replace(/[^a-zà-úç\s-]/g, ' ').replace(/(^|\s)-+|-+(\s|$)/g, ' ')
    .replace(/\s+/g, ' ').trim();
}
// divide o texto nos maiores pedaços gravados que existirem
function clipPlan(text){
  const w = audioKey(text).split(' ').filter(Boolean);
  const plan = []; let missing = 0, i = 0;
  while(i < w.length){
    let j = Math.min(w.length, i + 45);
    for(; j > i; j--){ const f = falas[w.slice(i, j).join(' ')]; if(f){ plan.push(f); break; } }
    if(j > i) i = j; else { missing++; i++; }
  }
  return {plan, missing};
}
function loadClip(id){
  if(!clipCache.has(id)){
    clipCache.set(id, fetch(FALAS_DIR + id + '.mp3').then(r => r.arrayBuffer())
      .then(b => new Promise((ok, no) => audioCtx.decodeAudioData(b, ok, no)))
      .catch(e => { clipCache.delete(id); throw e; }));
  }
  return clipCache.get(id);
}
function stopSpeech(){
  speechToken++;
  speechSources.forEach(s => { try{ s.stop(); }catch(e){} });
  speechSources = [];
  speechEndAt = 0;
  if('speechSynthesis' in window) try{ speechSynthesis.cancel(); }catch(e){}
}
function playClips(plan, text, rate){
  const token = ++speechToken;
  speechEndAt = 0; speechLoading = token;
  speechSources.forEach(s => { try{ s.stop(); }catch(e){} });
  speechSources = [];
  try{
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    if(audioCtx.state !== 'running') audioCtx.resume();
  }catch(e){ return false; }
  Promise.all(plan.map(loadClip)).then(bufs => {
    if(token !== speechToken) return;
    let t = audioCtx.currentTime + .03;
    bufs.forEach(b => {
      const s = audioCtx.createBufferSource(); s.buffer = b;
      s.connect(audioCtx.destination); s.start(t);
      speechSources.push(s);
      t += b.duration + .07;
    });
    speechEndAt = performance.now() + (t - audioCtx.currentTime) * 1000;
    speechLoading = -1;
  }).catch(()=>{
    // algum pedaço não carregou (internet ou arquivo velho no cache): usa a voz do aparelho
    if(token !== speechToken) return;
    speechLoading = -1;
    if(text) sayDevice(text, rate);
  });
  return true;
}

// force = true: fala mesmo com a voz desligada (quando a criança aperta "ouvir")
function say(text, rate, force){
  if(!audioEnabled || (!voiceEnabled && !force) || !text) return;
  if(falas){
    const {plan, missing} = clipPlan(text);
    if(missing) (window.falasFaltando = window.falasFaltando || []).push(text); // para conferir no teste
    // tudo gravado: usa as falas. Faltou pedaço e o aparelho não tem voz: fala o que tem.
    if(plan.length && (!missing || !ptVoice)){
      if('speechSynthesis' in window) try{ speechSynthesis.cancel(); }catch(e){}
      if(playClips(plan, text, rate)) return;
    }
  }
  stopSpeech();
  sayDevice(text, rate);
}
// voz do próprio aparelho (quando a fala não está gravada)
function sayDevice(text, rate){
  if(!('speechSynthesis' in window)) return;
  if(!voicesReady) pickVoice();
  if(!ptVoice){
    // as vozes ainda estão carregando: tenta de novo em instantes
    if(!voicesReady) setTimeout(()=>{ pickVoice(); if(ptVoice) sayDevice(text, rate); }, 400);
    return;
  }
  try{
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.voice = ptVoice;
    u.lang = ptVoice.lang;
    u.rate = rate;
    u.pitch = 1.05;
    speechSynthesis.speak(u);
  }catch(e){ /* fala indisponível, ignora */ }
}

// Palavras: sempre em minúsculas (em MAIÚSCULAS a voz às vezes soletra, como se fosse sigla)
function speak(text, force){
  say(String(text).toLocaleLowerCase('pt-BR'), 0.85, force);
}

// Sílabas soltas: escreve do jeito que se fala, para a voz não soletrar
// ("BA" virava "bê-á") nem ler em inglês. Ex.: BA → bá, CE → sé, GI → jí, HA → á.
const SYLLABLE_SAY = {
  A:'á', E:'é', I:'í', O:'ó', U:'ú',
  CE:'sé', CI:'sí', GE:'jé', GI:'jí',
  HA:'á', HE:'é', HI:'í', HO:'ó', HU:'ú',
  XA:'chá', XE:'ché', XI:'chí', XO:'chó', XU:'chú',
  QUE:'kê', QUI:'kí', GUE:'guê', GUI:'guí',
};
const ACUTE = {a:'á', e:'é', i:'í', o:'ó', u:'ú'};
function syllableToSpeech(syl){
  const up = String(syl).toUpperCase();
  if(SYLLABLE_SAY[up]) return SYLLABLE_SAY[up];
  const low = up.toLocaleLowerCase('pt-BR');
  if(/[áéíóúâêôãõ]/.test(low)) return low; // já tem acento (ex.: lão, péu)
  // uma só vogal no fim (ba, cho, gre, nha): põe acento nela → bá, chó, gré, nhá
  const m = low.match(/^([^aeiou]*)([aeiou])$/);
  if(m) return m[1] + ACUTE[m[2]];
  return low; // sílabas como bar, pin, pei, ão ficam como estão
}
function speakSyllable(syl){
  say(syllableToSpeech(syl), 0.8);
}

// ---------- Estrelas dos níveis (Fácil, Médio, Difícil) ----------
// Terminou um nível acertando 70% ou mais = ganha a estrela daquele nível.
// As estrelas aparecem nos botões de nível e nos cartões da página inicial.
const STARS_KEY = 'fp-estrelas';
const PAGE_ID = ((location.pathname.split('/').pop() || 'index').replace('.html', '')) || 'index';
function starsAll(){ try{ return JSON.parse(localStorage.getItem(STARS_KEY)) || {}; }catch(e){ return {}; } }
function starsSave(all){ try{ localStorage.setItem(STARS_KEY, JSON.stringify(all)); }catch(e){} }
function levelName(level){
  const b = document.querySelector(`.level-btn[data-level="${level}"]`);
  return b ? (b.childNodes[0].textContent || level).trim() : level;
}
function paintLevelStars(){
  const btns = [...document.querySelectorAll('.level-btn[data-level]')];
  if(!btns.length) return;
  const all = starsAll();
  const s = all[PAGE_ID] = all[PAGE_ID] || {got:{}};
  s.total = btns.length;
  starsSave(all);
  btns.forEach(b=>{
    const has = !!s.got[b.dataset.level];
    b.classList.toggle('has-star', has);
    let st = b.querySelector('.lv-star');
    if(has && !st){ st = document.createElement('span'); st.className = 'lv-star'; st.textContent = '★'; st.setAttribute('aria-hidden', 'true'); b.appendChild(st); }
    if(!has && st) st.remove();
  });
}
// botão embaixo dos níveis: apaga as estrelas e os pontos só DESTE jogo
const starsExtra = []; // jogos com estrelas em outro lugar: {count(), clear()}
const resetExtra = []; // outras coisas que o jogo zera junto: {count(), clear(), text(n)}
function setupStarsReset(){
  const levels = document.querySelector('.levels');
  if(!levels || !levels.querySelector('.level-btn[data-level]') || document.getElementById('starsReset')) return;
  const b = document.createElement('button');
  b.type = 'button';
  b.id = 'starsReset';
  b.className = 'stars-reset';
  b.textContent = '☆ Zerar estrelas e pontos deste jogo';
  b.addEventListener('click', resetThisGame);
  levels.after(b);
}
async function resetThisGame(){
  const got = (starsAll()[PAGE_ID] || {}).got || {};
  const stars = Object.keys(got).length + starsExtra.reduce((n, x) => n + x.count(), 0);
  const pts = gamePoints();
  // o Relâmpago e o Letra Voadora também guardam recordes
  const recordPrefix = {'relampago':'fp-relampago-', 'flappy-letras':'fp-flappy-recorde-'}[PAGE_ID];
  const records = recordPrefix ? Object.keys(localStorage).filter(k => k.startsWith(recordPrefix)) : [];
  const extras = resetExtra.map(x => [x, x.count()]).filter(([, n]) => n > 0);
  if(!stars && !pts && !records.length && !extras.length){
    if(resetThisGame.onEmpty){ resetThisGame.onEmpty(); return; }
    await askBox({icon:'⭐', title:'Nada para zerar', text:'Este jogo ainda não tem estrelas nem pontos.', ok:'Entendi'});
    return;
  }
  const parts = [`<b>${stars} ${stars === 1 ? 'estrela' : 'estrelas'}</b>`, `<b>${fmt(pts)} ${pts === 1 ? 'ponto' : 'pontos'}</b>`]
    .concat(extras.map(([x, n]) => `<b>${x.text(n)}</b>`));
  const list = parts.length > 1 ? parts.slice(0, -1).join(', ') + ' e ' + parts[parts.length - 1] : parts[0];
  const yes = await askBox({icon:'⭐', title:resetThisGame.title || 'Zerar este jogo?',
    text:`Serão apagados ${list} deste jogo. Os outros jogos e as moedas continuam como estão.`,
    ok:'Sim, zerar', cancel:'Cancelar', danger:true});
  if(!yes) return;
  const all = starsAll();
  const s = all[PAGE_ID] = all[PAGE_ID] || {got:{}};
  // lembra o que foi zerado (o Formar Palavras não devolve a estrela sozinho)
  s.zeroed = {...(s.zeroed || {}), ...s.got};
  s.got = {};
  starsSave(all);
  starsExtra.forEach(x => x.clear());
  resetExtra.forEach(x => x.clear());
  // os pontos deste jogo saem do total
  totalPoints = Math.max(0, totalPoints - pts);
  try{
    localStorage.setItem(POINTS_KEY, totalPoints);
    localStorage.removeItem(gamePointsKey());
    records.forEach(k => localStorage.removeItem(k));
  }catch(e){}
  // recomeça o jogo com tudo zerado (se estava em tela cheia, volta em tela cheia)
  const fsNow = gameWindow && gameWindow.classList.contains('is-fs');
  if(fsNow) location.replace(location.pathname + '?fs=1'); else location.reload();
}

// ok de total certas. failMsg: aviso quando não ganha (opcional)
function levelDone(level, ok, total, failMsg){
  const pass = !total || ok / total >= .7;
  const name = levelName(level);
  if(pass){
    const all = starsAll();
    const s = all[PAGE_ID] = all[PAGE_ID] || {got:{}};
    const isNew = !s.got[level];
    s.got[level] = true;
    if(s.zeroed) delete s.zeroed[level];
    starsSave(all);
    paintLevelStars();
    setTimeout(()=> starWin(isNew ? `Você ganhou a estrela do nível ${name}!` : `Muito bem! A estrela do nível ${name} já é sua.`, isNew), 700);
  } else {
    setTimeout(()=> missToast(failMsg || `Quase! Acerte ${Math.ceil(total * .7)} de ${total} para ganhar a estrela ⭐`), 700);
  }
  return pass;
}
function starWin(text, isNew){
  const el = document.createElement('div');
  el.className = 'star-win' + (isNew ? ' new' : '');
  el.innerHTML = `<span class="star-win-icon">⭐</span><b>${isNew ? 'Estrela!' : 'Parabéns!'}</b><small>${text}</small>`;
  overlayRoot().appendChild(el);
  confetti(el);
  if(isNew) ping(true);
  say(text, 0.95);
  setTimeout(()=> el.classList.add('out'), 3200);
  setTimeout(()=> el.remove(), 3800);
}

// ---------- Errou: perde moedas (acertar dá moedas; errar tira 5) ----------
const WRONG_COST = 5;
function loseCoins(){ if(window.Turma) Turma.addCoins(-WRONG_COST); }

// ---------- Uma tentativa só (todos os jogos de escolher resposta) ----------
// Errou: perde aquela pergunta (0 ponto). Os botões travam, a resposta
// certa aparece piscando, um aviso mostra qual era, e o jogo segue sozinho.
// Assim não adianta sair tocando em todas as opções até acertar.
const MISS_DELAY = 2600;
function missAnswer(btn, isRight, msg){
  btn.classList.add('wrong');
  const box = btn.parentElement;
  let right = null;
  if(box) box.querySelectorAll('button').forEach(b=>{
    b.classList.add('opt-locked');
    if(!right && isRight && b !== btn && isRight(b)) right = b;
  });
  if(right) right.classList.add('right', 'opt-reveal');
  ping(false); loseCoins();
  if(msg) missToast(msg);
  return right;
}
let missToastTimer = 0;
function missToast(msg){
  let t = document.getElementById('missToast');
  if(!t){ t = document.createElement('div'); t.id = 'missToast'; t.className = 'miss-toast'; t.setAttribute('role', 'status'); }
  overlayRoot().appendChild(t);
  t.innerHTML = msg;
  t.classList.remove('show'); void t.offsetWidth; t.classList.add('show');
  clearTimeout(missToastTimer);
  missToastTimer = setTimeout(()=> t.classList.remove('show'), MISS_DELAY - 200);
}

// ---------- Efeitos sonoros (sem arquivos externos) ----------
let audioCtx = null;
function ping(success){
  if(!audioEnabled) return;
  try{
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    if(audioCtx.state !== 'running') audioCtx.resume();
    const ctx = audioCtx;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.connect(g); g.connect(ctx.destination);
    o.type = 'sine';
    const t = ctx.currentTime;
    if(success){
      o.frequency.setValueAtTime(523.25, t);
      o.frequency.setValueAtTime(783.99, t+0.1);
      g.gain.setValueAtTime(0.15, t);
      g.gain.exponentialRampToValueAtTime(0.001, t+0.4);
      o.start(t); o.stop(t+0.4);
    } else {
      o.frequency.setValueAtTime(300, t);
      g.gain.setValueAtTime(0.08, t);
      g.gain.exponentialRampToValueAtTime(0.001, t+0.15);
      o.start(t); o.stop(t+0.15);
    }
  }catch(e){ /* áudio indisponível, ignora */ }
}

// ---------- Confete ----------
function confetti(anchor){
  if(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const rect = anchor.getBoundingClientRect();
  const colors = ['#FF6B6B','#3FBFB0','#FFC93C','#68C37B','#A78BFA','#FF9F45','#FF8FB1'];
  for(let i=0;i<18;i++){
    const p = document.createElement('div');
    const size = 6 + Math.random()*6;
    Object.assign(p.style, {
      position:'fixed',
      left:(rect.left + rect.width/2) + 'px',
      top:(rect.top + 10) + 'px',
      width:size+'px', height:size+'px',
      background:colors[Math.floor(Math.random()*colors.length)],
      borderRadius:Math.random()>0.5 ? '50%' : '3px',
      zIndex:3000, pointerEvents:'none',
    });
    overlayRoot().appendChild(p);
    const angle = (Math.random()*Math.PI) - Math.PI;
    const dist = 80 + Math.random()*140;
    const dx = Math.cos(angle)*dist;
    const dy = Math.sin(angle)*dist - 60;
    p.animate([
      {transform:'translate(0,0) rotate(0deg)', opacity:1},
      {transform:`translate(${dx}px, ${dy+220}px) rotate(${360*Math.random()}deg)`, opacity:0}
    ], {duration: 900+Math.random()*400, easing:'cubic-bezier(.2,.8,.3,1)'});
    setTimeout(()=>p.remove(), 1400);
  }
}

// ---------- Imagens das palavras ----------
// Troca a imagem de um <img> e só avisa quando a nova já carregou — assim a
// figurinha nunca aparece com a imagem da palavra anterior.
function setArt(img, src, alt){
  img.alt = alt || '';
  return new Promise(resolve=>{
    let finished = false;
    const done = ()=>{
      if(finished) return;
      finished = true;
      img.style.visibility = '';
      resolve();
    };
    if(img.getAttribute('src') === src && img.complete && img.naturalWidth){ done(); return; }
    img.style.visibility = 'hidden';
    img.onload = img.onerror = done;
    img.src = src;
    if(img.complete && img.naturalWidth) done();
    setTimeout(done, 1500); // se a internet estiver lenta, mostra mesmo assim
  });
}

// Baixa todas as imagens em segundo plano, para aparecerem na hora no jogo
function preloadArt(){
  const run = ()=> ALL_WORDS.forEach(w=>{ const i = new Image(); i.src = w.art; });
  if('requestIdleCallback' in window) requestIdleCallback(run, {timeout:3000});
  else setTimeout(run, 1200);
}

// ---------- Embaralhar array ----------
function shuffle(arr){
  for(let i=arr.length-1;i>0;i--){
    const j = Math.floor(Math.random()*(i+1));
    [arr[i],arr[j]] = [arr[j],arr[i]];
  }
  return arr;
}

// ---------- Álbum de figurinhas (um por jogo, salvo no navegador) ----------
// Usa os elementos #albumTitle, #albumToggleBtn e #gallery da página.
let albumKey = null;
const collectedScores = new Map(); // palavra -> melhor pontuação
// raridade de cada figurinha: 0 comum, 1 rara, 2 lendária (sorteada ao ganhar; fica a melhor)
const stickerRarity = new Map();
const RARITY_NAMES = ['Comum', 'Rara', 'Lendária'];
function rollRarity(){ const r = Math.random(); return r < .02 ? 2 : r < .22 ? 1 : 0; } // 78% · 20% · 2%
const rarityKey = () => albumKey ? albumKey.replace('fp-album-', 'fp-raridade-') : null;

// por enquanto só o Formar Palavras dá figurinhas; os outros jogos não têm álbum
const STICKER_GAMES = ['silabas'];
const hasStickers = () => STICKER_GAMES.includes(PAGE_ID);

function setupAlbum(gameId){
  albumKey = 'fp-album-' + gameId;
  currentGameId = gameId;
  if(!hasStickers()) document.querySelectorAll('.gallery-wrap').forEach(el => el.classList.add('no-stickers'));
  try{
    const saved = JSON.parse(localStorage.getItem(albumKey) || '{}');
    Object.entries(saved).forEach(([word, pts])=> collectedScores.set(word, pts));
    const rar = JSON.parse(localStorage.getItem(rarityKey()) || '{}');
    Object.entries(rar).forEach(([word, r])=> stickerRarity.set(word, r));
  }catch(e){ /* dados salvos inválidos, começa do zero */ }

  const toggle = document.getElementById('albumToggleBtn');
  const gallery = document.getElementById('gallery');
  toggle.addEventListener('click', ()=>{
    const open = gallery.classList.toggle('open');
    toggle.textContent = open ? 'Esconder álbum' : 'Ver álbum';
    toggle.setAttribute('aria-expanded', open);
  });
  renderAlbum();
}

function collectSticker(word, earned){
  if(!hasStickers()) return;
  const isNew = !collectedScores.has(word);
  const best = collectedScores.get(word) || 0;
  collectedScores.set(word, Math.max(best, earned));
  // sorteia a raridade; se sair melhor do que a que já tinha, a figurinha melhora
  const r = rollRarity(), had = stickerRarity.has(word) ? stickerRarity.get(word) : -1;
  const up = r > had;
  if(up) stickerRarity.set(word, r);
  try{
    localStorage.setItem(albumKey, JSON.stringify(Object.fromEntries(collectedScores)));
    localStorage.setItem(rarityKey(), JSON.stringify(Object.fromEntries(stickerRarity)));
  }catch(e){}
  renderAlbum();
  if(up && r > 0) rarityToast(word, r, !isNew);
}
// aviso de figurinha rara / lendária
function rarityToast(word, r, upgraded){
  const w = ALL_WORDS.find(x => x.word === word);
  const el = document.createElement('div');
  el.className = 'rarity-toast rar-' + r;
  el.innerHTML = (w ? `<img src="${w.art}" alt="">` : '') + `<div><b>${r === 2 ? '🌟 Figurinha LENDÁRIA!' : '✨ Figurinha RARA!'}</b><small>${upgraded ? 'Sua figurinha melhorou: ' : ''}${word}</small></div>`;
  overlayRoot().appendChild(el);
  if(r === 2){ confetti(el); try{ ping(true); setTimeout(() => ping(true), 180); }catch(e){} }
  setTimeout(() => el.classList.add('out'), 3000);
  setTimeout(() => el.remove(), 3600);
}

function renderAlbum(){
  const count = document.getElementById('albumCount');
  const bar = document.getElementById('albumBar');
  const gallery = document.getElementById('gallery');
  const total = ALL_WORDS.filter(w => collectedScores.has(w.word)).length;
  const nr = [0, 0, 0];
  ALL_WORDS.forEach(w => { if(collectedScores.has(w.word)) nr[stickerRarity.get(w.word) || 0]++; });
  if(count) count.innerHTML = `${total} de ${ALL_WORDS.length} figurinhas coletadas` + (total ? ` <span class="rar-count">· ${nr[0]} comuns · <b class="rc-1">${nr[1]} raras</b> · <b class="rc-2">${nr[2]} lendárias</b></span>` : '');
  if(bar) bar.style.width = (100 * total / ALL_WORDS.length) + '%';
  gallery.innerHTML = '';
  ALL_WORDS.forEach(w=>{
    const pts = collectedScores.get(w.word);
    const el = document.createElement(pts ? 'button' : 'div');
    const rr = stickerRarity.get(w.word) || 0;
    el.className = 'sticker ' + (pts ? 'unlocked rar-' + rr : 'locked');
    el.innerHTML = pts
      ? `<img class="word-art" src="${w.art}" alt="${w.word.toLowerCase()}" loading="lazy"><span>${w.word}</span><span class="sticker-score">${rr ? RARITY_NAMES[rr] : '+' + pts + ' pts'}</span>`
      : `<span class="sticker-lock" aria-hidden="true">?</span><span>???</span>`;
    if(pts){ // figurinha encontrada: toca para ver grande
      el.type = 'button';
      el.setAttribute('aria-label', `Ver a figurinha ${w.word}`);
      el.addEventListener('click', ()=> openSticker(w));
    }
    gallery.appendChild(el);
  });
}

// ---------- Tela cheia (só a "janela do jogo": níveis, pontos e o jogo) ----------
// Usa o elemento #gameWindow da página. Onde o navegador não deixa colocar um
// elemento em tela cheia (ex.: iPhone), a janela ocupa a tela inteira da página.
const gameWindow = document.getElementById('gameWindow');

// Onde colocar elementos flutuantes (confete, sílaba sendo arrastada): em tela
// cheia de verdade, só o que está dentro da janela do jogo aparece.
// Usa uma camada própria (não muda o layout da janela; antes a sílaba arrastada
// virava o "último item" da janela e a página inteira pulava para baixo).
let fsLayer = null;
function overlayRoot(){
  if(gameWindow && gameWindow.classList.contains('is-fs') && fsLayer) return fsLayer;
  return document.fullscreenElement || document.webkitFullscreenElement || document.body;
}

// iPhone: o Safari não deixa site nenhum ficar em tela cheia de verdade.
// Aberto pelo ícone da Tela de Início, o site abre sem as barras do Safari.
const isIOS = /iPhone|iPod/.test(navigator.userAgent) || (/iPad/.test(navigator.userAgent));
const isStandalone = ()=> window.navigator.standalone === true || (window.matchMedia && matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches);
function iosFsTip(){
  if(!isIOS || isStandalone()) return;
  let n = 0; try{ n = +localStorage.getItem('fp-dica-ios') || 0; }catch(e){}
  if(n >= 3) return; // mostra só algumas vezes
  try{ localStorage.setItem('fp-dica-ios', n + 1); }catch(e){}
  const t = document.createElement('div');
  t.className = 'ios-fs-tip';
  t.innerHTML = '📱 Dica: para tela cheia de verdade no iPhone, toque em <b>Compartilhar</b> <span aria-hidden="true">⬆️</span> e depois em <b>Adicionar à Tela de Início</b>. Depois é só abrir pelo ícone do Tio Tatá!<button type="button" aria-label="Fechar">✕</button>';
  (gameWindow || document.body).appendChild(t);
  const close = ()=> t.remove();
  t.querySelector('button').addEventListener('click', e => { e.stopPropagation(); close(); });
  setTimeout(close, 9000);
}

function setupFullscreen(){
  if(!gameWindow) return;
  fsLayer = document.createElement('div');
  fsLayer.className = 'fs-layer';
  gameWindow.appendChild(fsLayer);
  const row = gameWindow.querySelector('.progress-row');
  const btn = document.createElement('button');
  btn.id = 'fsBtn';
  btn.className = 'fs-btn';
  row.appendChild(btn);
  // "modo jogo" na tela cheia (fundo colorido, barra fina com o nome do jogo, jogo no centro).
  // A Tabuada Aventura e o Cipó das Letras têm a tela cheia própria (data-fs-own).
  if(!gameWindow.hasAttribute('data-fs-own')){
    gameWindow.classList.add('fs-game');
    const h1 = document.querySelector('.page-head h1'), ic = document.querySelector('.page-head .page-icon');
    if(h1){
      const tt = document.createElement('span');
      tt.className = 'fs-title';
      tt.innerHTML = (ic ? `<span class="fs-title-icon">${ic.innerHTML}</span>` : '') + `<span>${h1.textContent}</span>`;
      row.insertBefore(tt, row.firstChild);
    }
  }

  let pseudo = false;
  const isNative = ()=> (document.fullscreenElement || document.webkitFullscreenElement) === gameWindow;

  const paint = ()=>{
    const on = isNative() || pseudo;
    gameWindow.classList.toggle('is-fs', on);
    gameWindow.classList.toggle('is-pseudo', pseudo);
    document.body.classList.toggle('fs-lock', on);
    btn.innerHTML = on
      ? `${icon('shrink')}<span class="fs-label">Sair da tela cheia</span>`
      : `${icon('expand')}<span class="fs-label">Tela cheia</span>`;
    btn.setAttribute('aria-label', on ? 'Sair da tela cheia' : 'Tela cheia');
    btn.setAttribute('aria-pressed', on);
    window.dispatchEvent(new Event('resize'));
  };
  const setPseudo = (v)=>{ pseudo = v; paint(); if(v) iosFsTip(); };

  btn.addEventListener('click', (e)=>{
    e.stopPropagation();
    btn.blur(); // evita que a barra de espaço do jogo aperte o botão de novo
    if(isNative()){
      (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      return;
    }
    if(pseudo){ setPseudo(false); return; }
    // jogo aberto por cima de outro (aventura dentro do Contas): a janela de
    // fora já está em tela cheia; aqui dentro só ocupa a janela, sem pedir de novo
    if(window.parent !== window){ setPseudo(true); return; }
    const req = gameWindow.requestFullscreen || gameWindow.webkitRequestFullscreen;
    if(!req){ setPseudo(true); return; }
    try{
      const r = req.call(gameWindow);
      if(r && r.catch) r.catch(()=> setPseudo(true));
      // se o navegador não responder (alguns apps e tablets), usa o modo da página
      setTimeout(()=>{ if(!isNative() && !pseudo) setPseudo(true); }, 700);
    }catch(err){ setPseudo(true); }
  });
  // voltou da loja (?fs=1): o jogo já abre em tela cheia. O navegador só deixa a
  // tela cheia "de verdade" depois de um toque, então começa ocupando a página
  // e, no primeiro toque, passa para a tela cheia do aparelho.
  if(/[?&]fs=1(&|$)/.test(location.search)){
    history.replaceState(null, '', location.pathname + location.search.replace(/([?&])fs=1(&|$)/, (m, a, b) => b ? a : '').replace(/[?&]$/, ''));
    if(window.parent === window){
      pseudo = true;
      const upgrade = ()=>{
        document.removeEventListener('pointerdown', upgrade, true);
        if(!pseudo || isNative()) return;
        const req = gameWindow.requestFullscreen || gameWindow.webkitRequestFullscreen;
        try{ const r = req && req.call(gameWindow); if(r && r.catch) r.catch(()=>{}); }catch(err){}
      };
      document.addEventListener('pointerdown', upgrade, true);
    }
  }
  // todos os jogos: o primeiro toque no jogo já coloca em tela cheia
  // (menos nos botões da barra, como som e o próprio botão de tela cheia)
  if(window.parent === window && !gameWindow.hasAttribute('data-fs-own')){
    let swallow = false;
    gameWindow.addEventListener('pointerdown', e=>{
      if(isNative() || pseudo || gameWindow.classList.contains('is-fs')) return;
      if(e.target.closest('#fsBtn, #soundBtn, #voiceBtn, .stars-reset, a, input, textarea')) return;
      btn.click();
      swallow = true; // esse toque só abre a tela cheia: não responde a pergunta sem querer
      setTimeout(()=> swallow = false, 700);
    }, true);
    gameWindow.addEventListener('click', e=>{
      if(!swallow) return;
      swallow = false; e.preventDefault(); e.stopPropagation();
    }, true);
  }
  const onChange = ()=>{ if(isNative()) pseudo = false; paint(); };
  document.addEventListener('fullscreenchange', onChange);
  document.addEventListener('webkitfullscreenchange', onChange);
  document.addEventListener('keydown', (e)=>{
    if(e.key === 'Escape' && pseudo) setPseudo(false);
  });
  paint();
}

// Liga o botão de som, o álbum e a tela cheia de um jogo
function initCommon(gameId){
  setupSoundButton();
  setupVoiceButton();
  paintLevelStars();
  setupStarsReset();
  setupAlbum(gameId);
  setupFullscreen();
  preloadArt();
  setupPointsBadge();   // selo com o total de pontos e o nível
  setupAlbumActions();  // zerar pontos / zerar figurinhas
}

// ---------- Nome das letras (para os jogos de alfabeto) ----------
const LETTER_NAMES = {
  A:'á', B:'bê', C:'cê', D:'dê', E:'é', F:'éfe', G:'gê', H:'agá', I:'í', J:'jóta',
  K:'cá', L:'éle', M:'ême', N:'êne', O:'ó', P:'pê', Q:'quê', R:'érre', S:'ésse',
  T:'tê', U:'ú', V:'vê', W:'dáblio', X:'xis', Y:'ípsilon', Z:'zê',
};
function speakLetter(letter){
  const up = String(letter).normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();
  say(LETTER_NAMES[up] || up.toLowerCase(), 0.8);
}

// ---------- Silhueta (sombra) de uma figura ----------
// As figuras têm fundo branco, então um simples "pintar de preto" virava um
// quadrado. Aqui o fundo branco é apagado (a partir das bordas) e o resto da
// figura vira uma silhueta da cor escolhida. O resultado fica guardado.
const silhouetteCache = new Map();
function silhouette(src, color){
  color = color || '#2A1B5C';
  const key = src + '|' + color;
  if(silhouetteCache.has(key)) return silhouetteCache.get(key);
  const job = new Promise(resolve=>{
    const img = new Image();
    img.onload = ()=>{
      try{
        const size = 220;
        const scale = Math.min(size / img.naturalWidth, size / img.naturalHeight, 1) || 1;
        const w = Math.max(1, Math.round(img.naturalWidth * scale));
        const h = Math.max(1, Math.round(img.naturalHeight * scale));
        const cv = document.createElement('canvas');
        cv.width = w; cv.height = h;
        const ctx = cv.getContext('2d', {willReadFrequently:true});
        ctx.drawImage(img, 0, 0, w, h);
        const data = ctx.getImageData(0, 0, w, h);
        const px = data.data;
        const isBg = i => px[i + 3] < 30 || (px[i] > 228 && px[i + 1] > 228 && px[i + 2] > 228);
        // apaga o fundo: "pinta" a partir das bordas tudo que for branco/transparente
        const seen = new Uint8Array(w * h);
        const stack = [];
        for(let x = 0; x < w; x++){ stack.push(x, (h - 1) * w + x); }
        for(let y = 0; y < h; y++){ stack.push(y * w, y * w + w - 1); }
        while(stack.length){
          const p = stack.pop();
          if(seen[p]) continue;
          seen[p] = 1;
          const i = p * 4;
          if(!isBg(i)) continue;
          px[i + 3] = 0;
          const x = p % w, y = (p / w) | 0;
          if(x > 0) stack.push(p - 1);
          if(x < w - 1) stack.push(p + 1);
          if(y > 0) stack.push(p - w);
          if(y < h - 1) stack.push(p + w);
        }
        // o resto vira silhueta
        const r = parseInt(color.slice(1, 3), 16), g = parseInt(color.slice(3, 5), 16), b = parseInt(color.slice(5, 7), 16);
        for(let i = 0; i < px.length; i += 4){
          if(px[i + 3] === 0) continue;
          px[i] = r; px[i + 1] = g; px[i + 2] = b;
        }
        ctx.putImageData(data, 0, 0);
        resolve(cv.toDataURL('image/png'));
      }catch(e){ resolve(src); } // se algo falhar, mostra a figura normal
    };
    img.onerror = ()=> resolve(src);
    img.src = src;
  });
  silhouetteCache.set(key, job);
  return job;
}

// ---------- Figurinha de prêmio (jogos sem figura, do 3º ao 5º ano) ----------
// Se a palavra tem figura, ganha a figurinha dela; senão, ganha uma que ainda falta.
function rewardSticker(word, points){
  const w = word && ALL_WORDS.find(x => x.word === String(word).toUpperCase());
  const pick = w || ALL_WORDS.find(x => !collectedScores.has(x.word)) || ALL_WORDS[Math.floor(Math.random() * ALL_WORDS.length)];
  collectSticker(pick.word, points || 10);
}

// ============================================================
// Pontuação geral — soma os pontos de TODOS os jogos e fica salva no
// aparelho. Mostra o total e o nível da criança num selo no topo.
// ============================================================
const POINTS_KEY = 'fp-pontos-total';
const PT_LEVELS = [
  {min:0,    name:'Iniciante',  icon:'🌱'},
  {min:100,  name:'Aprendiz',   icon:'✏️'},
  {min:300,  name:'Leitor',     icon:'📘'},
  {min:600,  name:'Explorador', icon:'🧭'},
  {min:1000, name:'Craque',     icon:'⭐'},
  {min:2000, name:'Mestre',     icon:'🏆'},
  {min:4000, name:'Lenda',      icon:'👑'},
];
let totalPoints = +(localStorage.getItem(POINTS_KEY) || 0);
let currentGameId = null;
const levelOf = p => PT_LEVELS.filter(l => p >= l.min).pop();
const nextLevelOf = p => PT_LEVELS.find(l => l.min > p);
const fmt = n => n.toLocaleString('pt-BR');

function gamePointsKey(){ return 'fp-pontos-' + (currentGameId || 'geral'); }
function gamePoints(){ return +(localStorage.getItem(gamePointsKey()) || 0); }

// soma pontos (chamada pelos jogos a cada acerto)
function addPoints(n){
  if(!n) return;
  const before = levelOf(totalPoints);
  totalPoints += n;
  try{
    localStorage.setItem(POINTS_KEY, totalPoints);
    localStorage.setItem(gamePointsKey(), gamePoints() + n);
  }catch(e){}
  updatePointsBadge(true);
  floatPoints(n);
  const after = levelOf(totalPoints);
  if(after !== before) levelUp(after);
  renderAlbumStats();
}

function setupPointsBadge(){
  const bar = document.querySelector('.topbar-inner');
  if(!bar || document.getElementById('ptsBadge')) return;
  const b = document.createElement('div');
  b.id = 'ptsBadge';
  b.className = 'pts-badge';
  b.setAttribute('role', 'status');
  b.setAttribute('aria-live', 'polite');
  const back = bar.querySelector('.back-link');
  bar.insertBefore(b, back || null);
  updatePointsBadge(false);
}

function updatePointsBadge(bump){
  const b = document.getElementById('ptsBadge');
  if(!b) return;
  const lv = levelOf(totalPoints), nx = nextLevelOf(totalPoints);
  const pct = nx ? Math.round(100 * (totalPoints - lv.min) / (nx.min - lv.min)) : 100;
  b.innerHTML = `<span class="pts-lv" title="Nível: ${lv.name}">${lv.icon}</span>`
    + `<span class="pts-txt"><b>${fmt(totalPoints)}</b><small>${lv.name}</small></span>`
    + `<span class="pts-bar"><i style="width:${pct}%"></i></span>`;
  b.title = nx ? `${fmt(totalPoints)} pontos — faltam ${fmt(nx.min - totalPoints)} para ${nx.icon} ${nx.name}` : `${fmt(totalPoints)} pontos — nível máximo!`;
  if(bump){ b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); }
}

// "+10" subindo perto do selo
function floatPoints(n){
  const b = document.getElementById('ptsBadge');
  const f = document.createElement('div');
  f.className = 'pts-float';
  f.textContent = `+${n}`;
  const r = b ? b.getBoundingClientRect() : {left: innerWidth - 120, bottom: 60, width: 80};
  f.style.left = (r.left + r.width / 2) + 'px';
  f.style.top = (r.bottom + 4) + 'px';
  overlayRoot().appendChild(f);
  setTimeout(()=> f.remove(), 1200);
}

function levelUp(lv){
  const t = document.createElement('div');
  t.className = 'pts-levelup';
  // aviso pequeno no alto, que não tampa a conta nem trava o jogo (e sem voz,
  // para não cortar a leitura da pergunta)
  t.setAttribute('role', 'status');
  t.innerHTML = `<span>${lv.icon}</span><b>Subiu de nível!</b><small>Agora você é ${lv.name}</small>`;
  overlayRoot().appendChild(t);
  try{ tone([784, 988, 1319], .35, 'triangle', .04); }catch(e){}
  setTimeout(()=> t.classList.add('out'), 3000);
  setTimeout(()=> t.remove(), 3500);
}

// ---------- Botões do álbum: estatísticas, zerar pontos, zerar figurinhas ----------
const albumResetHooks = []; // jogos podem pedir para saber quando o álbum é zerado
function onAlbumReset(fn){ albumResetHooks.push(fn); }

function setupAlbumActions(){
  const sec = document.querySelector('.gallery-wrap');
  if(!sec || document.getElementById('albumActions')) return;
  const box = document.createElement('div');
  box.id = 'albumActions';
  box.className = 'album-actions';
  box.innerHTML = `<p class="album-stats" id="albumStats"></p>
    <div class="album-btns">
      <button type="button" class="album-reset" id="resetPointsBtn">🔄 Zerar pontos</button>
      <button type="button" class="album-reset" id="resetStickersBtn">🗑️ Zerar figurinhas</button>
    </div>`;
  const bar = sec.querySelector('.album-bar');
  (bar ? bar.after(box) : sec.appendChild(box));
  document.getElementById('resetPointsBtn').addEventListener('click', resetPoints);
  document.getElementById('resetStickersBtn').addEventListener('click', resetStickers);
  renderAlbumStats();
}

function renderAlbumStats(){
  const s = document.getElementById('albumStats');
  if(!s) return;
  const lv = levelOf(totalPoints);
  s.innerHTML = `${lv.icon} <b>${fmt(totalPoints)}</b> pontos no total · <b>${fmt(gamePoints())}</b> neste jogo`;
}

// Caixa de confirmação própria (o confirm() do navegador é bloqueado em
// alguns navegadores de celular e janelas embutidas, e aí nada acontecia).
function askBox({icon='❓', title, text='', ok='OK', cancel=null, danger=false}){
  return new Promise(resolve=>{
    document.getElementById('askBox')?.remove();
    const m = document.createElement('div');
    m.className = 'sticker-modal ask-modal';
    m.id = 'askBox';
    m.setAttribute('role', 'alertdialog');
    m.setAttribute('aria-modal', 'true');
    m.innerHTML = `<div class="ask-card">
        <div class="ask-icon" aria-hidden="true">${icon}</div>
        <h3 class="ask-title">${title}</h3>
        ${text ? `<p class="ask-text">${text}</p>` : ''}
        <div class="ask-btns">
          ${cancel ? `<button type="button" class="ask-btn ask-cancel">${cancel}</button>` : ''}
          <button type="button" class="ask-btn ask-ok${danger ? ' danger' : ''}">${ok}</button>
        </div>
      </div>`;
    const done = v => { m.remove(); document.removeEventListener('keydown', onKey, true); resolve(v); };
    const onKey = e => { if(e.key === 'Escape'){ e.stopPropagation(); done(false); } };
    m.addEventListener('click', e => { if(e.target === m) done(false); });
    m.querySelector('.ask-ok').addEventListener('click', ()=> done(true));
    m.querySelector('.ask-cancel')?.addEventListener('click', ()=> done(false));
    document.addEventListener('keydown', onKey, true);
    overlayRoot().appendChild(m);
    (m.querySelector('.ask-cancel') || m.querySelector('.ask-ok')).focus();
  });
}

async function resetPoints(){
  if(!totalPoints){
    await askBox({icon:'🌱', title:'Você ainda não tem pontos', text:'Jogue um pouco para começar a juntar pontos!', ok:'Entendi'});
    return;
  }
  const yes = await askBox({icon:'🔄', title:'Zerar todos os pontos?',
    text:`Os <b>${fmt(totalPoints)} pontos</b> de todos os jogos serão apagados e o nível volta para 🌱 Iniciante. Isso não pode ser desfeito.`,
    ok:'Sim, zerar', cancel:'Cancelar', danger:true});
  if(!yes) return;
  try{
    Object.keys(localStorage).filter(k => k === POINTS_KEY || k.startsWith('fp-pontos-') || k.startsWith('fp-relampago-') || k.startsWith('fp-flappy-recorde-'))
      .forEach(k => localStorage.removeItem(k));
  }catch(e){}
  totalPoints = 0;
  updatePointsBadge(true);
  renderAlbumStats();
  say('Pontos zerados!');
}

async function resetStickers(){
  const n = collectedScores.size;
  if(!n){
    await askBox({icon:'📒', title:'O álbum ainda está vazio', text:'Ainda não há figurinhas encontradas neste jogo.', ok:'Entendi'});
    return;
  }
  const yes = await askBox({icon:'🗑️', title:'Zerar as figurinhas?',
    text:`As <b>${n} ${n === 1 ? 'figurinha encontrada' : 'figurinhas encontradas'}</b> neste jogo serão apagadas. Isso não pode ser desfeito.`,
    ok:'Sim, apagar', cancel:'Cancelar', danger:true});
  if(!yes) return;
  collectedScores.clear();
  stickerRarity.clear();
  try{ localStorage.removeItem(albumKey); localStorage.removeItem(rarityKey()); }catch(e){}
  albumResetHooks.forEach(fn => { try{ fn(); }catch(e){} });
  renderAlbum();
  say('Figurinhas zeradas!');
}

// ---------- Figurinha ampliada ----------
function openSticker(w){
  closeSticker();
  const pts = collectedScores.get(w.word);
  const rr = stickerRarity.get(w.word) || 0;
  const m = document.createElement('div');
  m.className = 'sticker-modal rar-' + rr;
  m.id = 'stickerModal';
  m.setAttribute('role', 'dialog');
  m.setAttribute('aria-modal', 'true');
  m.setAttribute('aria-label', `Figurinha ${w.word}`);
  m.innerHTML = `<div class="sticker-big">
      <button type="button" class="sticker-close" aria-label="Fechar">✕</button>
      <img src="${w.art}" alt="${w.word.toLowerCase()}">
      <div class="sticker-big-word">${w.word}</div>
      <div class="sticker-big-rar">${['Comum', '✨ Rara', '🌟 Lendária'][rr]}</div>
      <div class="sticker-big-info">⭐ melhor pontuação: ${pts || 0} pontos</div>
      <button type="button" class="m-new-btn sticker-say">🔊 Ouvir</button>
    </div>`;
  m.addEventListener('click', e => { if(e.target === m || e.target.closest('.sticker-close')) closeSticker(); });
  m.querySelector('.sticker-say').addEventListener('click', ()=> speak(w.word, true));
  document.body.appendChild(m);
  speak(w.word);
  m.querySelector('.sticker-close').focus();
}
function closeSticker(){ const m = document.getElementById('stickerModal'); if(m) m.remove(); }
document.addEventListener('keydown', e => { if(e.key === 'Escape') closeSticker(); });

// ============================================================
// Placar da rodada: cada acerto vale 1 ponto. No fim das 10 perguntas
// mostra e fala "Nota 8!" (a pontuação geral do site,
// as moedas e as estrelas continuam como antes).
// ============================================================
function roundPts(n){ return `${n} ${n === 1 ? 'ponto' : 'pontos'}`; }
function roundVerdict(hits, total){
  const r = hits / total;
  return r >= 1 ? 'Perfeito!' : r >= .8 ? 'Muito bem!' : r >= .5 ? 'Bom trabalho!' : 'Vamos treinar mais!';
}
// junta o conteúdo do fim de jogo num cartão quadrado (uma vez só)
function noteCard(box){
  if(box.querySelector('.q-final-card')) return;
  const card = document.createElement('div');
  card.className = 'q-final-card';
  while(box.firstChild) card.appendChild(box.firstChild);
  box.appendChild(card);
}
function endRound(level, hits, total){
  const box = document.getElementById('qFinal');
  const msg = box && box.querySelector('.q-final-msg');
  const emoji = box && box.querySelector('.q-final-emoji');
  const sub = document.getElementById('qFinalText');
  const verdict = roundVerdict(hits, total);
  // o jogo fica como estava (com a figura da última pergunta) e a nota aparece por cima, num quadrado
  const stage = document.getElementById('qStage');
  if(stage) stage.hidden = false;
  if(box){ noteCard(box); box.classList.add('q-final-over'); }
  setTimeout(() => { const c = box && box.querySelector('.q-final-card'); if(c && c.getBoundingClientRect().bottom > innerHeight) c.scrollIntoView({block:'center', behavior:'smooth'}); }, 80);
  if(msg) msg.textContent = verdict;
  if(emoji) emoji.textContent = hits === total ? '🏆' : hits / total >= .8 ? '🌟' : hits / total >= .5 ? '👍' : '💪';
  if(sub) sub.innerHTML = `<span class="q-final-score"><small>Nota</small><b>${hits}</b></span>`;
  say(`Nota ${hits}!`, 0.95);
  // a estrela (e a fala dela) só depois que a voz terminar
  setTimeout(() => levelDone(level, hits, total), Math.max(0, speechLeftMs() - 400) + 600);
}

// ---------- Páginas de jogo: sem a barra fixa do topo ----------
// A barra do topo deixava menos espaço para o jogo (no celular atrapalhava
// a rolar). Nos jogos ela some: os pontos e a loja ficam por cima da faixa
// colorida (e sobem junto com a página) e um botão redondo com o Tio Tatá e
// uma casinha fica sempre no canto, para voltar ao início.
(function gameTopbar(){
  if(!document.querySelector('.page-hero') || !document.querySelector('.topbar')) return;
  document.body.classList.add('game-page');
  // segurar o dedo no jogo não abre o menu do navegador (copiar, salvar imagem...)
  document.addEventListener('contextmenu', e=>{ if(!e.target.closest('.sobre-jogo, input, textarea')) e.preventDefault(); });
  document.addEventListener('dragstart', e=>{ if(e.target.tagName === 'IMG') e.preventDefault(); });
  // segurar o dedo não começa a seleção (o "selecionar tudo" do tablet)
  document.addEventListener('selectstart', e=>{ if(!e.target.closest || !e.target.closest('.sobre-jogo, input, textarea')) e.preventDefault(); });
  document.addEventListener('selectionchange', ()=>{
    const sel = document.getSelection && document.getSelection();
    if(!sel || sel.isCollapsed) return;
    const n = sel.anchorNode, el = n && (n.nodeType === 1 ? n : n.parentElement);
    if(!el || !el.closest('.sobre-jogo, input, textarea')) sel.removeAllRanges();
  });
  const a = document.createElement('a');
  a.className = 'home-fab';
  a.href = 'index.html';
  a.title = 'Voltar ao início';
  a.setAttribute('aria-label', 'Voltar ao início');
  a.innerHTML = '<img src="assets/images/tio-tata-rosto.webp" alt=""><span aria-hidden="true">🏠</span>';
  document.body.appendChild(a);
  // indo para a loja, guarda de qual jogo saiu (a loja volta direto para ele)
  document.addEventListener('click', e=>{
    const l = e.target.closest('a[href="loja.html"]');
    if(!l || PAGE_ID === 'loja') return;
    const h1 = document.querySelector('.page-head h1');
    try{ sessionStorage.setItem('tt-loja-de', JSON.stringify({url:location.pathname.split('/').pop() + location.search, name:h1 ? h1.textContent.trim() : ''})); }catch(err){}
  }, true);
  // "Sobre o jogo" (com a BNCC) no fim da página: carrega os textos e monta
  const sc = document.createElement('script');
  sc.src = 'assets/js/sobre-jogos.js';
  sc.onload = buildSobre;
  document.body.appendChild(sc);
})();

// seção no fim da página: como jogar, para que serve, níveis, ano e BNCC.
// O botão de zerar estrelas e pontos também fica aqui embaixo.
function buildSobre(){
  const info = window.SOBRE_JOGOS && SOBRE_JOGOS[PAGE_ID];
  const main = document.querySelector('main.wrap');
  if(!info || !main || document.getElementById('sobreJogo')) return;
  const sub = document.querySelector('.page-head .subtitle');
  const sec = document.createElement('section');
  sec.className = 'card sobre-jogo';
  sec.id = 'sobreJogo';
  sec.setAttribute('aria-labelledby', 'sobreTitle');
  sec.innerHTML = `<h2 id="sobreTitle">Sobre o jogo</h2>
    <dl class="sobre-lista">
      ${sub ? `<div><dt>🎮 Como jogar</dt><dd>${sub.innerHTML}</dd></div>` : ''}
      <div><dt>💡 Para que serve</dt><dd>${info.bom}</dd></div>
      <div><dt>🪜 Níveis</dt><dd>${info.niveis}</dd></div>
      <div><dt>🎒 Indicado para</dt><dd>${info.ano}</dd></div>
    </dl>
    <h3>📚 Habilidades da BNCC</h3>
    <ul class="sobre-bncc">${info.bncc.map(([cod, txt]) => `<li><b>${cod}</b><span>${txt}</span></li>`).join('')}</ul>`;
  main.appendChild(sec);
  // o botão de zerar fica logo embaixo do jogo, pequenininho (fácil para o professor achar)
  const z = document.getElementById('starsReset'), gw = document.getElementById('gameWindow');
  if(z && gw){ z.classList.add('under-game'); gw.after(z); }
}
