// ============================================================
// Mercado do Tio Tatá — Desafio das Palavras (só na barraca ABC)
// As letras pegas pelo mercado vão para a mochila de letras. Na barraca,
// a criança forma palavras com elas. Acertou: dinheiro 💰, diamantes 💎 e prêmios.
// Errou uma letra: perde o 💎 da palavra e espera WAIT segundos por outra.
// Níveis: 1 palavras curtas · 2 palavras de 4 e 5 letras · 3 palavras maiores (depois: modo livre)
// ============================================================
const MMEdu = (function(){
// o desafio é só formar palavras com as letras pegas pelo mercado (vogais, consoantes,
// sílabas e leitura saíram em 2026-12-08)
const LEVELS = [
  {name:'Palavras curtas', icon:'🔤', type:'form', min:3, max:3, goal:3},
  {name:'4 e 5 letras', icon:'📝', type:'form', min:4, max:5, goal:4},
  {name:'Palavras maiores', icon:'📚', type:'form', min:6, max:9, goal:4},
];
const VOW = 'AEIOU';
const plain = w => /^[A-Z]+$/.test(w.word);
const base = ch => ch.normalize('NFD').replace(/[̀-ͯ]/g, '');
const shuffle2 = a => { a = a.slice(); for(let i = a.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = a => a[Math.floor(Math.random() * a.length)];
let G = null, E = null, H = null, body = null, title = null, isOpen = false, tab = 'pal';
let ch = null, chS = null; // desafio atual (palavras) e o das sílabas
let hintNext = false, celebrating = null;
// errou: perde o 💎 desta palavra e espera a próxima (segundos)
const WAIT = 20;
let failed = null, tick = null;
const waitKey = () => tab === 'syl' ? 'waitS' : 'waitP';
function waitLeft(k){ return Math.max(0, Math.ceil((((E && E[k || waitKey()]) || 0) - Date.now()) / 1000)); }
function startTick(){
  if(tick) return;
  tick = setInterval(() => {
    const left = waitLeft('waitP') || waitLeft('waitS');
    if(isOpen && !celebrating && tab !== 'stats') render();
    H.paint && H.paint();
    if(!left){ clearInterval(tick); tick = null; failed = null; if(isOpen && !celebrating){ render(); sayChallenge(); } }
  }, 1000);
}
function fail(c){
  const k = waitKey();
  E[k] = Date.now() + WAIT * 1000;
  failed = {type:c.type, word:c.word, art:c.art, ans:c.ans};
  // a próxima palavra já fica sorteada (só aparece quando acabar a espera)
  if(tab === 'syl') chS = E.curS = makeSyl(); else ch = E.cur = makeChallenge();
  hintNext = false; H.sfx('bad');
  setTimeout(() => say(c.type === 'vowel' || c.type === 'cons' ? `Ops! ${c.word.toLowerCase()} começa com ${c.ans.toLowerCase()}` : `Ops! A palavra era ${c.word.toLowerCase()}`), 250);
  H.save(); render(); startTick();
}
function waitHTML(){
  const left = waitLeft(), f = failed && failed.type ? failed : null;
  const ans = f ? (f.type === 'vowel' || f.type === 'cons' ? `<b>${f.word}</b> começa com <b>${f.ans}</b>` : `A palavra era <b>${f.word}</b>`) : '';
  return `<div class="mme-q mme-wait">
    <div class="mme-ask">Não foi dessa vez!</div>
    ${f ? `<img class="mme-pic" src="${f.art}" alt=""><p class="mme-waitans">${ans}</p>` : ''}
    <p class="mme-waitmsg">Você perdeu o 💎 desta palavra.<br>Uma nova palavra aparece em</p>
    <div class="mme-waitt">${left}s</div>
    <button class="mm-big mm-alt mme-back">🛒 Voltar ao mercado</button></div>`;
}

function init(g, hooks){
  G = g; H = hooks;
  E = G.edu = Object.assign({lvl:0, done:0, words:0, syl:0, quiz:0, learned:[], vowels:[], cons:[], recent:[], hats:0}, G.edu || {});
  // salvamentos antigos (7 níveis): 0-2 → curtas, 3 → 4 e 5 letras, 4 → maiores, 5+ → todos completos
  if(!E.v2){ const o = E.lvl || 0; E.lvl = o <= 2 ? 0 : o === 3 ? 1 : o === 4 ? 2 : 3; if(o <= 2 || o >= 5) E.done = 0; E.play = null; E.v2 = true; if(E.cur && E.cur.type !== 'form') E.cur = null; }
  ch = E.cur || null; chS = null; tab = 'pal';
  if(waitLeft('waitP') || waitLeft('waitS')) startTick();
}
const words = () => (typeof ALL_WORDS !== 'undefined' ? ALL_WORDS : []);
function fresh(list){
  let o = list.filter(w => !E.recent.includes(w.word));
  if(!o.length) o = list;
  const w = pick(o);
  E.recent.push(w.word); if(E.recent.length > 12) E.recent.shift();
  return w;
}
// nível em que está o desafio (depois do 7, sorteia entre os mais legais)
function levelFor(){
  if(E.play !== undefined && E.play !== null && E.play <= E.lvl) return E.play;
  return Math.min(E.lvl, LEVELS.length - 1);
}
function makeChallenge(li){
  if(li === undefined) li = levelFor();
  let L = LEVELS[li];
  if(E.lvl >= LEVELS.length) L = LEVELS[pick([0, 1, 2, 2])];
  const W = words();
  if(L.type === 'vowel'){
    const w = fresh(W.filter(x => VOW.includes(base(x.word[0])) && x.word.length <= 7));
    return {type:'vowel', li, word:w.word, art:w.art, ans:base(w.word[0]), opts:VOW.split('')};
  }
  if(L.type === 'cons'){
    const w = fresh(W.filter(x => plain(x) && !VOW.includes(x.word[0]) && x.word.length <= 6));
    const others = shuffle2('BCDFGLMNPRSTVZ'.split('').filter(c => c !== w.word[0])).slice(0, 3);
    return {type:'cons', li, word:w.word, art:w.art, ans:w.word[0], opts:shuffle2([w.word[0], ...others])};
  }
  if(L.type === 'form'){
    let list = W.filter(x => plain(x) && x.word.length >= L.min && x.word.length <= L.max);
    if(list.length < 4) list = W.filter(x => plain(x) && x.word.length >= L.min && x.word.length <= L.max + 1);
    const w = fresh(list);
    return {type:'form', li, word:w.word, art:w.art, placed:0, extra:extraLetters(w.word)};
  }
  if(L.type === 'syl') return makeSyl(li);
  if(L.type === 'vocab'){
    const w = fresh(W.filter(x => x.word.length <= 8));
    const same = shuffle2(W.filter(x => x.word !== w.word && Math.abs(x.word.length - w.word.length) <= 1 && x.word[0] !== w.word[0]));
    const opts = shuffle2([w.word, ...same.slice(0, 2).map(x => x.word)]);
    return {type:'vocab', li, word:w.word, art:w.art, ans:w.word, opts};
  }
}
function makeSyl(li){
  const n = E.syl;
  const W = words().filter(x => x.syl && x.syl.length >= 2 && x.syl.length <= (n < 3 ? 2 : n < 8 ? 3 : 4));
  const w = fresh(W);
  return {type:'syl', li, word:w.word, art:w.art, syl:w.syl.slice(), order:shuffle2(w.syl.map((s, i) => ({s, i}))), placed:0, free:li === undefined};
}
function extraLetters(word){ // até 2 letras a mais da mochila para a criança escolher
  const have = Object.keys(G.letters).filter(k => G.letters[k] > 0 && !word.includes(k));
  return shuffle2(have).slice(0, 2);
}
// quantas de cada letra a palavra precisa e quantas faltam
function needMap(word){ const m = {}; for(const c of word) m[c] = (m[c] || 0) + 1; return m; }
function missing(word){
  const m = needMap(word), out = [];
  for(const c in m){ const f = m[c] - (G.letters[c] || 0); for(let i = 0; i < f; i++) out.push(c); }
  return out;
}
function neededLetters(){
  if(!ch) ch = E.cur = makeChallenge();
  return ch && ch.type === 'form' ? [...new Set(missing(ch.word))].join('') : '';
}

// ---------- abrir / fechar ----------
function open(b, t){
  body = b; title = t; isOpen = true;
  if(!ch) ch = E.cur = makeChallenge();
  celebrating = null; hintNext = false;
  if(waitLeft('waitP') || waitLeft('waitS')) startTick();
  render();
  setTimeout(sayChallenge, 250);
}
function close(){
  isOpen = false; celebrating = null;
  // letras que faltam aparecem pelo mercado (estrelinha amarela)
  if(ch && ch.type === 'form'){ const m = [...new Set(missing(ch.word))]; m.slice(0, 3).forEach(c => H.spawnLetter(c)); }
}
function sayChallenge(){
  if(!isOpen) return;
  const c = tab === 'syl' ? chS : ch;
  if(!c || waitLeft()) return;
  if(c.type === 'vowel') say('Com que vogal começa ' + c.word.toLowerCase() + '?');
  else if(c.type === 'cons' || c.type === 'form' || c.type === 'syl') say(c.word.toLowerCase());
}

// ---------- desenhar o painel ----------
function render(){
  if(!isOpen || !body) return;
  title.textContent = '🔤 Desafio das Palavras';
  const tabs = `<div class="mme-tabs">
    <button class="${tab === 'pal' ? 'on' : ''}" data-tab="pal">🔤 Palavras</button>
    <button class="${tab === 'stats' ? 'on' : ''}" data-tab="stats">📊 Painel</button></div>`;
  let h = '';
  if(celebrating) h = celebrateHTML();
  else if(tab !== 'stats' && waitLeft()) h = (tab === 'pal' ? levelsHTML() : '') + waitHTML();
  else if(tab === 'pal') h = levelsHTML() + (ch && ch.type === 'form' ? '' : tutor(ch)) + challengeHTML(ch);
  else if(tab === 'syl') h = tutor(chS) + challengeHTML(chS);
  else h = tutor(null) + statsHTML();
  body.innerHTML = tabs + `<div class="mme-body">${h}</div>`;
  wire();
  if(celebrating){ fitWin(); body.querySelectorAll('.mme-win img').forEach(im => { if(!im.complete) im.addEventListener('load', fitWin, {once:true}); }); }
}
// girou o tablet ou entrou em tela cheia: mede de novo
window.addEventListener('resize', () => { if(isOpen && celebrating && body) setTimeout(fitWin, 120); });
// "Palavra completa!": vai encolhendo até caber na janela, para o botão Próximo nunca ficar escondido
function fitWin(){
  const w = body.querySelector('.mme-win'); if(!w) return;
  w.classList.remove('fit-row', 'fit-sm', 'fit-xs');
  const fits = () => body.scrollHeight <= body.clientHeight + 1;
  for(const k of ['fit-row', 'fit-sm', 'fit-xs']){
    if(fits()) return;
    if(k === 'fit-row' && body.clientWidth < 520) continue; // estreito demais para duas colunas
    w.classList.add(k);
  }
}
function levelsHTML(){
  const cur = levelFor();
  const chips = LEVELS.map((L, i) => {
    const st = i < E.lvl ? 'done' : i === E.lvl ? 'now' : 'lock';
    return `<button class="mme-lv ${st} ${i === cur ? 'sel' : ''}" data-lv="${i}" ${st === 'lock' ? 'disabled' : ''} title="${L.name}"><span>${st === 'lock' ? '🔒' : st === 'done' ? '✅' : L.icon}</span><small>${i + 1}</small></button>`;
  }).join('');
  const L = LEVELS[Math.min(cur, LEVELS.length - 1)];
  const prog = E.lvl >= LEVELS.length ? '<b>🏆 Todos os níveis completos! Modo livre</b>' : cur === E.lvl ? `Nível ${cur + 1}: <b>${L.name}</b> · ${E.done}/${L.goal}` : `Treinando o nível ${cur + 1}: <b>${L.name}</b>`;
  return `<div class="mme-lvrow"><div class="mme-levels">${chips}</div><div class="mme-lvinfo">${prog}</div></div>`;
}
// Robô tutor: uma dica curta, de acordo com o desafio
function tutor(c){
  let t;
  if(!c) t = 'Aqui está tudo o que você já aprendeu. Continue assim!';
  else if(c.type === 'vowel') t = 'Olhe a figura e escute a palavra. Qual <b>vogal</b> vem primeiro?';
  else if(c.type === 'cons') t = 'Escute o primeiro som da palavra. Qual é a <b>letra</b>?';
  else if(c.type === 'vocab') t = 'Leia as palavras com calma e escolha o nome da figura.';
  else if(c.type === 'syl') t = `Junte as sílabas na ordem: <b>${c.syl.join(' + ')}</b> forma uma palavra!`;
  else if(missing(c.word).length) t = 'Faltam letras! Procure as letras com ⭐ pelo mercado.';
  else t = 'Olhe a figura, toque em 🔊 Ouvir e escreva a palavra tocando nas letras.';
  return `<div class="mme-tutor"><img src="assets/images/mercadinho/robo-falando.webp" alt="Robô tutor"><p>${t}</p></div>`;
}
function hints(c){
  const b = [`<button class="mme-hint" data-h="say">🔊 Ouvir</button>`];
  if(c.type === 'form' && c.typed && c.typed.length && !missing(c.word).length) b.unshift(`<button class="mme-hint mme-del" data-del="1">⌫ Apagar</button>`);
  if(c.type === 'syl'){ b.push(`<button class="mme-hint" data-h="first">1️⃣ ${c.type === 'syl' ? '1ª sílaba' : '1ª letra'}</button>`, `<button class="mme-hint" data-h="next">✨ Próxima</button>`); }
  b.push(`<button class="mme-hint" data-h="pic">🖼️ Figura</button>`, `<button class="mme-hint mme-skip" data-h="skip">↻ Outra</button>`);
  return `<div class="mme-hints">${b.join('')}</div>`;
}
function challengeHTML(c){
  if(!c) return '';
  const pic = `<img class="mme-pic" src="${c.art}" alt="" data-h="pic">`;
  if(c.type === 'vowel' || c.type === 'cons'){
    const shown = '_' + c.word.slice(1);
    return `<div class="mme-q"><div class="mme-ask">${c.type === 'vowel' ? 'Com que <b>vogal</b> começa?' : 'Com que <b>letra</b> começa?'}</div>
      ${pic}<div class="mme-word">${shown.split('').map((x, i) => `<span class="${i ? '' : 'gap'}">${x === '_' ? '?' : x}</span>`).join('')}</div>
      <div class="mme-opts">${c.opts.map(o => `<button class="mme-opt" data-o="${o}">${o}</button>`).join('')}</div>${hints(c)}</div>`;
  }
  if(c.type === 'vocab'){
    return `<div class="mme-q"><div class="mme-ask">Qual é o nome desta figura?</div>${pic}
      <div class="mme-opts words">${c.opts.map(o => `<button class="mme-opt" data-o="${o}">${o}</button>`).join('')}</div>${hints(c)}</div>`;
  }
  if(c.type === 'form'){
    const miss = missing(c.word), m = needMap(c.word), used = {};
    const target = c.word.split('').map((x, i) => {
      used[x] = (used[x] || 0) + 1;
      const have = (G.letters[x] || 0) >= used[x];
      return `<span class="${i < c.placed ? 'ok' : have ? 'have' : 'miss'}">${x}</span>`;
    }).join('');
    // a palavra não aparece: os campos ficam vazios e a letra tocada vai para o próximo campo
    if(!c.typed){ c.typed = []; c.placed = 0; if(c.tray) c.tray.forEach(t => t.used = false); }   // desafio salvo no jeito antigo
    const slots = c.word.split('').map((x, i) => { const t = c.typed[i]; return `<span class="mme-slot ${t !== undefined ? 'on' : ''}">${t !== undefined ? c.tray[t].x : ''}</span>`; }).join('');
    let tray;
    if(miss.length){
      tray = `<div class="mme-missing"><p>Faltam ${miss.length === 1 ? 'a letra' : 'as letras'} <b>${miss.join(', ')}</b>. Procure as letras com ⭐ pelo mercado!</p>
        <button class="mm-big mm-play mme-go">🔍 Procurar letras</button></div>`;
    }else{
      // as letras da palavra (que já estão na mochila) + 2 a mais, embaralhadas
      if(!c.tray){ c.tray = shuffle2([...c.word.split(''), ...c.extra].map((x, i) => ({x, i, used:false}))); }
      tray = `<div class="mme-tray">${c.tray.map((t, k) => `<button class="mme-tile ${t.used ? 'used' : ''}" data-t="${k}" ${t.used ? 'disabled' : ''}>${t.x}</button>`).join('')}</div>`;
    }
    return `<div class="mme-q form"><div class="mme-ask">Escreva o nome da figura <small>(${c.word.length} letras)</small></div>
      <div class="mme-formtop">${pic}</div>
      <div class="mme-slots">${slots}</div>${tray}${hints(c)}</div>`;
  }
  if(c.type === 'syl'){
    const slots = c.syl.map((s, i) => `<span class="mme-slot syl ${i < c.placed ? 'on' : ''}">${i < c.placed ? s : ''}</span>`).join('<i class="plus">+</i>');
    const next = c.syl[c.placed];
    const tray = `<div class="mme-tray">${c.order.map((t, k) => `<button class="mme-tile syl ${t.used ? 'used' : ''} ${hintNext && !t.used && t.s === next ? 'glow' : ''}" data-s="${k}" ${t.used ? 'disabled' : ''}>${t.s}</button>`).join('')}</div>`;
    return `<div class="mme-q"><div class="mme-ask">Monte as sílabas</div>${pic}
      <div class="mme-slots">${slots}<i class="plus">=</i><span class="mme-eq">${c.placed >= c.syl.length ? c.word : '?'}</span></div>${tray}${hints(c)}</div>`;
  }
  return '';
}
function statsHTML(){
  const vow = VOW.split('').map(v => `<span class="${E.vowels.includes(v) ? 'on' : ''}">${v}</span>`).join('');
  const cons = 'BCDFGHJLMNPQRSTVXZ'.split('').map(v => `<span class="${E.cons.includes(v) ? 'on' : ''}">${v}</span>`).join('');
  const bag = 'ABCDEFGHIJLMNOPQRSTUVXZ'.split('').map(v => `<span class="${G.letters[v] ? 'on' : ''}">${v}<small>${G.letters[v] || 0}</small></span>`).join('');
  const learned = E.learned.slice(-40).map(w => `<span>${w}</span>`).join('') || '<em>Ainda nenhuma: forme a primeira!</em>';
  return `<div class="mme-stats">
    <div class="mme-cards">
      <div><b>${E.words}</b><small>palavras formadas</small></div>
      <div><b>${G.stats.letters || 0}</b><small>letras coletadas</small></div>
    </div>
    ${MM.marketLevelHTML ? '<h4>Nível do mercado</h4>' + MM.marketLevelHTML() : ''}
    <h4>Vogais identificadas</h4><div class="mme-abc">${vow}</div>
    <h4>Consoantes identificadas</h4><div class="mme-abc">${cons}</div>
    <h4>Mochila de letras</h4><div class="mme-abc bag">${bag}</div>
    <h4>Palavras aprendidas (${E.learned.length})</h4><div class="mme-learned">${learned}</div>
  </div>`;
}
function celebrateHTML(){
  const c = celebrating;
  const letters = (c.type === 'syl' ? c.syl : c.word.split('')).map((x, i) => `<span style="animation-delay:${i * .08}s">${x}</span>`).join('');
  const head = c.levelUp ? '🏆 ' + c.levelUp : c.type === 'form' || c.type === 'syl' ? 'PALAVRA COMPLETA!' : 'Muito bem! 🎉';
  return `<div class="mme-win"><div class="mme-confetti" aria-hidden="true">${'<i></i>'.repeat(14)}</div>
    <div class="mme-winL"><img class="mme-winchico" src="assets/images/mercadinho/tio-tata-festa.webp" alt="">
    <div class="mme-wintitle ribbon">${head}</div>
    <img class="mme-winpic" src="${c.art}" alt=""><div class="mme-winword ${c.type === 'syl' ? 'syl' : ''}">${letters}</div></div>
    <div class="mme-winR"><div class="mme-prize">${c.prize}</div>
    ${c.next ? `<div class="mme-goal"><span class="mme-stars">${'<i class="on">⭐</i>'.repeat(c.next.done)}${'<i>⭐</i>'.repeat(c.next.goal - c.next.done)}</span>${c.next.txt}</div>` : ''}
    <div class="mme-winbtns"><button class="mm-big mm-play mme-nextb">▶ Próximo desafio</button>
    <button class="mm-big mm-alt mme-back">🛒 Voltar ao mercado</button></div></div></div>`;
}

// ---------- toques ----------
function wire(){
  body.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => { tab = b.dataset.tab; celebrating = null; hintNext = false; render(); sayChallenge(); }));
  body.querySelectorAll('[data-lv]').forEach(b => b.addEventListener('click', () => {
    const i = +b.dataset.lv; if(i > E.lvl) return;
    E.play = i === E.lvl ? null : i; ch = E.cur = makeChallenge(i); hintNext = false; render(); sayChallenge(); H.save();
  }));
  const c = tab === 'syl' ? chS : ch;
  body.querySelectorAll('.mme-opt').forEach(b => b.addEventListener('click', () => answerOpt(b, c)));
  body.querySelectorAll('[data-t]').forEach(b => b.addEventListener('click', () => tapLetter(b, c)));
  body.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () => delLetter(c)));
  body.querySelectorAll('[data-s]').forEach(b => b.addEventListener('click', () => tapSyl(b, c)));
  body.querySelectorAll('[data-h]').forEach(b => b.addEventListener('click', () => hint(b.dataset.h, c)));
  body.querySelectorAll('[data-buy]').forEach(b => b.addEventListener('click', () => {
    if(G.money < 5) return;
    G.money -= 5; G.letters[b.dataset.buy] = (G.letters[b.dataset.buy] || 0) + 1; H.sfx('letter'); H.paint(); H.save(); render();
  }));
  const go = body.querySelector('.mme-go'); if(go) go.addEventListener('click', () => H.close());
  const nx = body.querySelector('.mme-nextb'); if(nx) nx.addEventListener('click', () => { celebrating = null; render(); sayChallenge(); });
  const bk = body.querySelector('.mme-back'); if(bk) bk.addEventListener('click', () => { celebrating = null; H.close(); });
}
function shake(el){ el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); H.sfx('bad'); }
function answerOpt(b, c){
  if(b.dataset.o === c.ans){
    b.classList.add('right');
    if(c.type === 'vowel' && !E.vowels.includes(c.ans)) E.vowels.push(c.ans);
    if(c.type === 'cons' && !E.cons.includes(c.ans)) E.cons.push(c.ans);
    E.quiz++;
    setTimeout(() => win(c), 350);
  }else{ shake(b); body.querySelectorAll('.mme-opt').forEach(x => x.disabled = true); setTimeout(() => fail(c), 500); }
}
function tapLetter(b, c){
  c.typed = c.typed || [];
  if(c.typed.length >= c.word.length) return;
  const k = +b.dataset.t, t = c.tray[k];
  t.used = true; c.typed.push(k); H.sfx('pick'); speakLetter ? speakLetter(t.x) : say(t.x.toLowerCase());
  if(c.typed.length < c.word.length){ render(); return; }
  // completou os campos: confere a palavra escrita
  const w = c.typed.map(i => c.tray[i].x).join('');
  render();
  if(w === c.word){
    for(const x of c.word){ if(VOW.includes(x)){ if(!E.vowels.includes(x)) E.vowels.push(x); } else if(!E.cons.includes(x)) E.cons.push(x); }
    // usa as letras da mochila
    for(const x of c.word) G.letters[x] = Math.max(0, (G.letters[x] || 0) - 1);
    setTimeout(() => win(c), 350);
  }else{
    body.querySelectorAll('.mme-slot').forEach(x => x.classList.add('bad'));
    body.querySelectorAll('[data-t], [data-del]').forEach(x => x.disabled = true);
    H.sfx('bad');
    setTimeout(() => fail(c), 900);
  }
}
function delLetter(c){
  if(!c.typed || !c.typed.length) return;
  const k = c.typed.pop(); c.tray[k].used = false; H.sfx('put'); render();
}
function tapSyl(b, c){
  const t = c.order[+b.dataset.s], next = c.syl[c.placed];
  if(t.s !== next){ shake(b); body.querySelectorAll('[data-s]').forEach(x => x.disabled = true); setTimeout(() => fail(c), 500); return; }
  t.used = true; c.placed++; hintNext = false; H.sfx('pick'); speakS(t.s);
  if(c.placed >= c.syl.length){ render(); setTimeout(() => win(c), 450); }
  else render();
}
function speakS(s){ if(typeof speakSyllable === 'function') speakSyllable(s); else say(s.toLowerCase()); }
function hint(h, c){
  if(h === 'say'){ say(c.word.toLowerCase(), undefined, true); return; }
  if(h === 'pic'){ const im = body.querySelector('.mme-pic'); if(im) im.classList.toggle('big'); return; }
  if(h === 'skip'){
    if(tab === 'syl') chS = E.curS = makeSyl(); else ch = E.cur = makeChallenge();
    hintNext = false; render(); sayChallenge(); H.save(); return;
  }
  if(h === 'first'){
    if(c.type === 'form' && c.tray && c.placed === 0){ const t = c.tray.find(t => !t.used && t.x === c.word[0]); if(t){ t.used = true; c.placed = 1; render(); say(c.word[0].toLowerCase()); } }
    else if(c.type === 'syl' && c.placed === 0){ const t = c.order.find(t => !t.used && t.s === c.syl[0]); if(t){ t.used = true; c.placed = 1; render(); speakS(t.s); } }
    else { hintNext = true; render(); }
    return;
  }
  if(h === 'next'){ hintNext = true; render(); }
}

// ---------- acertou! ----------
function rewardFor(c){
  if(c.type === 'vowel' || c.type === 'cons') return {m:12, g:1};
  if(c.type === 'vocab') return {m:20, g:1};
  if(c.type === 'syl') return {m:30, g:1, bonus:30};
  const n = c.word.length;
  if(n <= 3) return {m:20, g:1};
  if(n <= 5) return {m:45, g:2, bonus:45};
  E.hats++;
  return {m:90, g:3, bonus:60, special:['worker', 'hat', 'unlock'][E.hats % 3]};
}
// acertou: se alguma parte do prêmio der erro, a criança ainda ganha e vê o botão Próximo
let winPrize = null;
function win(c){
  winPrize = null;
  try { winInner(c); }
  catch(e){
    setTimeout(() => { throw e; });   // aparece na faixinha de erro do jogo
    try { if(!celebrating){ const prize = winPrize !== null ? winPrize : H.reward({m:30, g:1}); celebrating = {type:c.type, word:c.word, syl:c.syl, art:c.art, prize, levelUp:null, next:null}; } } catch(_){}
    if(!celebrating) celebrating = {type:c.type, word:c.word, syl:c.syl, art:c.art, prize:'', levelUp:null, next:null};
    try { if(tab === 'pal' && (!ch || ch === c)) ch = E.cur = makeChallenge(); } catch(_){}
    try { render(); } catch(_){}
  }
}
function winInner(c){
  const r = rewardFor(c);
  if(!E.learned.includes(c.word)) E.learned.push(c.word);
  if(c.type === 'form'){ E.words++; H.emit('word'); }
  else if(c.type === 'syl'){ E.syl++; H.emit('syl'); E.words++; H.emit('word'); }
  else { H.emit('quiz'); }
  let levelUp = null;
  if(tab === 'pal' && !c.free){
    if(c.li === E.lvl && E.lvl < LEVELS.length){
      E.done++;
      if(E.done >= LEVELS[E.lvl].goal){
        E.lvl++; E.done = 0; E.play = null;
        levelUp = E.lvl >= LEVELS.length ? 'Todos os níveis completos!' : `Nível ${E.lvl + 1} liberado: ${LEVELS[E.lvl].name}!`;
        r.g += 2; r.m += 50;
      }
    }
    ch = E.cur = makeChallenge();
  }else{
    chS = E.curS = makeSyl();
  }
  const prize = winPrize = H.reward(r);
  // incentivo: quanto falta para o próximo nível
  let next = null;
  if(!levelUp && tab === 'pal' && !c.free && c.li === E.lvl && E.lvl < LEVELS.length){
    const L = LEVELS[E.lvl], falta = L.goal - E.done;
    next = {done:E.done, goal:L.goal, txt:falta === 1 ? 'Só mais 1 para o próximo nível!' : `Faltam ${falta} para o próximo nível!`};
  }
  celebrating = {type:c.type, word:c.word, syl:c.syl, art:c.art, prize, levelUp, next};
  H.sfx('win');
  say('Muito bem! ' + c.word.toLowerCase());
  H.save();
  render();
}

function onLetter(ch2){
  if(VOW.includes(ch2)){ if(!E.vowels.includes(ch2)) E.vowels.push(ch2); }
  else if(!E.cons.includes(ch2)) E.cons.push(ch2);
  if(isOpen && !celebrating) render();
}
function onEvent(){}
return {waitLeft:() => waitLeft('waitP'), init, open, close, neededLetters, onLetter, onEvent, get isOpen(){ return isOpen; }, LEVELS, get state(){ return E; }, get cur(){ return ch; }, get curS(){ return chS; }, render};
})();
