// ============================================================
// Mercadinho do Macaco — dados do jogo (produtos, mapa, melhorias, equipe, missões)
// Tudo o que é "número de balanceamento" mora aqui, para ajustar sem mexer no motor.
// Mapa em quadradinhos (x para a direita, y para baixo); o jogo desenha em isométrico.
// ============================================================
const MM = {};
MM.GW = 31; MM.GH = 40;   // depois da rua (y 23-24): pracinha e lojas (y 26-30) e o Bairro das Fábricas (y 32-38)

// ---------- produtos ----------
// p: preço de venda · from: produto que a máquina transforma · raw: só ingrediente (não vai para a prateleira)
MM.PRODUCTS = {
  banana:   {n:'Banana',   p:4},
  milho:    {n:'Milho',    p:6},
  maca:     {n:'Maçã',     p:8},
  ovo:      {n:'Ovos',     p:10},
  morango:  {n:'Morango',  p:12},
  leite:    {n:'Leite',    p:14},
  pipoca:   {n:'Pipoca',   p:20, from:'milho'},
  suco:     {n:'Suco',     p:24, from:'maca'},
  iogurte:  {n:'Iogurte',  p:28, from:'leite'},
  trigo:    {n:'Trigo',    raw:true},
  farinha:  {n:'Farinha',  p:32, from:'trigo'},
  cafegrao: {n:'Grão de café', raw:true},
  cafe:     {n:'Café',     p:38, from:'cafegrao'},
  chocolate:{n:'Chocolate', p:42},
  uva:      {n:'Uva',      p:18},
  geleia:   {n:'Geleia',   p:48, from:'uva'},
  // produtos novos (2026-12-08): no mercado novo, depois da parreira
  queijo:   {n:'Queijo',   p:44, from:'leite'},
  mel:      {n:'Mel',      p:34},
  bombom:   {n:'Bombom',   p:60, from:'chocolate'},
  peixe:    {n:'Peixe',    p:30},
  pao:      {n:'Pão',      p:46, from:'farinha'},
};

// ---------- lugares do mapa ----------
// start: já vem pronto · cost/gems: preço da placa de compra · req: o que precisa existir antes
// field: plantação (max = quantos produtos cabem nela, grow = segundos para nascer um)
// shelf: prateleira (2 quadradinhos) · register: caixa (cashier = onde fica quem cobra, pay = onde o cliente para)
// machine: máquina (2x2) · zone: pedaço do chão da loja · pad: onde fica a placa quando não é no próprio lugar
MM.PLACES = [
  {id:'zoneA', kind:'zone', name:'Loja', x:10, y:11, w:8, h:8, start:true},
  {id:'reg1', kind:'register', name:'Caixa', x:16, y:17, w:1, h:1, cashier:[17, 17], pay:[15, 17], q:[-1, 0], start:true},
  {id:'banana1', kind:'field', item:'banana', look:'tree', name:'Bananeira', x:6, y:13, w:1, h:1, max:4, grow:2.6, start:true},
  {id:'sh_banana', kind:'shelf', item:'banana', name:'Prateleira de banana', x:11, y:12, w:2, h:1, start:true},
  {id:'booth', kind:'booth', name:'Desafio das Palavras', x:17, y:11, w:1, h:1, start:true},
  {id:'trash', kind:'trash', name:'Lixeira', x:10, y:18, w:1, h:1, start:true},

  {id:'banana2', kind:'field', item:'banana', look:'tree', name:'Bananeira', x:6, y:16, w:1, h:1, max:4, grow:2.6, cost:25, req:['banana1']},
  {id:'sh_milho', kind:'shelf', item:'milho', name:'Prateleira de milho', x:14, y:12, w:2, h:1, start:true},
  {id:'milho1', kind:'field', item:'milho', look:'corn', name:'Milharal', x:2, y:13, w:2, h:2, max:6, grow:3, start:true},
  {id:'sh_maca', kind:'shelf', item:'maca', name:'Prateleira de maçã', x:11, y:15, w:2, h:1, cost:120, req:['milho1']},
  {id:'maca1', kind:'field', item:'maca', look:'appletree', name:'Macieira', x:6, y:9, w:1, h:1, max:5, grow:3, cost:150, req:['sh_maca']},
  {id:'depot', kind:'depot', name:'Depósito', x:8, y:18, w:1, h:1, cost:220, req:['maca1']},
  {id:'zoneB', kind:'zone', name:'Novo corredor', x:18, y:11, w:6, h:8, pad:[17, 14], cost:300, gems:2, req:['sh_maca']},
  {id:'milho2', kind:'field', item:'milho', look:'corn', name:'Milharal', x:2, y:16, w:2, h:2, max:6, grow:3, cost:260, req:['milho1', 'zoneB']},
  {id:'sh_ovo', kind:'shelf', item:'ovo', name:'Prateleira de ovos', x:14, y:15, w:2, h:1, cost:300, req:['zoneB']},
  {id:'ovo1', kind:'field', item:'ovo', look:'coop', name:'Galinheiro', x:2, y:19, w:2, h:2, max:6, grow:3.4, cost:360, req:['sh_ovo']},
  {id:'reg2', kind:'register', name:'Caixa 2', x:21, y:17, w:1, h:1, cashier:[22, 17], pay:[20, 17], q:[-1, 0], cost:420, req:['zoneB', 'sh_ovo']},
  {id:'sh_pipoca', kind:'shelf', item:'pipoca', name:'Prateleira de pipoca', x:22, y:12, w:2, h:1, cost:380, req:['zoneB']},
  {id:'m_pipoca', kind:'machine', item:'pipoca', name:'Máquina de pipoca', x:4, y:33, w:2, h:2, cost:500, gems:3, req:['sh_pipoca']},
  {id:'sh_morango', kind:'shelf', item:'morango', name:'Prateleira de morango', x:19, y:12, w:2, h:1, cost:550, req:['ovo1']},
  {id:'morango1', kind:'field', item:'morango', look:'bush', name:'Morangal', x:2, y:9, w:2, h:2, max:6, grow:3.2, cost:650, req:['sh_morango']},
  {id:'sh_suco', kind:'shelf', item:'suco', name:'Prateleira de suco', x:19, y:15, w:2, h:1, cost:700, req:['m_pipoca']},
  {id:'m_suco', kind:'machine', item:'suco', name:'Máquina de suco', x:7, y:33, w:2, h:2, cost:900, gems:4, req:['sh_suco']},
  {id:'sh_leite', kind:'shelf', item:'leite', name:'Prateleira de leite', x:22, y:15, w:2, h:1, cost:950, req:['m_suco']},
  {id:'vaca1', kind:'field', item:'leite', look:'cow', name:'Vaquinha', x:5, y:20, w:2, h:1, max:5, grow:3.6, cost:1100, req:['sh_leite']},
  {id:'zoneC', kind:'zone', name:'Mercado grande', x:10, y:5, w:14, h:6, pad:[13, 11], cost:1500, gems:5, req:['vaca1']},
  {id:'sh_iogurte', kind:'shelf', item:'iogurte', name:'Prateleira de iogurte', x:11, y:7, w:2, h:1, cost:1300, req:['zoneC']},
  {id:'m_iogurte', kind:'machine', item:'iogurte', name:'Máquina de iogurte', x:10, y:33, w:2, h:2, cost:1700, gems:5, req:['sh_iogurte']},
  {id:'trigo1', kind:'field', item:'trigo', look:'wheat', name:'Trigal', x:2, y:5, w:2, h:2, max:8, grow:2.6, cost:1600, req:['zoneC']},
  {id:'sh_farinha', kind:'shelf', item:'farinha', name:'Prateleira de farinha', x:14, y:7, w:2, h:1, cost:1900, req:['trigo1']},
  {id:'m_farinha', kind:'machine', item:'farinha', name:'Máquina de farinha', x:13, y:33, w:2, h:2, cost:2300, gems:6, req:['sh_farinha']},
  {id:'cafe1', kind:'field', item:'cafegrao', look:'coffee', name:'Cafezal', x:6, y:5, w:1, h:1, max:6, grow:2.6, cost:2600, req:['m_farinha']},
  {id:'sh_cafe', kind:'shelf', item:'cafe', name:'Prateleira de café', x:17, y:7, w:2, h:1, cost:2900, req:['cafe1']},
  {id:'m_cafe', kind:'machine', item:'cafe', name:'Máquina de café', x:4, y:36, w:2, h:2, cost:3600, gems:8, req:['sh_cafe']},
  {id:'cacau1', kind:'field', item:'chocolate', look:'cacao', name:'Cacaueiro', x:6, y:2, w:1, h:1, max:5, grow:3.4, cost:4200, req:['m_cafe']},
  {id:'sh_chocolate', kind:'shelf', item:'chocolate', name:'Prateleira de chocolate', x:20, y:7, w:2, h:1, cost:4800, req:['cacau1']},
  // zona D (o mercado novo, em cima do mercado grande) e a linha nova uva → geleia
  {id:'zoneD', kind:'zone', name:'Mercado novo', x:10, y:1, w:14, h:4, pad:[12, 5], cost:6000, gems:12, req:['sh_chocolate']},
  {id:'sh_uva', kind:'shelf', item:'uva', name:'Prateleira de uva', x:11, y:2, w:2, h:1, cost:5200, req:['zoneD']},
  {id:'uva1', kind:'field', item:'uva', look:'vine', name:'Parreira', x:2, y:2, w:2, h:1, max:6, grow:3, cost:5800, req:['sh_uva']},
  {id:'sh_geleia', kind:'shelf', item:'geleia', name:'Prateleira de geleia', x:14, y:2, w:2, h:1, cost:6500, req:['uva1']},
  {id:'m_geleia', kind:'machine', item:'geleia', name:'Máquina de geleia', x:7, y:36, w:2, h:2, cost:7500, gems:10, req:['sh_geleia']},
  // mel (colmeia) e peixe (laguinho), no mercado grande
  {id:'sh_mel', kind:'shelf', item:'mel', name:'Prateleira de mel', x:11, y:9, w:2, h:1, cost:2200, req:['zoneC']},
  {id:'mel1', kind:'field', item:'mel', look:'hive', name:'Colmeia', x:6, y:7, w:1, h:1, max:4, grow:4, cost:2600, req:['sh_mel']},
  {id:'sh_peixe', kind:'shelf', item:'peixe', name:'Prateleira de peixe', x:14, y:9, w:2, h:1, cost:2800, req:['zoneC', 'sh_mel']},
  {id:'peixe1', kind:'field', item:'peixe', look:'pond', name:'Laguinho', x:2, y:7, w:2, h:2, max:5, grow:3.8, cost:3300, req:['sh_peixe']},
  // Bairro das Fábricas: coisas caras (lado direito do bairro)
  {id:'sh_bombom', kind:'shelf', item:'bombom', name:'Prateleira de bombom', x:17, y:9, w:2, h:1, cost:9000, req:['sh_chocolate']},
  {id:'m_bombom', kind:'machine', item:'bombom', name:'Fábrica de Doces', x:17, y:33, w:2, h:2, cost:12000, req:['sh_bombom']},
  {id:'turbo', kind:'turbo', name:'Usina Turbo', sign:'TURBO', x:20, y:33, w:2, h:2, cost:10000, req:['m_suco'], yard:true},
  {id:'galpao', kind:'galpao', name:'Galpão', sign:'GALPÃO', x:23, y:33, w:2, h:2, cost:6000, req:['depot', 'm_pipoca'], yard:true},
  {id:'estatua', kind:'landmark', look:'estatua', name:'Estátua do Tio Tatá', x:18, y:36, w:1, h:1, cost:5000, req:['praca']},
  {id:'coreto', kind:'landmark', look:'coreto', name:'Coreto', x:20, y:36, w:2, h:2, cost:8000, req:['praca']},
  {id:'roda', kind:'landmark', look:'roda', name:'Roda-gigante', x:24, y:36, w:3, h:3, cost:15000, req:['praca', 'coreto']},
  // lojas do outro lado da rua: a criança entra andando (enfeites com 💎 e acessórios do Tio Tatá)
  {id:'loja_enfeites', kind:'shop', shop:'deco', name:'Loja de Enfeites', sign:'ENFEITES', x:3, y:27, w:2, h:2, start:true},
  {id:'loja_acess', kind:'shop', shop:'acc', name:'Loja do Tio Tatá', sign:'ACESSÓRIOS', x:23, y:27, w:2, h:2, start:true},
  {id:'loja_casas', kind:'shop', shop:'house', name:'Loja de Casas', sign:'CASAS', x:26, y:27, w:2, h:2, start:true},
  {id:'loja_carros', kind:'shop', shop:'car', name:'Loja de Carros', sign:'CARROS', x:0, y:27, w:2, h:2, start:true},
  // terreno do Tio Tatá (onde ficavam as máquinas): a casa e o carro comprados nas lojas aparecem aqui
  {id:'terreno', kind:'home', name:'Terreno do Tio Tatá', x:25, y:3, w:5, h:5, start:true},
  // pracinha do outro lado da rua (atravessa pela faixa de pedestre)
  {id:'praca', kind:'park', name:'Pracinha', x:11, y:27, w:9, h:4, cost:1200, req:['zoneB']},
  // feira do lado de fora: barraquinhas entre a cerca e a calçada (funcionam como prateleiras de 1 quadradinho)
  {id:'feira_banana', kind:'shelf', look:'stall', item:'banana', name:'Barraca de banana', x:16, y:20, w:1, h:1, cost:350, req:['zoneB']},
  {id:'feira_maca', kind:'shelf', look:'stall', item:'maca', name:'Barraca de maçã', x:17, y:20, w:1, h:1, cost:500, req:['feira_banana', 'maca1']},
  {id:'feira_milho', kind:'shelf', look:'stall', item:'milho', name:'Barraca de milho', x:18, y:20, w:1, h:1, cost:650, req:['feira_maca']},
  {id:'feira_ovo', kind:'shelf', look:'stall', item:'ovo', name:'Barraca de ovos', x:23, y:20, w:1, h:1, cost:800, req:['feira_milho', 'ovo1']},
  // queijaria (leite → queijo) e padaria (farinha → pão)
  {id:'sh_queijo', kind:'shelf', item:'queijo', name:'Prateleira de queijo', x:17, y:2, w:2, h:1, cost:6000, req:['zoneD', 'vaca1']},
  {id:'m_queijo', kind:'machine', item:'queijo', name:'Queijaria', x:10, y:36, w:2, h:2, cost:7000, gems:9, req:['sh_queijo']},
  {id:'sh_pao', kind:'shelf', item:'pao', name:'Prateleira de pão', x:20, y:2, w:2, h:1, cost:6500, req:['zoneD', 'm_farinha']},
  {id:'m_pao', kind:'machine', item:'pao', name:'Padaria', x:13, y:36, w:2, h:2, cost:8000, gems:10, req:['sh_pao']},
];
// tudo o que se compra custa 💎 (para a criança ir ao Desafio das Palavras):
// o dobro do que era, e pelo menos √preço / 6 (25 → 1, 300 → 3, 1100 → 6, 4800 → 12)
MM.PLACES.forEach(p => { if(p.cost) p.gems = Math.max((p.gems || 0) * 2, Math.ceil(Math.sqrt(p.cost) / 6)); });
// buracos na cerca (portas): embaixo (clientes), à esquerda (plantações), à direita (máquinas)
MM.DOORS = [[13, 19], [14, 19], [20, 19], [21, 19], [9, 14], [9, 15], [24, 13], [24, 14], [9, 2], [9, 3], [24, 2], [24, 3]]; // as 4 últimas: mercado novo
MM.ROAD_Y = 23; // rua: y 23 e 24 (calçada em 22 e 25)
MM.SHELF_MAX = 8;
MM.DEPOT_MAX = 48;
MM.DEPOT_EACH = 12; // de cada produto

// ---------- melhorias ----------
MM.UPGRADES = [
  {id:'speed', icon:'👟', name:'Velocidade', desc:'O Tio Tatá anda mais rápido', cost:[40, 120, 300, 700, 1500], gems:[1, 2, 3, 4, 5]},
  {id:'cap', icon:'🧺', name:'Capacidade', desc:'Carrega mais produtos de uma vez', cost:[50, 150, 350, 800, 1600], gems:[1, 2, 3, 4, 5]},
  {id:'prod', icon:'🌱', name:'Produtividade', desc:'As plantações crescem mais rápido', cost:[100, 300, 700, 1500, 3000], gems:[1, 2, 3, 4, 5]},
  {id:'wspeed', icon:'⚡', name:'Velocidade da equipe', desc:'Os funcionários trabalham mais rápido', cost:[200, 500, 1000, 2000, 4000], gems:[2, 3, 4, 5, 6], need:'worker'},
  {id:'stamina', icon:'💪', name:'Resistência', desc:'A equipe descansa menos', cost:[150, 400, 900, 1800, 3500], gems:[2, 3, 4, 5, 6], need:'worker'},
  {id:'mcap', icon:'⚙️', name:'Capacidade das máquinas', desc:'Máquinas guardam e fazem mais', cost:[300, 800, 1600, 3000, 5000], gems:[2, 3, 4, 5, 6], need:'machine'},
];
MM.upg = {
  speed: l => 3.3 + .45 * l,           // quadradinhos por segundo
  cap: l => 4 + 2 * l,                 // produtos na mão
  prod: l => 1 + .22 * l,              // multiplica a velocidade das plantações
  wspeed: l => 1 + .15 * l,
  restEvery: l => 10 + 5 * l,          // viagens antes de cochilar
  restTime: l => Math.max(4, 16 - 2.5 * l),
  mcap: l => 8 + 4 * l,
  mtime: l => 2.4 / (1 + .25 * l),     // segundos por produto
};

// ---------- equipe ----------
// who: personagem de cada função (o 2º caixa em diante é a Coelha atendente)
MM.ROLES = {
  caixa:     {name:'Caixa', icon:'🧾', who:['cachorro', 'coelha'], whoName:['Cachorro', 'Coelha'], desc:'Fica no caixa e cobra os clientes', cost:[120, 450, 1200], gems:[2, 4, 6], color:'#2563EB'},
  agricultor:{name:'Agricultora', icon:'🌾', who:['macaca'], whoName:['Macaca'], desc:'Colhe nas plantações', cost:[150, 450, 1000, 2000], gems:[2, 4, 6, 8], color:'#16A34A', cap:3},
  repositor: {name:'Repositor', icon:'📦', who:['gato'], whoName:['Gato'], desc:'Leva do depósito para as prateleiras', cost:[300, 900, 2000], gems:[2, 4, 6], color:'#EA580C', cap:5, need:'depot'},
  entregador:{name:'Entregador', icon:'🚚', who:['robo'], whoName:['Robô'], desc:'Lê o bilhete do caminhão, busca os produtos e leva', cost:[500], gems:[4], color:'#0EA5E9', cap:6},
  auxiliar:  {name:'Auxiliar', icon:'🛒', who:['capivara'], whoName:['Capivara'], desc:'Abastece as máquinas e leva o que elas fazem', cost:[400, 1200, 2600], gems:[4, 6, 8], color:'#9333EA', cap:4, need:'machine'},
};
MM.WORKER_LEVELS = [0, 10, 25, 50, 90]; // viagens para subir de nível (nível 1..5)

// ---------- clientes ----------
MM.CUSTOMER_LOOKS = ['menino', 'menina', 'menino2', 'menina2', 'tartaruga', 'guaxinim', 'pinguim', 'papagaio'];

// ---------- personagens (atlas assets/images/mercadinho/elenco.webp; poses e âncoras em mm-elenco.js) ----------
// altura de cada um na tela (número x fator do jogo): o Tio Tatá ("macaco") é o mais alto
// nível do mercado (para o professor acompanhar): metade pelo dinheiro investido no mercado, metade pelo tamanho
MM.MARKET_LEVELS = ['Barraquinha', 'Quitanda', 'Mercadinho', 'Mercado do bairro', 'Mercado grande', 'Supermercado', 'Supermercado famoso', 'Hipermercado', 'Megamercado', 'Mercado lendário'];
// quem a criança pode controlar (escolha na Loja do Tio Tatá)
MM.HERO_NAMES = {macaco:'Tio Tatá', menino:'Menino de boné', menina:'Menina de laço', menino2:'Menino cacheado', menina2:'Menina de óculos', tartaruga:'Tartaruga', guaxinim:'Guaxinim', pinguim:'Pinguim', papagaio:'Papagaio'};
MM.CAST_H = {macaco:189, coelha:175, macaca:164, cachorro:159, gato:157, capivara:138, menino:120, robo:119, menino2:117, menina:116, menina2:112, tartaruga:101, papagaio:99, guaxinim:98, pinguim:94};
MM.SPRITE_SRC = 'assets/images/mercadinho/elenco.webp?v=202612082330';
MM.SCENERY_SRC = 'assets/images/mercadinho/cenario.webp?v=202612091000';

// ---------- missões ----------
// ev: o que conta · n: quanto precisa · go: para onde a seta aponta
MM.MISSIONS = [
  {t:'Colha 5 bananas', ev:'harvest:banana', n:5, r:{m:10}, go:'field:banana'},
  {t:'Coloque 5 bananas na prateleira', ev:'stock:banana', n:5, r:{m:10}, go:'shelf:banana'},
  {t:'Venda 5 bananas no caixa', ev:'sell:banana', n:5, r:{m:20}, go:'register'},
  {t:'Ganhe 💰 40', ev:'earn', n:40, r:{m:20}, go:'register'},
  {t:'Pegue 3 letras pelo caminho', ev:'letter', n:3, r:{m:15}, go:'letter'},
  {t:'Forme 1 palavra na barraca ABC', ev:'word', n:1, r:{m:30, g:1}, go:'booth'},
  {t:'Colha 6 espigas de milho', ev:'harvest:milho', n:6, r:{m:25}, go:'field:milho'},
  {t:'Venda 20 bananas', ev:'sell:banana', n:20, r:{m:40}, go:'register'},
  {t:'Contrate um funcionário', ev:'hire', n:1, r:{m:60, g:1}, go:'team'},
  {t:'Expanda o mercado', ev:'unlock:zoneB', n:1, r:{m:100, g:1}, go:'pad:zoneB'},
  {t:'Venda 50 produtos', ev:'sell', n:50, r:{m:120}, go:'register'},
  {t:'Forme 5 palavras', ev:'word', n:5, r:{m:100, g:2}, go:'booth'},
  {t:'Construa uma máquina', ev:'unlock:m_pipoca', n:1, r:{m:150, g:1}, go:'pad:m_pipoca'},
  {t:'Ganhe 💰 1000', ev:'earn', n:1000, r:{m:200, g:1}, go:'register'},
  {t:'Forme 8 palavras', ev:'word', n:8, r:{m:120, g:2}, go:'booth'},
  {t:'Venda 30 pipocas', ev:'sell:pipoca', n:30, r:{m:250}, go:'register'},
  {t:'Tenha 4 funcionários', ev:'staff', n:4, r:{m:300, g:2}, go:'team', abs:true},
  {t:'Forme 15 palavras', ev:'word', n:15, r:{m:300, g:3}, go:'booth'},
  {t:'Venda 300 produtos', ev:'sell', n:300, r:{m:500, g:2}, go:'register'},
  {t:'Pegue 60 letras', ev:'letter', n:60, r:{m:400, g:3}, go:'letter'},
  {t:'Abra o mercado grande', ev:'unlock:zoneC', n:1, r:{m:500, g:3}, go:'pad:zoneC'},
  {t:'Forme 30 palavras', ev:'word', n:30, r:{m:800, g:4}, go:'booth'},
  {t:'Venda 1000 produtos', ev:'sell', n:1000, r:{m:1500, g:5}, go:'register'},
  {t:'Desbloqueie o chocolate', ev:'unlock:sh_chocolate', n:1, r:{m:3000, g:10}, go:'pad:sh_chocolate'},
];

// ---------- missões diárias (um painel à parte; renovam todo dia) ----------
// ev: evento (o mesmo das missões) · any: aceita qualquer "ev:algo" · evs: aceita vários eventos
// n e r: um valor por nível (o nível sobe com as missões cumpridas) · {item}: um produto que o mercado já vende
MM.DAILY = [
  {t:'Venda {n} {item} hoje', ev:'sell:{item}', n:[10, 20, 40, 60], r:[{m:30}, {m:60}, {m:120}, {m:240}]},
  {t:'Colha {n} produtos', ev:'harvest', any:true, n:[8, 15, 25, 40], r:[{m:25}, {m:50}, {m:100}, {m:200}]},
  {t:'Forme {n} palavras', ev:'word', n:[2, 2, 3, 3], r:[{m:30, g:1}, {m:50, g:1}, {m:80, g:1}, {m:120, g:2}]},
  {t:'Ganhe 💰{n}', ev:'earn', n:[50, 200, 800, 2500], r:[{m:20}, {m:50}, {m:150}, {m:400}]},
  {t:'Contrate ou melhore 1 ajudante', evs:['hire', 'upgrade'], n:[1, 1, 1, 1], r:[{m:40}, {m:80}, {m:150}, {m:300}]},
];
MM.DAILY_ALL = {g:1};   // prêmio extra por cumprir as 5 do dia
MM.PLURAL = {banana:'bananas', milho:'espigas de milho', maca:'maçãs', ovo:'caixas de ovos', morango:'morangos', leite:'caixas de leite', pipoca:'pipocas', suco:'sucos', iogurte:'iogurtes', farinha:'pacotes de farinha', cafe:'cafés', chocolate:'chocolates', uva:'cachos de uva', geleia:'potes de geleia', queijo:'queijos', pao:'pães', mel:'potes de mel', peixe:'peixes', bombom:'bombons'};

// ---------- modo livre (depois da missão 24): objetivos que se repetem, cada vez um pouco maiores ----------
MM.FREE = [
  {t:'Venda {n} produtos', ev:'sell', n:60, r:{m:400}},
  {t:'Ganhe 💰{n}', ev:'earn', n:1500, r:{m:300}},
  {t:'Forme {n} palavras', ev:'word', n:3, r:{m:200, g:2}},
  {t:'Colha {n} produtos', ev:'harvest', any:true, n:40, r:{m:250}},
  {t:'Pegue {n} letras', ev:'letter', n:10, r:{m:150, g:1}},
];

// ---------- acessórios do Tio Tatá (recompensa das palavras difíceis) ----------
// (o campo continua se chamando "hat" no salvamento)
// preço em 💎 na Loja do Tio Tatá (também dá para ganhar formando palavras grandes)
MM.HAT_PRICE = {oculos:4, flor:3, capa:6, estrela:5, gravata:3, laco:3, mochila:5, coracao:4};
// casas e carros (só nas lojas do outro lado da rua; preço bem alto). Os carros são inspirados em modelos famosos, sem marca.
MM.HOUSES = [
  {id:'casa_media', name:'Casa média', icon:'🏠', m:20000, g:20},
  {id:'casa_fazenda', name:'Casa de fazenda', icon:'🏡', m:45000, g:30},
  {id:'casa_alta', name:'Casa de alto padrão', icon:'🏘️', m:60000, g:35},
  {id:'casa_rica', name:'Mansão', icon:'🏰', m:90000, g:45},
  {id:'casa_luxo', name:'Mansão de luxo', icon:'💎', m:150000, g:60},
];
MM.CARS = [
  {id:'carro_popular', name:'Carro popular', icon:'🚗', m:8000, g:10, col:'#E5E7EB'},
  {id:'carro_eletrico', name:'Carro elétrico', icon:'🔌', m:25000, g:20, col:'#0EA5E9'},
  {id:'caminhonete', name:'Caminhonete grande', icon:'🛻', m:35000, g:25, col:'#1F2937'},
  {id:'esportivo', name:'Esportivo vermelho', icon:'🏎️', m:60000, g:40, col:'#E8343F'},
  {id:'supercarro', name:'Supercarro amarelo', icon:'⚡', m:90000, g:50, col:'#FACC15'},
];
// jardim do terreno (x 25-30, y 1-16): a casa fica no fundo (terreno, 5x5), o caminho de pedra desce da porta (x 27)
// até o portão; à direita, a garagem (x 29-30, y 7-8) e o pátio calçado onde o carro fica (x 28-30, y 9-11).
MM.YARD = {x:25, y:1, w:6, h:16, gate:27};
MM.GARAGE = {x:29, y:7, w:2, d:2};
MM.CARPARK = {x:28, y:9, w:3, d:3};   // onde o carro estaciona (na frente da garagem)
// enfeites do jardim (comprados na Loja de Casas; cada um tem um lugar fixo no jardim)
MM.GARDEN = [
  {id:'flores', name:'Canteiros de flores', icon:'🌷', m:3000, g:5, parts:[[25, 6], [26, 6], [28, 6], [25, 9], [26, 11], [25, 13]]},
  {id:'arvore', name:'Árvore e arbustos', icon:'🌳', m:5000, g:8, parts:[[30, 1, 1, 2]]},
  {id:'lampioes', name:'Lampiões do caminho', icon:'🏮', m:6000, g:8, parts:[[26.82, 8.6, .2, .2], [26.82, 11.6, .2, .2], [26.82, 14.6, .2, .2]], walk:true},
  {id:'cachorro', name:'Casinha de cachorro', icon:'🐶', m:8000, g:10, parts:[[30, 4]]},
  {id:'balanco', name:'Balanço', icon:'🎈', m:10000, g:12, parts:[[25, 12, 2, 1]]},
  {id:'churrasco', name:'Churrasqueira e mesa', icon:'🍖', m:12000, g:14, parts:[[25, 10, 2, 1]]},
  {id:'fonte', name:'Fonte do jardim', icon:'⛲', m:18000, g:20, parts:[[25, 14, 2, 2]]},
  {id:'cama', name:'Cama elástica', icon:'🤸', m:14000, g:16, parts:[[28, 13, 2, 2]]},
  {id:'piscina', name:'Piscina', icon:'🏊', m:30000, g:30, parts:[[25, 7, 2, 2]]},
];
MM.HATS = [
  {id:'bone', name:'Sem acessório'},
  {id:'oculos', name:'Óculos de sol'},
  {id:'flor', name:'Flor na camisa'},
  {id:'capa', name:'Capa de herói'},
  {id:'estrela', name:'Estrela brilhante'},
  {id:'gravata', name:'Gravata-borboleta'},
  // novos (auditoria v2): continuam vindo das palavras grandes
  {id:'laco', name:'Laço de fita'},
  {id:'mochila', name:'Mochila'},
  {id:'coracao', name:'Óculos de coração'},
];
