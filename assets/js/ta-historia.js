// ============================================================
// Tabuada Aventura: HISTÓRIA, MAPA e PROGRESSO
//  "Tio Tatá e o Livro das Tabuadas": o Besouro de Fogo roubou o Livro
//  Mágico das Tabuadas e espalhou as 10 páginas pelo mundo. A capivara,
//  o tatu-bola e o robozinho partem para recuperar as páginas.
//  • A cada 10 contas certas a criança ganha 1 FICHA para jogar uma fase.
//  • O MAPA mostra os mundos, as fases feitas, estrelas e páginas.
//  • Cenas curtas (balões de fala) contam a história entre as fases.
// (usa ta-corrida.js e ta-fases.js; variáveis do jogo em tabuada-aventura.js)
// ============================================================

const MAP_KEY = 'fp-tabuada-mapa';
const TOKEN_KEY = 'fp-tabuada-fichas';
let mapProg = (()=>{ try{ return JSON.parse(localStorage.getItem(MAP_KEY)) || {done:{}}; }catch(e){ return {done:{}}; } })();
let tokens = +(localStorage.getItem(TOKEN_KEY) || 0);
const saveMap = () => { try{ localStorage.setItem(MAP_KEY, JSON.stringify(mapProg)); }catch(e){} };
const saveTokens = () => { try{ localStorage.setItem(TOKEN_KEY, tokens); }catch(e){} renderTokens(); };
const profOn = () => typeof isProf === 'function' && isProf(); // Modo Professor (professor.js)
function renderTokens(){ document.querySelectorAll('[data-tokens]').forEach(el => el.textContent = profOn() ? '∞' : tokens); }

// mundos e fases (os mundos 2 a 5 chegam nas próximas etapas)
const WORLDS = [
  {id:1, name:'Floresta', icon:'🌳', color:'#16A34A', levels:['1-1', '1-2']},
  {id:2, name:'Praia', icon:'🏖️', color:'#0EA5E9', levels:['2-1', '2-2']},
  {id:3, name:'Montanha de Neve', icon:'🏔️', color:'#64748B', levels:['3-1', '3-2', '3-3']},
  {id:4, name:'Caverna', icon:'🕯️', color:'#7C3AED', levels:['4-1', '4-2']},
  {id:5, name:'Vulcão', icon:'🌋', color:'#DC2626', levels:['5-1', '5-2', 'chefe']},
];
const ALL_LEVEL_IDS = WORLDS.flatMap(w => w.levels);
const levelReady = id => !!(window.LEVEL_DEFS && LEVEL_DEFS[id]);
function levelUnlocked(id){
  const i = ALL_LEVEL_IDS.indexOf(id);
  if(profOn()) return levelReady(id);
  if(i <= 0) return levelReady(id);
  return levelReady(id) && !!mapProg.done[ALL_LEVEL_IDS[i - 1]];
}
const pagesFound = () => Object.values(mapProg.done).filter(d => d.page).length;
const nextLevel = () => ALL_LEVEL_IDS.find(id => levelUnlocked(id) && !mapProg.done[id]);

// ---------- prêmio de Mestre: completou TODAS as fases ----------
const mapComplete = () => ALL_LEVEL_IDS.every(id => !!mapProg.done[id]);
// entrega o kit uma vez (vale também para quem já tinha completado antes)
function grantMaster(){
  if(!mapComplete() || MASTER_ITEMS.every(it => owned.has(it.id))) return false;
  MASTER_ITEMS.forEach(it => owned.add(it.id));
  saveJSON(OWNED_KEY, [...owned]);
  // quem venceu já sai vestido de Mestre
  const who = charId || 'capivara';
  const eq = equipped[who] = equipped[who] || {};
  MASTER_ITEMS.forEach(it => eq[it.slot] = it.id);
  saveJSON(EQUIP_KEY, equipped);
  mapProg.masterNew = true; saveMap();
  return true;
}
function showMasterPrize(){
  // espera a história acabar; só aparece no mapa e uma vez só na tela
  if(!mapProg.masterNew || storyEl || $('taMap').hidden || document.querySelector('.ta-master-veil')) return;
  const veil = document.createElement('div');
  veil.className = 'ta-master-veil';
  veil.setAttribute('role', 'dialog');
  veil.setAttribute('aria-modal', 'true');
  veil.innerHTML = `<div class="ta-master">
      <img src="assets/images/itens/medalhaMestre.webp" alt="">
      <h3>Você é MESTRE DA TABUADA! 👑</h3>
      <p>Completou todas as fases e ganhou o kit que ninguém consegue comprar:</p>
      <div class="ta-master-items">${MASTER_ITEMS.map(it => `<figure><img src="assets/images/itens/${it.id}.webp" alt=""><figcaption>${it.name}</figcaption></figure>`).join('')}</div>
      <p>Ele já está no seu personagem e vale em todos os jogos.</p>
      <button type="button" class="m-new-btn">Oba! ▶</button>
    </div>`;
  overlayRoot().appendChild(veil);
  const btn = veil.querySelector('button');
  btn.addEventListener('click', ()=>{
    veil.remove(); stopSpeech();
    mapProg.masterNew = false; saveMap();
    portrait($('taCharIcon'), charId || 'capivara', 0);
    portrait(taTrackChar, charId || 'capivara', 0);
  });
  btn.focus();
  confetti(veil.firstElementChild);
  tone([523, 659, 784, 1047, 784, 1047, 1319], 1.2, 'triangle', .07);
  say('Você é Mestre da Tabuada! Ganhou um prêmio que ninguém consegue comprar!', 0.95);
}

// ---------- veio de outro jogo (ex.: Contas com Figuras) ----------
// No fim da fase, "Voltar" leva de volta ao jogo de onde a criança veio.
const RETURN_GAMES = {contas:{url:'contas.html', name:'Contas com Figuras'}};
const RETURN_KEY = 'tt-volta';
(function(){
  const m = location.search.match(/[?&]volta=([a-z-]+)/);
  try{
    if(m && RETURN_GAMES[m[1]]) sessionStorage.setItem(RETURN_KEY, m[1]);
    else if(!m) sessionStorage.removeItem(RETURN_KEY); // entrou direto na Tabuada Aventura
  }catch(e){}
})();
function returnGame(){
  try{ return RETURN_GAMES[sessionStorage.getItem(RETURN_KEY)] || null; }catch(e){ return null; }
}
const backLabel = () => { const g = returnGame(); return g ? `Voltar ao ${g.name} ▶` : 'Voltar às contas ▶'; };
// botão "Voltar" do fim da fase, do fim dos corações e do mapa
// aberta por cima de outro jogo (?embed=1): "Voltar" só fecha a janela
const EMBED = /[?&]embed=1/.test(location.search);
if(EMBED) document.documentElement.classList.add('ta-embed');
function goBackFromRun(){
  if(EMBED && window.parent !== window){
    stopSpeech && stopSpeech();
    window.parent.postMessage({tt:'aventura-fechar'}, location.origin);
    return;
  }
  const g = returnGame();
  if(g){
    try{ sessionStorage.removeItem(RETURN_KEY); }catch(e){}
    location.href = g.url;
    return;
  }
  showQuiz();
}

// ganhou uma ficha (10 contas certas)
function earnToken(){
  tokens++;
  saveTokens();
  // acertou as 10: já abre a próxima fase (com o botão Jogar grande), sem passar pelo
  // mapa nem por história. Sem fase nova, mostra o mapa.
  const nx = nextLevel();
  if(nx){ if(!mapProg.intro){ mapProg.intro = true; saveMap(); } playLevel(nx, true); }
  else showMap('ganhou');
}

// ---------- história (balões de fala) ----------
const TATA_IMG = 'assets/images/tio-tata-rosto.webp';
const STORY = {
  intro:[
    {who:'vilao', text:'Ha ha ha! Roubei o Livro das Tabuadas do Tio Tatá e espalhei as 10 páginas pelo mundo!'},
    {who:'tata', text:'Me ajude a recuperar as páginas! A cada 10 contas certas, você ganha uma ficha para jogar uma fase.'},
  ],
  'antes-1-1':[{who:'tata', text:'Ache os 3 filhotes perdidos para abrir o portão da floresta!'}],
  'depois-1-1':[{who:'tata', text:'Filhotes salvos! O Besouro fugiu para o Ninho das Abelhas.'}],
  'antes-1-2':[{who:'tata', text:'Cuidado com as abelhas, as pedras que caem e as bolas de espinho!'}],
  'depois-1-2':[{who:'vilao', text:'Grrr! Vocês nunca vão me pegar no fundo do mar!'}],
  'antes-2-1':[{who:'tata', text:'Pegue a máscara de mergulho 🤿 e nade até o fundo do mar!'}],
  'depois-2-1':[{who:'tata', text:'Muito bem! Agora o recife perigoso nos espera.'}],
  'antes-2-2':[{who:'tata', text:'O recife é cheio de peixes e águas-vivas. Nade com cuidado!'}],
  'depois-2-2':[{who:'vilao', text:'Ainda tenho muitas páginas... e a Montanha de Neve vai congelar vocês!'}],
  'antes-3-1':[{who:'tata', text:'Na montanha o chão de gelo escorrega. Cuidado com os pingentes e o vento!'}],
  'depois-3-1':[{who:'tata', text:'Muito bem! Agora, todos para o trenó!'}],
  'antes-3-2':[{who:'tata', text:'Desça de trenó só pulando. Depois... corra da bola de neve gigante!'}],
  'depois-3-2':[{who:'vilao', text:'Vou fugir voando! Ninguém me alcança nas nuvens!'}],
  'antes-3-3':[{who:'tata', text:'Pegue o aviãozinho e voe atrás do Besouro! Segure PULAR para subir.'}],
  'depois-3-3':[{who:'tata', text:'O Besouro se escondeu numa caverna escura... vamos atrás dele!'}],
  'antes-4-1':[{who:'tata', text:'Está escuro! Acenda as lanternas, empurre caixas e puxe alavancas.'}],
  'depois-4-1':[{who:'tata', text:'Achamos pegadas de fogo... elas vão para a mina de cristais!'}],
  'antes-4-2':[{who:'tata', text:'Suba no carrinho da mina e use a melancia para empurrar a pedra pesada!'}],
  'depois-4-2':[{who:'vilao', text:'Chega! Venham me enfrentar no meu Vulcão... se tiverem coragem!'}],
  'antes-5-1':[{who:'tata', text:'Chegamos ao Vulcão! Cuidado com a lava e com os jatos de fogo.'}],
  'depois-5-1':[{who:'vilao', text:'Vocês não vão subir até o meu trono!'}],
  'antes-5-2':[{who:'tata', text:'Falta pouco! Suba até o topo do vulcão.'}],
  'depois-5-2':[{who:'tata', text:'O trono do Besouro está logo ali. Prepare-se para a grande batalha!'}],
  'antes-chefe':[
    {who:'vilao', text:'Ha ha! A última página é minha. Tentem me pegar, se puderem!'},
    {who:'tata', text:'Toque na resposta certa para ganhar poderes e depois use o botão do raio. Você consegue!'},
  ],
  'depois-chefe':[
    {who:'vilao', text:'Nããão! Os poderes da tabuada são fortes demais... Eu devolvo o livro!'},
    {who:'tata', text:'Parabéns! Todas as páginas voltaram para o Livro das Tabuadas. Você é um herói da matemática!'},
  ],
};

// As histórias do Tio Tatá estão desligadas: eram muitos botões para as crianças
// apertarem antes de jogar. Os textos ficam guardados em STORY para usar depois.
const STORIES_ON = false;
let storyEl = null;
function showStory(key, onDone){
  if(!STORIES_ON){ onDone && onDone(); return; }
  const lines = STORY[key];
  if(!lines){ onDone && onDone(); return; }
  closeStory();
  let i = 0;
  storyEl = document.createElement('div');
  storyEl.className = 'ta-story';
  storyEl.setAttribute('role', 'dialog');
  storyEl.setAttribute('aria-modal', 'true');
  overlayRoot().appendChild(storyEl);
  const paint = ()=>{
    const l = lines[i];
    const isVilao = l.who === 'vilao';
    storyEl.innerHTML = `<div class="ta-story-box ${isVilao ? 'vilao' : 'tata'}">
        <div class="ta-story-face">${isVilao ? '<span class="ta-vilao-face" aria-hidden="true"><img src="assets/images/chefe/ri.webp" alt=""></span>' : `<img src="${TATA_IMG}" alt="">`}</div>
        <div class="ta-story-talk">
          <b>${isVilao ? 'Besouro de Fogo' : 'Tio Tatá'}</b>
          <p>${l.text}</p>
          <div class="ta-story-btns">
            <button type="button" class="ta-story-skip">Pular história</button>
            <button type="button" class="m-new-btn ta-story-next">${i < lines.length - 1 ? 'Continuar ▶' : 'Vamos lá! ▶'}</button>
          </div>
        </div>
        <div class="ta-story-dots">${lines.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</div>
      </div>`;
    storyEl.querySelector('.ta-story-next').addEventListener('click', ()=>{ i++; if(i >= lines.length) finish(); else paint(); });
    storyEl.querySelector('.ta-story-skip').addEventListener('click', finish);
    say(l.text, isVilao ? 0.9 : 0.95);
  };
  const finish = ()=>{ closeStory(); stopSpeech(); onDone && onDone(); setTimeout(showMasterPrize, 300); };
  paint();
}
function closeStory(){ if(storyEl){ storyEl.remove(); storyEl = null; } }

// ---------- mapa da aventura ----------
function showMap(reason){
  stopRun();
  clearTimeout(nextTimer);
  taQuiz.hidden = true; taPick.hidden = true; taRun.hidden = true; $('taShop').hidden = true;
  $('taMap').hidden = false;
  grantMaster();
  renderMap(reason);
  if(mapProg.masterNew) setTimeout(showMasterPrize, 400); // depois da história, se houver
  if(!mapProg.intro){
    mapProg.intro = true; saveMap();
    showStory('intro');
  } else if(reason === 'ganhou'){
    say('Você ganhou uma ficha! Escolha uma fase no mapa.', 0.95);
  }
}
function hideMap(){ $('taMap').hidden = true; }

function renderMap(reason){
  renderTokens();
  $('taMapMaster').hidden = false;
  $('taMapMaster').innerHTML = `<img src="assets/images/itens/medalhaMestre.webp" alt="">` + (mapComplete()
    ? '<span>Mestre da Tabuada! Seu kit está na loja.</span>'
    : `<span>Complete todas as fases e ganhe o kit de Mestre (${ALL_LEVEL_IDS.filter(id => mapProg.done[id]).length} de ${ALL_LEVEL_IDS.length})</span>`);
  $('taMapPages').textContent = `${pagesFound()} de 10`;
  $('taMapBack').textContent = backLabel();
  $('taMapMsg').innerHTML = profOn()
    ? '🔑 <b>Modo Professor:</b> todas as fases liberadas. Nada do que jogar fica salvo.'
    : tokens
    ? `🎟️ Você tem <b>${tokens}</b> ${tokens === 1 ? 'ficha' : 'fichas'}. Escolha uma fase para jogar!`
    : `Acerte <b>10 contas</b> para ganhar uma ficha e jogar uma fase.`;
  $('taMapMsg').classList.toggle('has', profOn() || tokens > 0);
  // com ficha: um botão JOGAR bem grande para a próxima fase (as crianças não achavam a fase no mapa)
  let go = $('taMapGo');
  if(!go){
    go = document.createElement('button');
    go.type = 'button'; go.id = 'taMapGo'; go.className = 'btn-play ta-map-go';
    go.addEventListener('click', ()=>{ const id = nextLevel(); if(id) playLevel(id); });
    $('taMapMsg').after(go);
  }
  const nx = nextLevel();
  go.hidden = !(nx && (profOn() || tokens > 0));
  if(!go.hidden){ const d = window.LEVEL_DEFS && LEVEL_DEFS[nx]; go.innerHTML = `▶ Jogar${d ? `<small>${nx === 'chefe' ? '👑 Chefão' : 'Fase ' + nx}: ${d.name}</small>` : ''}`; }
  const box = $('taMapWorlds');
  box.innerHTML = '';
  const nxt = nextLevel();
  WORLDS.forEach(w=>{
    const ready = w.levels.some(levelReady);
    const div = document.createElement('div');
    div.className = 'ta-world' + (ready ? '' : ' soon');
    div.style.setProperty('--wc', w.color);
    div.innerHTML = `<div class="ta-world-head"><span class="ta-world-icon">${w.icon}</span><b>Mundo ${w.id}: ${w.name}</b>${ready ? '' : '<em>Em breve</em>'}</div><div class="ta-world-levels"></div>`;
    const lv = div.querySelector('.ta-world-levels');
    w.levels.forEach(id=>{
      const def = window.LEVEL_DEFS && LEVEL_DEFS[id];
      const done = mapProg.done[id];
      const open = levelUnlocked(id);
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'ta-node' + (done ? ' done' : '') + (open ? '' : ' locked') + (id === nxt ? ' next' : '');
      b.disabled = !open;
      const stars = [0, 1, 2].map(k => `<i class="${done && done.stars > k ? 'on' : ''}">★</i>`).join('');
      b.innerHTML = `<span class="ta-node-num">${id === 'chefe' ? '👑' : id}</span>
        <span class="ta-node-name">${def ? def.name : '???'}</span>
        <span class="ta-node-stars">${stars}${done && done.page ? '<b class="ta-node-page" title="Página encontrada">📜</b>' : ''}</span>
        ${open ? '' : '<span class="ta-node-lock" aria-hidden="true">🔒</span>'}`;
      b.addEventListener('click', ()=> playLevel(id));
      lv.appendChild(b);
    });
    box.appendChild(div);
  });
  // corrida livre: as fases sorteadas de antes
  const free = document.createElement('button');
  free.type = 'button';
  free.className = 'ta-node free';
  free.innerHTML = '<span class="ta-node-num">🎲</span><span class="ta-node-name">Corrida livre</span><span class="ta-node-stars"><small>fases sorteadas</small></span>';
  free.addEventListener('click', ()=> playLevel(null));
  box.appendChild(free);
}

function playLevel(id, noStory){
  if(!profOn() && tokens <= 0){
    missToast('Acerte 10 contas para ganhar uma ficha 🎟️');
    say('Acerte 10 contas para ganhar uma ficha!', 0.95);
    return;
  }
  if(!profOn()){ tokens--; saveTokens(); }
  hideMap();
  const go = ()=> openRun(id);
  if(id && !noStory && !mapProg.done[id] && STORY['antes-' + id]) showStory('antes-' + id, go);
  else go();
}

// chamada pela corrida quando a fase termina
function levelFinished(id, starsGot, page){
  if(!id) return;
  const was = mapProg.done[id] || {stars:0, page:false};
  const first = !mapProg.done[id];
  if(profOn()) return first; // mostrando o jogo: não marca a fase como feita
  mapProg.done[id] = {stars:Math.max(was.stars, starsGot), page:was.page || page};
  saveMap();
  return first;
}

// as estrelas das fases do mapa entram no "zerar este jogo" (shared-utils.js);
// o que já foi liberado e as páginas do livro continuam
starsExtra.push({
  count:() => Object.values(mapProg.done).reduce((n, d) => n + (d.stars || 0), 0),
  clear:() => { Object.values(mapProg.done).forEach(d => d.stars = 0); saveMap(); },
});
// zerar também as fichas e as fases do mapa (volta para a fase 1)
resetExtra.push({
  count:() => tokens,
  text:n => `${n} ${n === 1 ? 'ficha' : 'fichas'}`,
  clear:() => { tokens = 0; saveTokens(); try{ localStorage.removeItem('fp-contas-acertos'); }catch(e){} },
});
resetExtra.push({
  count:() => Object.keys(mapProg.done).length,
  text:n => `${n} ${n === 1 ? 'fase feita' : 'fases feitas'} do mapa (volta para a fase 1)`,
  clear:() => { try{ localStorage.removeItem(MAP_KEY); }catch(e){} },
});

function setupMap(){
  $('taMapBtn').addEventListener('click', ()=>{ if(taRun.hidden) showMap(); });
  $('taMapBack').addEventListener('click', ()=>{ if(returnGame()){ goBackFromRun(); return; } hideMap(); if(charId) showQuiz(); else showPicker(); });
  renderTokens();
}
