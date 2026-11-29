// ============================================================
// Tabuada Aventura: CARTEIRA e LOJA
//  As moedas pegas na corrida (e 5 por estrela) vão para a carteira.
//  A carteira, o personagem e as roupas valem para TODOS os jogos do site
//  (os outros jogos dão moedas a cada acerto, ver turma.js). A loja também
//  abre sozinha na página loja.html.
//  Na loja a criança compra acessórios (chapéus, óculos, costas e
//  rastros) e escolhe o que cada personagem usa. Tudo fica salvo
//  no aparelho. Comprou uma vez, pode usar em qualquer personagem.
// (usa ta-personagens.js; as variáveis do jogo vêm de tabuada-aventura.js)
// ============================================================

const WALLET_KEY = 'fp-tabuada-moedas';
const OWNED_KEY = 'fp-tabuada-itens';
const EQUIP_KEY = 'fp-tabuada-visual';

const SHOP_SLOTS = [
  {id:'color', name:'Cores', icon:'🎨'},
  {id:'head', name:'Chapéus', icon:'🎩'},
  {id:'eyes', name:'Óculos', icon:'🕶️'},
  {id:'back', name:'Costas', icon:'🦸'},
  {id:'effect', name:'Rastros', icon:'✨'},
];

// preços pensados para durar: uma corrida boa rende umas 100 a 130 moedas
const SHOP_ITEMS = [
  // chapéus
  {id:'flor', slot:'head', name:'Florzinha', price:70},
  {id:'bone', slot:'head', name:'Boné', price:120},
  {id:'gorro', slot:'head', name:'Gorro de inverno', price:160},
  {id:'festa', slot:'head', name:'Chapéu de festa', price:200},
  {id:'chef', slot:'head', name:'Chapéu de chef', price:260},
  {id:'orelhas', slot:'head', name:'Orelhas de coelho', price:300},
  {id:'fones', slot:'head', name:'Fones de ouvido', price:340},
  {id:'cauboi', slot:'head', name:'Chapéu de caubói', price:380},
  {id:'pirata', slot:'head', name:'Chapéu de pirata', price:420},
  {id:'mago', slot:'head', name:'Chapéu de mago', price:500},
  {id:'aureola', slot:'head', name:'Auréola', price:600},
  {id:'unicornio', slot:'head', name:'Chifre de unicórnio', price:750},
  {id:'coroa', slot:'head', name:'Coroa', price:900},
  {id:'astronauta', slot:'head', name:'Capacete de astronauta', price:1200},
  {id:'laco', slot:'head', name:'Laço', price:100},
  {id:'folhas', slot:'head', name:'Coroa de flores', price:240},
  {id:'tiara', slot:'head', name:'Tiara de princesa', price:550},
  {id:'viking', slot:'head', name:'Capacete viking', price:680},
  {id:'bruxa', slot:'head', name:'Chapéu de bruxa', price:720},
  // cores (mudam a cor do personagem que está na loja)
  {id:'corRosa', slot:'color', name:'Rosa chiclete', price:300},
  {id:'corAzul', slot:'color', name:'Azul do céu', price:300},
  {id:'corVerde', slot:'color', name:'Verde floresta', price:350},
  {id:'corRoxo', slot:'color', name:'Roxo mágico', price:400},
  {id:'corFogo', slot:'color', name:'Vermelho fogo', price:450},
  {id:'corNeve', slot:'color', name:'Branco neve', price:550},
  {id:'corNoite', slot:'color', name:'Azul da noite', price:650},
  {id:'corDourado', slot:'color', name:'Dourado', price:1000},
  // óculos
  {id:'redondos', slot:'eyes', name:'Óculos redondos', price:90},
  {id:'natacao', slot:'eyes', name:'Óculos de natação', price:150},
  {id:'escuros', slot:'eyes', name:'Óculos escuros', price:200},
  {id:'oculos3d', slot:'eyes', name:'Óculos 3D', price:260},
  {id:'coracao', slot:'eyes', name:'Óculos de coração', price:320},
  {id:'mascara', slot:'eyes', name:'Máscara de herói', price:400},
  {id:'monoculo', slot:'eyes', name:'Monóculo chique', price:480},
  {id:'nerd', slot:'eyes', name:'Óculos de nerd', price:170},
  {id:'estrela', slot:'eyes', name:'Óculos de estrela', price:380},
  // costas
  {id:'cachecol', slot:'back', name:'Cachecol', price:110},
  {id:'mochila', slot:'back', name:'Mochila', price:220},
  {id:'capa', slot:'back', name:'Capa de herói', price:450},
  {id:'asasBorboleta', slot:'back', name:'Asas de borboleta', price:650},
  {id:'asasAnjo', slot:'back', name:'Asas de anjo', price:850},
  {id:'jetpack', slot:'back', name:'Mochila-foguete', price:1100},
  {id:'violao', slot:'back', name:'Violão', price:520},
  {id:'asasDragao', slot:'back', name:'Asas de dragão', price:950},
  // rastros (aparecem na corrida)
  {id:'bolhas', slot:'effect', name:'Bolhas de sabão', price:280},
  {id:'coracoes', slot:'effect', name:'Rastro de corações', price:350},
  {id:'notas', slot:'effect', name:'Notas musicais', price:420},
  {id:'estrelas', slot:'effect', name:'Rastro de estrelas', price:500},
  {id:'brilho', slot:'effect', name:'Purpurina', price:600},
  {id:'fogo', slot:'effect', name:'Rastro de fogo', price:800},
  {id:'arcoiris', slot:'effect', name:'Rastro arco-íris', price:1000},
  {id:'flores', slot:'effect', name:'Rastro de flores', price:380},
  {id:'neve', slot:'effect', name:'Flocos de neve', price:450},
  // terceira leva
  {id:'boina', slot:'head', name:'Boina de artista', price:140},
  {id:'palha', slot:'head', name:'Chapéu de palha', price:180},
  {id:'sapinho', slot:'head', name:'Chapéu de sapinho', price:320},
  {id:'bombeiro', slot:'head', name:'Capacete de bombeiro', price:460},
  {id:'cartola', slot:'head', name:'Cartola de mágico', price:640},
  {id:'aviador', slot:'eyes', name:'Óculos de aviador', price:300},
  {id:'oculosArco', slot:'eyes', name:'Óculos arco-íris', price:560},
  {id:'balaoBack', slot:'back', name:'Balão vermelho', price:260},
  {id:'guardachuva', slot:'back', name:'Guarda-chuva', price:380},
  {id:'confete', slot:'effect', name:'Confetes', price:330},
  {id:'raios', slot:'effect', name:'Raios', price:700},
  {id:'corLaranja', slot:'color', name:'Laranja', price:320},
  {id:'corMenta', slot:'color', name:'Verde-menta', price:380},
];
// agora as moedas vêm de todos os jogos: tudo ficou 50% mais caro
SHOP_ITEMS.forEach(it => it.price = Math.round(it.price * 1.5 / 10) * 10);
// raridade: 0 comum, 1 rara, 2 lendária. Os mais caros de antes viram raros.
SHOP_ITEMS.forEach(it => { it.rar = it.price >= 750 ? 1 : 0; });
SHOP_ITEMS.push(
  // chegaram com as figuras novas
  {id:'asasFada', slot:'back', name:'Asas de fada', price:700, rar:0},
  {id:'mochilaUrso', slot:'back', name:'Mochila de ursinho', price:420, rar:0},
  {id:'folhasVerdes', slot:'head', name:'Coroa de folhas', price:220, rar:0},
  {id:'gatinho', slot:'eyes', name:'Óculos gatinho', price:450, rar:0},
  // cores raras (especiais)
  {id:'corPintado', slot:'color', name:'Pintadinho', price:1000, rar:1},
  {id:'corBronze', slot:'color', name:'Bronze metálico', price:1100, rar:1},
  {id:'corPrata', slot:'color', name:'Prata metálico', price:1200, rar:1},
  {id:'corDegrade', slot:'color', name:'Degradê azul e roxo', price:1400, rar:1},
  // lendários: brilham e se mexem
  {id:'cometa', slot:'effect', name:'Rastro de cometa', price:2500, rar:2},
  {id:'aureolaArco', slot:'head', name:'Auréola arco-íris', price:2800, rar:2},
  {id:'coroaFogo', slot:'head', name:'Coroa de fogo', price:3200, rar:2},
  {id:'asasFenix', slot:'back', name:'Asas de fênix', price:4000, rar:2},
  {id:'corGalaxia', slot:'color', name:'Galáxia', price:4000, rar:2},
  {id:'corArcoiris', slot:'color', name:'Arco-íris', price:4500, rar:2},
  {id:'corOuroBrilho', slot:'color', name:'Ouro brilhante', price:5000, rar:2},
);
// kit de MESTRE: não se compra; só ganha quem completa todas as fases do mapa
const MASTER_ITEMS = [
  {id:'coroaMestre', slot:'head', name:'Coroa de Mestre', price:0, rar:3},
  {id:'asasMestre', slot:'back', name:'Asas de Mestre', price:0, rar:3},
  {id:'estrelaMestre', slot:'effect', name:'Rastro de Mestre', price:0, rar:3},
];
SHOP_ITEMS.push(...MASTER_ITEMS);
const RAR_NAMES = ['Comum', 'Rara', 'Lendária', 'Mestre'];
// itens que saíram da loja (não encaixavam bem no corpo): quem já tinha recebe as moedas de volta
const RETIRED_ITEMS = ['mochila', 'mochilaUrso', 'cachecol'];
const RETIRED_PRICES = {};
for(let i = SHOP_ITEMS.length - 1; i >= 0; i--){
  if(RETIRED_ITEMS.includes(SHOP_ITEMS[i].id)){ RETIRED_PRICES[SHOP_ITEMS[i].id] = SHOP_ITEMS[i].price; SHOP_ITEMS.splice(i, 1); }
}
// itens que chegaram nesta versão (ganham a etiqueta "Novo!")
const SHOP_NEW = new Set(['corPintado', 'corBronze', 'corPrata', 'corDegrade', 'cometa', 'aureolaArco', 'coroaFogo', 'asasFenix',
  'corGalaxia', 'corArcoiris', 'corOuroBrilho']);

const readJSON = (k, d) => { try{ return JSON.parse(localStorage.getItem(k)) || d; }catch(e){ return d; } };
const saveJSON = (k, v) => { try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} };

let wallet = +(localStorage.getItem(WALLET_KEY) || 0);
let owned = new Set(readJSON(OWNED_KEY, []));
let equipped = readJSON(EQUIP_KEY, {});      // {capivara:{head:'bone', ...}, ...}
(function refundRetired(){
  let back = 0;
  RETIRED_ITEMS.forEach(id => { if(owned.has(id)){ owned.delete(id); back += RETIRED_PRICES[id] || 0; } });
  Object.values(equipped).forEach(eq => { if(eq && RETIRED_ITEMS.includes(eq.back)) delete eq.back; });
  if(back){
    wallet += back;
    try{ localStorage.setItem(WALLET_KEY, wallet); }catch(e){}
    saveJSON(OWNED_KEY, [...owned]);
  }
  saveJSON(EQUIP_KEY, equipped);
})();

function walletAdd(n){
  if(typeof isProf === 'function' && isProf()) return; // Modo Professor não mexe nas moedas
  wallet = Math.max(0, wallet + n);
  try{ localStorage.setItem(WALLET_KEY, wallet); }catch(e){}
  renderWallet();
}
function renderWallet(){
  document.querySelectorAll('[data-wallet]').forEach(el => el.textContent = wallet.toLocaleString('pt-BR'));
}
function shopEquipOf(id){ return equipped[id] || {}; }

// ---------- tela da loja ----------
let shopChar = null, shopSlot = 'head', shopAnim = 0;
let trying = null; // item que a criança está só provando (ainda não comprou)
// o que aparece no personagem da loja: o que ele usa + o que está provando
const previewEquip = () => trying ? {...shopEquipOf(shopChar), [trying.slot]:trying.id} : shopEquipOf(shopChar);

function showShop(){
  if(!taRun.hidden) return; // não abre no meio da corrida
  stopRun();
  clearTimeout(nextTimer);
  cancelAnimationFrame(shopAnim);
  shopChar = charId || 'capivara';
  trying = null; // sempre entra sem nada sendo provado
  taQuiz.hidden = true; taPick.hidden = true; taRun.hidden = true; $('taMap').hidden = true; $('taShop').hidden = false;
  renderShop();
  say(wallet ? `Você tem ${wallet} moedas. Escolha um presente!` : 'Jogue os jogos do site para ganhar moedas!', 0.95);
  const t0 = performance.now();
  const anim = now=>{
    if($('taShop').hidden) return;
    drawShopPreview((now - t0) / 1000);
    shopAnim = requestAnimationFrame(anim);
  };
  shopAnim = requestAnimationFrame(anim);
}

function closeShop(){
  trying = null;
  cancelAnimationFrame(shopAnim);
  $('taShop').hidden = true;
  portrait($('taCharIcon'), charId || 'capivara', 0);
  portrait(taTrackChar, charId || 'capivara', 0);
  if(charId) showQuiz(); else showPicker();
}

function renderShop(){
  renderWallet();
  // quem vai vestir
  const chars = $('taShopChars');
  chars.innerHTML = '';
  CHARS.forEach(ch=>{
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'ta-shop-char' + (ch.id === shopChar ? ' active' : '');
    b.setAttribute('aria-pressed', ch.id === shopChar);
    b.innerHTML = `<canvas width="46" height="42" aria-hidden="true"></canvas><span>${ch.name}</span>`;
    b.addEventListener('click', ()=>{
      shopChar = ch.id;
      charId = ch.id; // quem se veste é quem corre
      try{ localStorage.setItem(CHAR_KEY, ch.id); }catch(e){}
      renderShop();
    });
    chars.appendChild(b);
    portrait(b.querySelector('canvas'), ch.id, 0);
  });
  // abas
  const tabs = $('taShopTabs');
  tabs.innerHTML = '';
  SHOP_SLOTS.forEach(sl=>{
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'ta-shop-tab' + (sl.id === shopSlot ? ' active' : '');
    b.innerHTML = `<span aria-hidden="true">${sl.icon}</span>${sl.name}`;
    b.addEventListener('click', ()=>{ shopSlot = sl.id; renderShop(); });
    tabs.appendChild(b);
  });
  // itens
  const grid = $('taShopGrid');
  grid.innerHTML = '';
  const eq = shopEquipOf(shopChar);
  renderBuyBar();
  // o de Mestre vem primeiro, para a criança ver o prêmio
  SHOP_ITEMS.filter(it => it.slot === shopSlot).sort((a, b) => (b.rar === 3) - (a.rar === 3) || a.price - b.price).forEach(it=>{
    const has = owned.has(it.id), using = eq[it.slot] === it.id;
    const isTrying = trying && trying.id === it.id;
    const b = document.createElement('button');
    b.type = 'button';
    const locked = it.rar === 3 && !has;
    b.className = 'ta-item rar-' + it.rar + (has ? ' owned' : '') + (using ? ' using' : '') + (isTrying ? ' trying' : '') + (locked ? ' locked' : !has && wallet < it.price ? ' poor' : '');
    b.innerHTML = (SHOP_NEW.has(it.id) && !has ? '<span class="ta-item-new">Novo!</span>' : '') + `<span class="ta-item-rar">${it.rar === 3 ? '👑 ' : it.rar === 2 ? '🌟 ' : it.rar ? '✨ ' : ''}${RAR_NAMES[it.rar]}</span><canvas width="72" height="62" aria-hidden="true"></canvas>
      <span class="ta-item-name">${it.name}</span>
      <span class="ta-item-act">${using ? '✓ Usando' : has ? 'Usar' : isTrying ? '👀 Provando' : locked ? '🔒 Zere o mapa' : `<i class="coin"></i>${it.price}`}</span>`;
    b.addEventListener('click', ()=> clickItem(it, b));
    grid.appendChild(b);
    drawItemIcon(b.querySelector('canvas'), it);
  });
}

function clickItem(it, btn){
  const eq = equipped[shopChar] = equipped[shopChar] || {};
  if(owned.has(it.id)){
    // já tem: veste ou tira
    trying = null;
    if(eq[it.slot] === it.id){ delete eq[it.slot]; say('Tirou!', 1); }
    else { eq[it.slot] = it.id; say(`${it.name}!`, 1); ping(true); }
    saveJSON(EQUIP_KEY, equipped);
    renderShop();
    return;
  }
  // ainda não tem: só prova. Nada é guardado; ao sair da loja a peça sai.
  if(trying && trying.id === it.id) return;
  trying = it;
  say(it.rar === 3 ? 'Esse é só para quem completar todas as fases!' : `${it.name}! Ficou bom?`, 1);
  renderShop();
}

// barra embaixo do personagem: "Provando: Boné — Comprar por 120"
function renderBuyBar(){
  const bar = $('taShopBuy');
  if(!trying){ bar.hidden = true; bar.innerHTML = ''; return; }
  const it = trying, falta = it.price - wallet;
  bar.hidden = false;
  if(it.rar === 3){
    bar.innerHTML = `<span class="ta-buy-name">👀 Provando: <b>${it.name}</b></span>
      <span class="ta-buy-lock">👑 Não se compra! Complete todas as fases do mapa da Tabuada Aventura para ganhar.</span>`;
    return;
  }
  bar.innerHTML = `<span class="ta-buy-name">👀 Provando: <b>${it.name}</b></span>
    <div class="ta-buy-btns">
      <button type="button" class="ta-buy-ok${falta > 0 ? ' poor' : ''}" id="taBuyOk"><span>Comprar</span><span class="ta-buy-price"><i class="coin"></i>${it.price}</span></button>
    </div>
    ${falta > 0 ? `<small class="ta-buy-falta">Faltam ${falta} moedas — cada acerto nos jogos dá moedas! 🎮</small>` : ''}`;
  $('taBuyOk').addEventListener('click', ()=> buyItem(it, $('taBuyOk')));
}

async function buyItem(it, btn){
  if(typeof isProf === 'function' && isProf()){ showShopTip('No Modo Professor não dá para comprar. Saia do modo para usar a loja.'); return; }
  if(wallet < it.price){
    btn.classList.remove('shake'); void btn.offsetWidth; btn.classList.add('shake');
    ping(false);
    const falta = it.price - wallet;
    say(`Faltam ${falta} moedas. Jogue mais um pouquinho!`, 0.95);
    showShopTip(`Faltam ${falta} moedas para ${it.name}. Jogue mais um pouquinho! 🎮`);
    return;
  }
  const yes = await askBox({icon:'🛒', title:`Comprar ${it.name}?`,
    text:`Custa <b>${it.price} moedas</b>. Você tem ${wallet} e vai ficar com ${wallet - it.price}.`,
    ok:'Comprar', cancel:'Agora não'});
  if(!yes) return;
  const eq = equipped[shopChar] = equipped[shopChar] || {};
  walletAdd(-it.price);
  owned.add(it.id);
  saveJSON(OWNED_KEY, [...owned]);
  eq[it.slot] = it.id;
  saveJSON(EQUIP_KEY, equipped);
  trying = null;
  renderShop();
  confetti($('taShopPreview'));
  tone([523, 659, 784, 1047], .5, 'triangle', .06);
  say(`Comprou ${it.name}! Ficou lindo!`, 0.95);
  showShopTip(`🎉 Você comprou ${it.name}!`);
}

let tipTimer = 0;
function showShopTip(text){
  const tip = $('taShopTip');
  tip.textContent = text;
  tip.classList.add('show');
  clearTimeout(tipTimer);
  tipTimer = setTimeout(()=> tip.classList.remove('show'), 2600);
}

// ícone de cada item (desenhado sozinho, grandinho)
function drawItemIcon(canvas, it){
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = 72, h = 62;
  canvas.width = w * dpr; canvas.height = h * dpr;
  const c = canvas.getContext('2d');
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.lineJoin = 'round'; c.lineCap = 'round';
  const P = {t:0, state:'idle'};
  c.save();
  const hasArt = it.slot !== 'color' && typeof itemImg === 'function' && !!ITEM_ART[it.id];
  const art = hasArt ? itemImg(it.id) : null;
  if(hasArt && !art){
    // a figura ainda está carregando: desenha quando chegar
    const again = e => { if(e.detail === it.id){ window.removeEventListener('itemart', again); if(canvas.isConnected) drawItemIcon(canvas, it); } };
    window.addEventListener('itemart', again);
  }
  if(art){
    const ar = art.naturalHeight / art.naturalWidth, mw = w - 8, mh = h - 6;
    const dw = Math.min(mw, mh / ar), dh = dw * ar;
    c.drawImage(art, (w - dw) / 2, (h - dh) / 2, dw, dh);
  }
  else if(it.slot === 'color'){ // o próprio personagem da loja, já pintado
    const id = shopChar || 'capivara';
    drawChar(c, id, w / 2 - ({capivara:10, tatu:1, robo:0}[id] || 0) * .78, h - 4, {t:0, state:'idle', eq:{color:it.id}}, .78);
  }
  else if(it.id === 'astronauta'){ c.translate(33, 18); c.scale(1.05, 1.05); ACC_HEAD[it.id](c, P); }
  else if(it.slot === 'head'){ c.translate(36, 52); c.scale(it.id === 'orelhas' || it.id === 'unicornio' ? 1.3 : 1.6, it.id === 'orelhas' || it.id === 'unicornio' ? 1.3 : 1.6); if(ACC_HEAD[it.id]) ACC_HEAD[it.id](c, P); }
  else if(it.slot === 'eyes'){ c.translate(36, 32); c.scale(2.4, 2.4); if(ACC_EYES[it.id]) ACC_EYES[it.id](c, true); }
  else if(it.slot === 'back'){
    if(it.id === 'capa'){ c.translate(56, 18); c.scale(1.25, 1.25); }
    else if(it.id === 'asasAnjo' || it.id === 'asasBorboleta' || it.id === 'asasDragao' || it.id === 'asasFenix'){ c.translate(36, 46); c.scale(1.3, 1.3); P.cid = 'robo'; }
    else if(it.id === 'violao'){ c.translate(30, 34); c.scale(1.5, 1.5); P.cid = 'robo'; c.rotate(1.1); }
    else if(it.id === 'jetpack'){ c.translate(36, 28); c.scale(1.9, 1.9); P.state = 'jump'; }
    else if(it.id === 'mochila'){ c.translate(38, 42); c.scale(1.9, 1.9); P.cid = 'capivara'; }
    else { c.translate(40, 26); c.scale(2.2, 2.2); }
    if(ACC_BACK[it.id]) ACC_BACK[it.id].draw(c, P, P.cid === 'robo' ? 'behind' : 'front');
  } else { c.translate(36, 30); c.scale(1.5, 1.5); ACC_EFFECT[it.id](c); }
  c.restore();
}

// palco com o personagem vestido (e o rastro, se tiver)
const shopTrail = [];
function drawShopPreview(t){
  const canvas = $('taShopPreview');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = 260, h = 200;
  if(canvas.width !== w * dpr){ canvas.width = w * dpr; canvas.height = h * dpr; }
  const c = canvas.getContext('2d');
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.clearRect(0, 0, w, h);
  // chão do palco
  c.fillStyle = 'rgba(255,255,255,.55)';
  c.beginPath(); c.ellipse(w / 2, h - 26, 80, 14, 0, 0, Math.PI * 2); c.fill();
  const eq = previewEquip();
  const hop = Math.abs(Math.sin(t * 2.2)) * 10;
  const P = {t, state: hop > 2 ? 'run' : 'idle', eq, happy: (t % 4) > 3.2};
  // rastro de exemplo
  if(eq.effect){
    if(Math.random() < .35) shopTrail.push({x:w / 2 - 30 + (Math.random() - .5) * 16, y:h - 60 - hop + (Math.random() - .5) * 20, life:1, kind:eq.effect, hue:(t * 200) % 360});
  }
  for(let i = shopTrail.length - 1; i >= 0; i--){
    const p = shopTrail[i];
    p.life -= .016; p.x -= 1.1; p.y -= .3;
    if(p.life <= 0 || eq.effect !== p.kind){ shopTrail.splice(i, 1); continue; }
    drawTrailBit(c, p.x, p.y, p.kind, p.life, p.hue);
  }
  const cx = {capivara:w / 2 - 12, tatu:w / 2 - 2, robo:w / 2}[shopChar] || w / 2;
  drawChar(c, shopChar, cx, h - 26 - hop, P, 2.1);
}

// um pedacinho do rastro (usado na loja e na corrida)
function drawTrailBit(c, x, y, kind, life, hue){
  c.save();
  c.globalAlpha = Math.max(0, Math.min(1, life * 1.4));
  c.translate(x, y);
  const s = .5 + life * .6;
  c.scale(s, s);
  const art = typeof itemImg === 'function' && ITEM_ART[kind] ? itemImg(kind) : null;
  if(art){ // figurinha gerada, girando de leve
    const sz = kind === 'arcoiris' ? 20 : kind === 'cometa' ? 18 : 14, ar = art.naturalHeight / art.naturalWidth;
    c.rotate(Math.sin((hue || 0) / 40) * .4);
    c.drawImage(art, -sz / 2, -sz * ar / 2, sz, sz * ar);
  } else if(kind === 'coracoes'){
    c.beginPath(); c.moveTo(0, 5); c.bezierCurveTo(-9, -1, -5, -8, 0, -3); c.bezierCurveTo(5, -8, 9, -1, 0, 5); c.closePath();
    c.fillStyle = '#F43F5E'; c.fill();
  } else if(kind === 'estrelas'){
    starPathP(c, 0, 0, 7, 3); c.fillStyle = '#FACC15'; c.fill();
    c.strokeStyle = '#F59E0B'; c.lineWidth = 1; c.stroke();
  } else if(kind === 'bolhas'){
    c.strokeStyle = 'rgba(14,165,233,.8)'; c.lineWidth = 1.4; c.fillStyle = 'rgba(186,230,253,.35)';
    c.beginPath(); c.arc(0, 0, 6, 0, Math.PI * 2); c.fill(); c.stroke();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(-2, -2, 1.5, 0, Math.PI * 2); c.fill();
  } else if(kind === 'notas'){
    c.font = '700 15px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = `hsl(${(hue || 0) % 360}, 75%, 55%)`; c.fillText((hue || 0) % 2 < 1 ? '♪' : '♫', 0, 0);
  } else if(kind === 'brilho'){
    c.fillStyle = `hsl(${hue || 0}, 90%, 65%)`;
    c.beginPath(); c.moveTo(0, -6); c.quadraticCurveTo(0, 0, 6, 0); c.quadraticCurveTo(0, 0, 0, 6); c.quadraticCurveTo(0, 0, -6, 0); c.quadraticCurveTo(0, 0, 0, -6); c.fill();
  } else if(kind === 'fogo'){
    const r = 4 + (1 - life) * 6;
    c.fillStyle = life > .6 ? '#FDE047' : life > .35 ? '#FB923C' : '#EF4444';
    c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.fill();
  } else if(kind === 'flores'){
    const col = ['#F472B6', '#FDE047', '#60A5FA', '#C084FC'][Math.floor((hue || 0) / 90) % 4];
    for(let k = 0; k < 5; k++){ const a = k / 5 * Math.PI * 2; c.fillStyle = col; c.beginPath(); c.arc(Math.cos(a) * 3.4, Math.sin(a) * 3.4, 2.8, 0, Math.PI * 2); c.fill(); }
    c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, 2, 0, Math.PI * 2); c.fill();
  } else if(kind === 'neve'){
    c.rotate((hue || 0) / 50);
    c.strokeStyle = '#7DD3FC'; c.lineWidth = 1.6; c.lineCap = 'round';
    for(let k = 0; k < 3; k++){ const a = k / 3 * Math.PI; c.beginPath(); c.moveTo(-Math.cos(a) * 6, -Math.sin(a) * 6); c.lineTo(Math.cos(a) * 6, Math.sin(a) * 6); c.stroke(); }
  } else if(kind === 'cometa'){
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 10);
    g.addColorStop(0, '#fff'); g.addColorStop(.35, '#A5F3FC'); g.addColorStop(1, 'rgba(56,189,248,0)');
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, 10, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, 2.6, 0, Math.PI * 2); c.fill();
  } else if(kind === 'confete'){
    c.rotate((hue || 0) / 30); c.fillStyle = `hsl(${hue || 0}, 85%, 58%)`; c.fillRect(-4, -2, 8, 4);
  } else if(kind === 'raios'){
    c.fillStyle = '#FACC15'; c.strokeStyle = '#B45309'; c.lineWidth = 1;
    c.beginPath(); c.moveTo(2, -8); c.lineTo(-3, 1); c.lineTo(0, 1); c.lineTo(-2, 8); c.lineTo(4, -2); c.lineTo(1, -2); c.lineTo(4, -8); c.closePath(); c.fill(); c.stroke();
  } else {
    c.fillStyle = `hsl(${hue || 0}, 90%, 62%)`;
    c.beginPath(); c.arc(0, 0, 6, 0, Math.PI * 2); c.fill();
  }
  c.restore();
}

function setupShop(){
  $('taShopBtn').addEventListener('click', ()=>{ if(taRun.hidden) showShop(); });
  $('taShopClose').addEventListener('click', closeShop);
  renderWallet();
}
