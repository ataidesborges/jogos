// ============================================================
// Contas com Figuras — três modos (os botões do topo):
//  • Somar: 3 bananas + 2 bananas = ?   (resultado até 10)
//  • Subtrair: 5 bananas, 2 ficam riscadas = ?   (até 10)
//  • Multiplicar: 3 grupos de 2 bananas = ?   (até 5 × 5)
// A voz lê a conta ("três mais dois"). 10 contas por jogo.
// (depende de word-bank.js, shared-utils.js e math-utils.js)
// ============================================================

const qStage = document.getElementById('qStage');
const csVisual = document.getElementById('csVisual');
const csExpr = document.getElementById('csExpr');
const qOptions = document.getElementById('qOptions');
const qQuestion = document.getElementById('qQuestion');
const qProgress = document.getElementById('qProgress');
const qScore = document.getElementById('qScore');
const qFinal = document.getElementById('qFinal');
const qFinalText = document.getElementById('qFinalText');

const ROUNDS = 10;
const SIGN = {somar:'+', subtrair:'−', multiplicar:'×'};
const SPOKEN = {somar:'mais', subtrair:'menos', multiplicar:'vezes'};

// ---------- fichas da Tabuada Aventura ----------
// A cada 10 contas certas (somando todas as partidas) a criança ganha 1 ficha,
// a mesma ficha do mapa da Tabuada Aventura, e pode ir jogar uma fase.
const FICHA_GOAL = 10;
const HITS_KEY = 'fp-contas-acertos';
const FICHAS_KEY = 'fp-tabuada-fichas';
const readNum = k => { try{ return +(localStorage.getItem(k) || 0) || 0; }catch(e){ return 0; } };
const writeNum = (k, v) => { try{ localStorage.setItem(k, v); }catch(e){} };

function renderFicha(){
  const n = readNum(FICHAS_KEY);
  const tk = document.getElementById('csTokens');
  if(tk) tk.textContent = n;
  // na tabuada a ficha vem junto com a estrela, ao completar os 10 acertos
  document.getElementById('csFicha').textContent = `🎟️ ${table ? hitsRound : readNum(HITS_KEY)}/${FICHA_GOAL}`;
}
// conta um acerto; devolve true quando completou 10 e ganhou a ficha
function countHit(){
  let hits = readNum(HITS_KEY) + 1;
  const won = hits >= FICHA_GOAL;
  if(won){ hits = 0; writeNum(FICHAS_KEY, readNum(FICHAS_KEY) + 1); }
  writeNum(HITS_KEY, hits);
  renderFicha();
  return won;
}
async function offerAventura(){
  confetti(csExpr);
  say('Você ganhou uma ficha!', 0.95);
  const go = await askBox({icon:'🎟️', title:'Você ganhou uma ficha!',
    text:'Você acertou 10 contas! Quer jogar uma fase da Tabuada Aventura agora? Se preferir, a ficha fica guardada.',
    ok:'Jogar a aventura ▶', cancel:'Continuar contando'});
  if(go){ openAventura(next); return; }
  next();
}

// A Tabuada Aventura abre POR CIMA deste jogo (o mesmo jogo, numa janela que
// cobre a tela). Quando a fase acaba e a criança toca em "Voltar", a janela
// fecha e ela continua aqui de onde parou. Só carrega na hora de usar a ficha.
let aventuraBox = null, aventuraDone = null;
function openAventura(onClose){
  if(aventuraBox) return;
  clearTimeout(nextTimer);
  aventuraDone = onClose || null;
  aventuraBox = document.createElement('div');
  aventuraBox.className = 'aventura-box';
  aventuraBox.innerHTML = `<div class="aventura-wait"><span>🗺️</span>Abrindo a aventura...</div>
    <iframe title="Tabuada Aventura" src="tabuada-aventura.html?mapa=1&volta=contas&embed=1" allow="autoplay"></iframe>`;
  const frame = aventuraBox.querySelector('iframe');
  frame.addEventListener('load', ()=>{ aventuraBox && aventuraBox.classList.add('ready'); try{ frame.contentWindow.focus(); }catch(e){} });
  // o jogo vai para a tela cheia e a aventura abre DENTRO dela (assim ela não
  // some atrás da página nem fica com os detalhes aparecendo em volta)
  const gw = document.getElementById('gameWindow');
  if(gw && !gw.classList.contains('is-fs')){ const fb = document.getElementById('fsBtn'); if(fb) fb.click(); }
  const layer = gw && gw.querySelector('.fs-layer');
  (layer || overlayRoot()).appendChild(aventuraBox);
  document.body.classList.add('aventura-on');
  if('speechSynthesis' in window) try{ speechSynthesis.cancel(); }catch(e){}
}
function closeAventura(){
  if(!aventuraBox) return;
  aventuraBox.remove(); aventuraBox = null;
  document.body.classList.remove('aventura-on');
  renderFicha();
  if(window.Turma && Turma.refresh) Turma.refresh();
  const done = aventuraDone; aventuraDone = null;
  if(done) done();
}
window.addEventListener('message', e=>{
  if(e.origin === location.origin && e.data && e.data.tt === 'aventura-fechar') closeAventura();
});
// botões iguais aos da Tabuada Aventura: o Mapa abre a aventura por cima
// (na volta continua a conta de onde parou) e a Loja leva à loja das moedas
document.getElementById('csMapBtn').addEventListener('click', ()=>{
  openAventura(()=>{ if(locked && !qStage.hidden) next(); });
});
document.getElementById('csCharBtn').addEventListener('click', ()=>{
  if(window.Turma && Turma.pick) Turma.pick({title:'Quem vai jogar?'});
});
document.getElementById('csShopBtn').addEventListener('click', e=>{
  if(window.Turma && Turma.goShop) Turma.goShop(e); else location.href = 'loja.html?fs=1';
});

let mode = 'somar';
// tabuada escolhida: 0 = "Livre" (contas pequenas, para os menores); 1 a 10 = tabuada do N
const TABLE_KEY = 'fp-contas-tabuada';
let table = Math.max(1, Math.min(10, readNum(TABLE_KEY))); // sem o Livre: sempre uma tabuada de 1 a 10
// estrelas de cada tabuada, por operação: {somar:{3:true}, multiplicar:{2:true}, ...}
const TSTARS_KEY = 'fp-contas-tabuadas';
const tableStars = (()=>{ try{ return JSON.parse(localStorage.getItem(TSTARS_KEY)) || {}; }catch(e){ return {}; } })();
const hasTableStar = (m, t) => !!(tableStars[m] && tableStars[m][t]);
const saveTableStars = () => { try{ localStorage.setItem(TSTARS_KEY, JSON.stringify(tableStars)); }catch(e){} };
const countTableStars = () => Object.values(tableStars).reduce((n, o) => n + Object.keys(o || {}).length, 0);
// o botão "Zerar estrelas e pontos deste jogo" apaga também estas estrelas e as fichas
starsExtra.push({count:countTableStars, clear:()=>{ try{ localStorage.removeItem(TSTARS_KEY); }catch(e){} }});
resetExtra.push({
  count:()=> readNum(FICHAS_KEY) + (readNum(HITS_KEY) ? 1 : 0),
  text:()=> { const n = readNum(FICHAS_KEY); return n ? `${n} ${n === 1 ? 'ficha' : 'fichas'} da aventura` : 'a contagem da próxima ficha'; },
  clear:()=>{ writeNum(FICHAS_KEY, 0); writeNum(HITS_KEY, 0); },
});
// e as fases do mapa da aventura voltam para a fase 1
const MAP_KEY = 'fp-tabuada-mapa';
resetExtra.push({
  count:()=> { try{ const m = JSON.parse(localStorage.getItem(MAP_KEY)) || {}; return Object.keys(m.done || {}).length; }catch(e){ return 0; } },
  text:n => `${n} ${n === 1 ? 'fase feita' : 'fases feitas'} do mapa (volta para a fase 1)`,
  clear:()=>{ try{ localStorage.removeItem(MAP_KEY); }catch(e){} },
});
// na tabuada a partida vai até 10 acertos: errar não conta e a conta volta depois
let hitsRound = 0;
let bag = []; // na tabuada, cada número de 1 a 10 aparece uma vez a cada 10 contas
let round = 0, score = 0, tries = 0, locked = false;
let current = null; // {a, b, answer, item}
let lastKey = '';
let nextTimer = null;

function makeProblem(){
  if(table) return tableProblem();
  let a, b;
  for(let k = 0; k < 30; k++){
    if(mode === 'somar'){ a = randInt(1, 6); b = randInt(1, 10 - a); }
    else if(mode === 'subtrair'){ a = randInt(2, 10); b = randInt(1, a - 1); }
    else { a = randInt(2, 5); b = randInt(1, 5); } // pelo menos 2 grupos
    if(`${a},${b}` !== lastKey) break;
  }
  lastKey = `${a},${b}`;
  const answer = mode === 'somar' ? a + b : mode === 'subtrair' ? a - b : a * b;
  return {a, b, answer, item: randomCountable(current && current.item)};
}

// tabuada do N (como na Tabuada Aventura): N+n, (N+n)−N, N×n
function tableProblem(){
  if(!bag.length){ bag = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]); if(bag[bag.length - 1] === +lastKey) bag.reverse(); }
  const t = table, n = bag.pop();
  lastKey = String(n);
  let a, b, answer;
  if(mode === 'somar'){ a = t; b = n; answer = t + n; }
  else if(mode === 'subtrair'){ a = t + n; b = t; answer = n; }
  else { a = t; b = n; answer = t * n; } // t grupos de n
  return {a, b, answer, n, item: randomCountable(current && current.item)};
}

// escolher a tabuada: 1, 2, ... 10
function renderTables(){
  const box = document.getElementById('csTables');
  box.innerHTML = '<span class="cs-tables-label">Tabuada do:</span>';
  // no alto (também na tela cheia): qual tabuada está jogando
  const pill = document.getElementById('csTabPill');
  if(pill) pill.textContent = table ? `Tabuada do ${table}` : 'Livre';
  [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].forEach(n=>{
    const b = document.createElement('button');
    b.type = 'button';
    // no Livre a estrela é a da operação (Somar, Subtrair, Multiplicar): 7 ou mais de 10
    const done = n ? hasTableStar(mode, n) : !!((starsAll()[PAGE_ID] || {got:{}}).got[mode]);
    b.className = 'cs-table' + (n === table ? ' active' : '') + (n ? '' : ' free') + (done ? ' done' : '');
    b.innerHTML = (n ? n : 'Livre') + (done ? '<span class="cs-table-star" aria-hidden="true">★</span>' : '');
    b.title = n ? `Tabuada do ${n}${done ? ' (já tem a estrela)' : ''}` : `Contas pequenas, até 10${done ? ' (já tem a estrela)' : ''}`;
    b.setAttribute('aria-pressed', n === table);
    b.addEventListener('click', ()=>{
      table = n; bag = [];
      writeNum(TABLE_KEY, n);
      renderTables();
      say(n ? `Tabuada do ${n}!` : 'Vamos contar!', 1);
      start();
    });
    box.appendChild(b);
  });
}

const fig = (item, extra) => `<span class="cs-fig${extra ? ' ' + extra : ''}"><img src="${item.art}" alt=""></span>`;

function renderVisual(p){
  const {a, b, item} = p;
  let html = '';
  if(mode === 'somar'){
    const cols = n => `style="grid-template-columns:repeat(${Math.min(5, n)}, auto)"`;
    html = `<div class="cs-group" ${cols(a)}>${fig(item).repeat(a)}</div><div class="cs-sign">+</div><div class="cs-group" ${cols(b)}>${fig(item).repeat(b)}</div>`;
  } else if(mode === 'subtrair'){
    // as que "saem" ficam riscadas e apagadinhas
    html = `<div class="cs-group" style="grid-template-columns:repeat(${Math.min(5, a)}, auto)">${fig(item).repeat(a - b)}${fig(item, 'gone').repeat(b)}</div>`;
  } else {
    // a grupos de b figuras
    const box = `<div class="cs-box" style="--cols:${Math.min(5, b)}">${fig(item).repeat(b)}</div>`;
    html = `<div class="cs-boxes">${box.repeat(a)}</div>`;
  }
  csVisual.innerHTML = html;
  csVisual.className = 'cs-visual mode-' + mode + ((a + b > 9 || a * b > 12) ? ' many' : '') + (table ? ' tab' : '');
  sizeFigs(p);
}

// grupos lado a lado na multiplicação (celular em pé: 2)
const perRow = w => w > 560 ? 4 : w > 380 ? 3 : 2;
// na tabuada podem ser até 100 figuras: elas encolhem para caber,
// em fileiras de 5 (fica fácil contar de 5 em 5)
function sizeFigs(p){
  if(!table){ csVisual.style.removeProperty('--fig'); return; }
  const total = mode === 'somar' ? p.a + p.b : mode === 'subtrair' ? p.a : p.a * p.b;
  let px = total <= 10 ? 60 : total <= 20 ? 50 : total <= 40 ? 42 : total <= 60 ? 36 : 32;
  const w = (csVisual.clientWidth || 680) - 36;
  // em tela cheia também precisa caber na altura (sem rolar a tela)
  const fs = document.getElementById('gameWindow').classList.contains('is-fs');
  // quantas figuras ficam lado a lado numa fileira
  const c5 = n => Math.min(5, n);
  const across = mode === 'somar' ? c5(p.a) + c5(p.b) + 2.2
    : mode === 'subtrair' ? c5(p.a)
    : c5(p.b) * Math.min(p.a, perRow(w)) + Math.min(p.a, perRow(w)) * .9;
  px = Math.max(15, Math.min(px, Math.floor(w / (across * 1.12))));
  if(fs){
    const rows5 = n => Math.ceil(n / 5);
    const pr = perRow(w);
    const rows = mode === 'somar' ? Math.max(rows5(p.a), rows5(p.b))
      : mode === 'subtrair' ? rows5(p.a)
      : Math.ceil(p.a / pr) * rows5(p.b) + Math.ceil(p.a / pr) * .55; // grupos + bordas
    const budget = Math.max(90, innerHeight - 380); // o resto: barra, tabuadas, conta e respostas
    px = Math.max(14, Math.min(px, Math.floor(budget / (rows * 1.18))));
  }
  csVisual.style.setProperty('--fig', px + 'px');
}
window.addEventListener('resize', ()=>{ if(current) sizeFigs(current); });
document.getElementById('gameWindow').classList.add('cs-win'); // regras de tela cheia só deste jogo

function loadRound(){
  locked = false; tries = 0;
  const p = current = makeProblem();
  renderVisual(p);
  csExpr.innerHTML = `<span>${p.a}</span><span class="op">${SIGN[mode]}</span><span>${p.b}</span><span class="op">=</span><span class="ans">?</span>`;
  qQuestion.textContent = mode === 'multiplicar' ? `${p.a} ${p.a === 1 ? 'grupo' : 'grupos'} de ${p.b}. Quanto dá?` : 'Qual é o resultado?';
  const maxOpt = table ? Math.max(p.answer + 6, 12) : mode === 'multiplicar' ? 25 : 10;
  renderNumberOptions(qOptions, numberOptions(p.answer, 4, maxOpt, 0), choose);
  qProgress.textContent = table ? `Acertos: ${hitsRound} de ${ROUNDS}` : `Conta ${round + 1} de ${ROUNDS}`;
  qScore.textContent = roundPts(Math.round(score / 10));
  setTimeout(readAloud, 300);
}

function readAloud(){
  if(current) say(`${current.a} ${SPOKEN[mode]} ${current.b}`, 0.85);
}

function choose(btn, v){
  if(locked) return;
  if(v === current.answer){
    locked = true;
    btn.classList.add('right');
    csExpr.querySelector('.ans').textContent = v;
    csExpr.querySelector('.ans').classList.add('done');
    const earned = tries === 0 ? 10 : 5;
    hitsRound++;
    if(table) qProgress.textContent = `Acertos: ${hitsRound} de ${ROUNDS}`;
    score += earned;
    addPoints(earned);
    qScore.textContent = roundPts(Math.round(score / 10));
    ping(true);
    confetti(csExpr);
    collectSticker(current.item.word, earned);
    say(`${current.a} ${SPOKEN[mode]} ${current.b}, igual a ${v}!`, 0.85);
    // 10º acerto da tabuada: sem narração, já segue para o jogo
    if(table && hitsRound >= ROUNDS){ stopSpeech(); renderFicha(); nextTimer = setTimeout(next, 600); }
    else if(table){ renderFicha(); nextTimer = setTimeout(next, 2300); }
    else nextTimer = setTimeout(countHit() ? offerAventura : next, 2300);
  } else {
    // uma tentativa só: errou, mostra a certa e segue
    locked = true;
    missAnswer(btn, b => b._v === current.answer, `Ops! ${current.a} ${SIGN[mode]} ${current.b} = <b>${current.answer}</b>`);
    const ans = csExpr.querySelector('.ans');
    ans.textContent = current.answer; ans.classList.add('done', 'missed');
    say(`${current.a} ${SPOKEN[mode]} ${current.b} é igual a ${current.answer}.`, 0.85);
    // na tabuada a conta errada volta mais tarde (não na próxima)
    if(table) bag.splice(Math.floor(Math.random() * bag.length), 0, current.n);
    nextTimer = setTimeout(next, MISS_DELAY + 300);
  }
}

function start(){
  clearTimeout(nextTimer);
  round = 0; score = 0; current = null; bag = []; hitsRound = 0;
  renderFicha();
  document.getElementById('qAgainBtn').textContent = 'Jogar de novo';
  qFinal.hidden = true;
  qStage.hidden = false;
  loadRound();
}

function next(){
  round++;
  if(table ? hitsRound >= ROUNDS : round >= ROUNDS) finish();
  else loadRound();
}

function finish(){
  if(table){
    // tabuada completa: ganha a estrela (fica marcada no número lá em cima) e a
    // ficha, já passa para a próxima tabuada e vai direto para a aventura
    const t = table, m = mode;
    (tableStars[m] = tableStars[m] || {})[t] = true;
    saveTableStars();
    writeNum(FICHAS_KEY, readNum(FICHAS_KEY) + 1);
    hitsRound = 0;
    const nxt = Math.min(10, t + 1);
    table = nxt; bag = [];
    writeNum(TABLE_KEY, nxt);
    renderTables(); renderFicha();
    qProgress.textContent = `Tabuada do ${t} completa! ⭐`;
    confetti(csExpr);
    ping(true);
    nextTimer = setTimeout(()=> openAventura(start), 400); // na volta já começa a próxima tabuada
    return;
  }
  qStage.hidden = true;
  qFinal.hidden = false;
  endRound(mode, Math.round(score / 10), ROUNDS);
  // a estrela do Livre aparece depois da fala da nota: marca no botão "Livre"
  setTimeout(renderTables, Math.max(0, speechLeftMs() - 400) + 1200);
  qProgress.textContent = 'Fim de jogo';
  confetti(qFinal);
  ping(true);
}

document.getElementById('qListen').addEventListener('click', readAloud);
document.querySelectorAll('.level-btn').forEach(btn=>{
  btn.addEventListener('click', ()=>{
    document.querySelectorAll('.level-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    mode = btn.dataset.level;
    renderTables(); // as estrelas das tabuadas são de cada operação
    start();
  });
});
// "Novo jogo": zera tudo deste jogo (estrelas, pontos, fichas e as fases do mapa)
// e começa do zero. Se ainda não tem nada para zerar, só começa um jogo novo.
resetThisGame.onEmpty = start;
resetThisGame.title = 'Começar um jogo novo do zero?';
document.getElementById('qNewBtn').addEventListener('click', resetThisGame);
document.getElementById('qAgainBtn').addEventListener('click', start);

// ---------- Init ----------
initCommon('contas');
// aqui quem zera é o "Novo jogo": o botãozinho de baixo sai
document.getElementById('starsReset')?.remove();
renderTables();
renderFicha();
window.addEventListener('pageshow', renderFicha); // voltando da aventura, atualiza as fichas
start();
