// ============================================================
// Moto Letras: as pistas (terreno, rampas, pontes, letras e bandeirinhas).
// Cada fase é só uma lista de pedaços (dados). Para criar uma fase nova,
// basta escrever outra lista em ML_FASES: o motor do jogo não muda.
// ============================================================
const MLPista = (function(){
const STEP = 22;      // de quantos em quantos pixels a curva do chão é desenhada
const CELL = 200;     // tamanho das "gavetas" que guardam os pedaços de chão perto da moto

function build(fase){
  const t = {
    polys:[], segs:[], grid:new Map(), spots:[], cps:[], ramps:[], bridges:[], decor:[], water:[], tips:[], loops:[], boosts:[], dyn:[], dynSegs:[], time:0, dt:1 / 240, forks:[], signs:[], decks:[],
    finishX:0, waterY:fase.water || 170, bottom:(fase.water || 170) + 900,
  };
  let x = -500, y = -260, cur = null, lastLip = null;
  const start = mat => { cur = {mat, pts:[[x, y]]}; t.polys.push(cur); };
  const to = (nx, ny) => { x = nx; y = ny; cur.pts.push([x, y]); };
  start('ground');
  to(-360, -40); to(-300, 0); x = -300; y = 0; // barranco atrás da largada

  // pedaço de chão de uma peça que se mexe (a posição é atualizada a cada passo)
  const dseg = (o, i) => ({ax:0, ay:0, bx:1, by:0, nx:0, ny:-1, len:1, mat:'dyn', dyn:o, i:i || 0, on:true, minx:0, maxx:0});
  const ops = {
    flat(L){ const n = Math.max(1, Math.round(L / 80)), x0 = x; for(let i = 1; i <= n; i++) to(x0 + L * i / n, y); },
    slope(L, dy){ const x0 = x, y0 = y, n = Math.max(2, Math.round(L / STEP)); for(let i = 1; i <= n; i++){ const k = i / n; to(x0 + L * k, y0 + dy * (1 - Math.cos(Math.PI * k)) / 2); } },
    hill(L, h, spot){
      const x0 = x, y0 = y, n = Math.max(4, Math.round(L / STEP));
      for(let i = 1; i <= n; i++){ const k = i / n; to(x0 + L * k, y0 - h * (1 - Math.cos(2 * Math.PI * k)) / 2); }
      if(spot) t.spots.push({x:x0 + L / 2, y:y0 - h - 64});
    },
    // rampa de madeira reta (igual ao desenho rampa.webp, ~25°): termina na "boca" (o pulo)
    kicker(L, h){
      const x0 = x, y0 = y;
      start('ramp');           // a rampa é uma peça própria (madeira), sem terra embaixo
      to(x0 + L, y0 - h);
      t.ramps.push({x0, y0, x1:x, y1:y});
      lastLip = {x, y, ang:Math.atan(h / L)};
    },
    // buraco com água (depois de uma rampa). dy: o outro lado fica mais baixo
    gap(G, dy, spot){
      t.water.push([x, x + G]);
      if(G > 0 && t.ramps.length && Math.abs(t.ramps[t.ramps.length - 1].x1 - x) < 2) t.ramps[t.ramps.length - 1].water = true;
      if(spot && lastLip){ // letra no meio do pulo, no caminho de uma moto que vem rápido
        const v = 640, vx = v * Math.cos(lastLip.ang), vy = -v * Math.sin(lastLip.ang), tt = (G * .5) / vx;
        t.spots.push({x:x + G * .5, y:lastLip.y + vy * tt + .5 * 1150 * tt * tt - 34, air:true});
      }
      x += G; y += dy; start('ground');
    },
    // ponte de tábuas sobre a água
    bridge(L, spot){
      const x0 = x, y0 = y;
      t.water.push([x0 + 30, x0 + L - 30]);
      to(x0 + 30, y0);
      start('bridge');
      const n = Math.max(6, Math.round(L / 40));
      for(let i = 1; i <= n; i++){ const k = i / n; to(x0 + 30 + (L - 60) * k, y0); }
      y = y0;
      if(spot) t.spots.push({x:x0 + L / 2, y:y0 - 56});
      t.bridges.push({x0:x0, x1:x0 + L, y:y0});
      start('ground'); to(x0 + L, y0);
    },
    spot(dx, h){ t.spots.push({x:x + dx, y:y - (h || 56)}); },
    check(){ t.cps.push({x, y, n:t.cps.length + 1}); },
    // aviso na tela quando a moto passa por aqui (ex.: "Freie!")
    tip(text, dx){ t.tips.push({x:x + (dx || 0), text}); },
    decor(type, dx){ t.decor.push({type, x:x + (dx || 0), y}); },
    finish(){ t.finishX = x; },
    // ----- bifurcação: dois caminhos, uma letra em cada -----
    // Regra: a letra certa está SEMPRE no alto (deque); a de baixo é sempre a errada.
    // Antes dela, uma placa mostra as duas letras. Depois vêm um impulsionador e uma rampa grande:
    //  · acelerando no impulso, a moto voa até o DEQUE DE CIMA (alto, de madeira);
    //  · freando no impulso, ela só dá um pulinho e segue pelo CAMINHO DE BAIXO, a própria pista,
    //    passando por baixo do deque. Os dois caminhos voltam a ser um só depois do deque.
    // G: distância da boca da rampa até o deque · P: comprimento do deque · H: altura do deque
    fork(G, P, H){
      const id = t.forks.length, road = y;
      t.signs.push({x:x - 300, y:road, fork:id});
      ops.flat(80); ops.boost(320); ops.kicker(150, 105); // impulso longo (sempre chega embalado) + rampa ~35°
      const lip = x;
      start('ground'); x = lip; y = road; cur.pts[0] = [x, y];
      const deckY = road - H, x0 = lip + G, x1 = lip + G + P;
      ops.flat(G + P + 520);
      // deque grosso (bloco de madeira): a moto não fica "presa" com uma roda em cada lado
      t.polys.push({mat:'deck', pts:[[x0, deckY], [x1, deckY], [x1, deckY + 26], [x0, deckY + 26], [x0, deckY]]});
      t.decks.push({x0, x1, y:deckY, floor:road});
      const up = {x:(x0 + x1) / 2, y:deckY - 58, fork:id, side:'up'}, down = {x:(x0 + x1) / 2 - 60, y:road - 58, fork:id, side:'down'};
      t.spots.push(up, down);
      t.forks.push({id, lip, x0, x1, road, deckY, up, down});
      lastLip = null;
    },
    // ----- vale com salto: rampa antes de um vale raso -----
    //  · com embalo, a moto voa por cima do vale e pega a letra que está no ar (rota alta);
    //  · sem embalo, ela desce pelo vale (seguro) e passa pela letra do fundo (rota baixa),
    //    que é uma letra errada ou nenhuma. A subida de volta é suave.
    // W: largura do vale · D: fundura
    vale(W, D){
      const id = t.forks.length, road = y;
      t.signs.push({x:x - 300, y:road, fork:id, kind:'vale'});
      ops.flat(60); ops.boost(260); ops.kicker(104, 48);
      const lip = x, s1 = W * .55, s2 = W * .4, fl = W - s1 - s2; // descida longa e suave (~25°), subida curta e baixa
      // a descida começa na própria boca da rampa (quem vem devagar rola por cima da quina, não cai)
      start('ground'); x = lip; y = road - 48; cur.pts[0] = [x, y];
      ops.slope(s1, D + 48); ops.flat(fl); ops.slope(s2, -D);
      const up = {x:lip + 235, y:road - 150, fork:id, side:'up', air:true}, down = {x:lip + W * .58, y:road + D - 58, fork:id, side:'down'};
      t.spots.push(up, down);
      t.forks.push({id, kind:'vale', lip, x0:lip, x1:lip + W, road, deckY:road, up, down});
      lastLip = null;
    },
    // ----- peças que se mexem (cada uma tem desenho próprio no jogo) -----
    // impulsionador: faixa no chão que empurra a moto (dá mais velocidade)
    boost(L){ t.boosts.push({x0:x, x1:x + L, y}); ops.flat(L); },
    // elevador: buraco com água e uma plataforma que sobe e desce; o outro lado fica H mais alto
    elevator(W, H){
      t.water.push([x, x + W]);
      const o = {type:'elev', xe:x, x0:x + 12, x1:x + W - 12, yLow:y, yHigh:y - H, y, vy:0, u:0, segs:[]};
      o.segs.push(dseg(o)); o.segs.push(dseg(o)); o.segs.push(dseg(o)); // em cima, embaixo, cancela
      t.dyn.push(o);
      x += W; y -= H; start('ground');
    },
    // gangorra: prancha num cavalete; desce para o lado onde está a moto
    seesaw(L, deg){
      const ang = deg * Math.PI / 180, px = x + 30 + L / 2, py = y - Math.sin(ang) * L / 2;
      const o = {type:'saw', px, py, L, ang, a:-ang, w:0, segs:[]};
      o.segs.push(dseg(o));
      t.dyn.push(o);
      ops.flat(L + 60);
    },
    // ponte que balança: tábuas presas em cordas; afunda embaixo da moto
    wobble(L, spot){
      const x0 = x, y0 = y, n = Math.max(6, Math.round((L - 60) / 40));
      t.water.push([x0 + 30, x0 + L - 30]);
      to(x0 + 30, y0);
      const o = {type:'wob', x0:x0 + 30, x1:x0 + L - 30, y:y0, n, off:new Array(n + 1).fill(0), vel:new Array(n + 1).fill(0), segs:[]};
      for(let i = 0; i < n; i++) o.segs.push(dseg(o, i));
      t.dyn.push(o);
      if(spot) t.spots.push({x:x0 + L / 2, y:y0 - 56});
      x = x0 + L - 30; start('ground'); to(x0 + L, y0);
    },
    // piso que quebra: tábuas sobre a água que caem logo depois que a moto passa
    crumble(L){
      const k = Math.max(3, Math.round(L / 56)), w = L / k;
      t.water.push([x, x + L]);
      for(let i = 0; i < k; i++){
        const o = {type:'crum', x0:x + i * w, x1:x + (i + 1) * w, y0:y, y, vy:0, rot:0, state:0, tt:0, segs:[]};
        o.segs.push(dseg(o)); t.dyn.push(o);
      }
      x += L; start('ground');
    },
    // looping de 360°: o chão continua reto por baixo; o aro é a pista por dentro.
    // Metade 1: do pé do aro, sobe pela direita até o topo. Metade 2: do topo, desce
    // pela esquerda até o pé. Só uma metade "existe" de cada vez (ver t.updateLoops):
    // assim a moto entra pela esquerda sem bater na descida e sai pela direita sem
    // entrar de novo na subida.
    loop(r, drive){
      t.loopDrive = drive ?? .4;
      const id = t.loops.length, cx = x, cy = y - r, n = Math.max(24, Math.round(r * Math.PI / 14));
      const half = (a0, a1, h) => {
        const pts = [];
        for(let i = 0; i <= n; i++){ const a = a0 + (a1 - a0) * i / n; pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
        t.polys.push({mat:'loop', loop:id, half:h, pts});
      };
      half(Math.PI / 2, -Math.PI / 2, 1);
      half(-Math.PI / 2, -Math.PI * 3 / 2, 2);
      t.loops.push({id, cx, cy, r, phase:0, x0:x, y0:y});
    },
  };
  fase.pista.forEach(([op, ...a]) => ops[op](...a));
  to(x + 200, y - 120); to(x + 100, y - 600); // barranco no fim

  // as beiradas do chão têm "parede" (a roda que chega curta bate nela e cai na água)
  t.polys.forEach(p => {
    const f = p.pts[0], l = p.pts[p.pts.length - 1];
    if(p.mat === 'ground') p.pts.unshift([f[0], t.waterY + 80]);
    if(p.mat === 'ground' || p.mat === 'ramp') p.pts.push([l[0], t.waterY + 80]);
  });
  // pedaços de chão para as batidas, guardados em gavetas pelo x
  t.polys.forEach(p => {
    for(let i = 0; i < p.pts.length - 1; i++){
      const [ax, ay] = p.pts[i], [bx, by] = p.pts[i + 1];
      const len = Math.hypot(bx - ax, by - ay);
      if(len < .01) continue;
      const s = {ax, ay, bx, by, nx:(by - ay) / len, ny:-(bx - ax) / len, len, mat:p.mat};
      if(p.mat === 'loop'){ s.loop = p.loop; s.half = p.half; }
      if(p.mat === 'deck' && i > 0) s.soft = true; // lados e baixo do deque: bater ali não derruba (só empurra)
      t.segs.push(s);
      for(let c = Math.floor((Math.min(ax, bx) - 40) / CELL); c <= Math.floor((Math.max(ax, bx) + 40) / CELL); c++){
        if(!t.grid.has(c)) t.grid.set(c, []);
        t.grid.get(c).push(s);
      }
    }
  });
  const stat = px => t.grid.get(Math.floor(px / CELL)) || [];
  t.near = px => {
    const a = stat(px);
    if(!t.dynSegs.length) return a;
    let d = null;
    for(const s of t.dynSegs) if(s.on && px > s.minx - 60 && px < s.maxx + 60){ if(!d) d = []; d.push(s); }
    return d ? a.concat(d) : a;
  };
  // ----- peças que se mexem -----
  const setSeg = (s, ax, ay, bx, by) => {
    const len = Math.hypot(bx - ax, by - ay) || 1e-6;
    s.ax = ax; s.ay = ay; s.bx = bx; s.by = by; s.len = len; s.nx = (by - ay) / len; s.ny = -(bx - ax) / len;
    s.minx = Math.min(ax, bx); s.maxx = Math.max(ax, bx);
  };
  const ELEV = [1.8, 1.6, 1.8, 1.6]; // espera embaixo, sobe, espera em cima, desce (segundos)
  const smooth = k => k * k * (3 - 2 * k);
  t.resetDyn = () => {
    t.time = 0;
    for(const o of t.dyn){
      if(o.type === 'saw'){ o.a = -o.ang; o.w = 0; }
      if(o.type === 'elev') o.clock = 0;
      if(o.type === 'wob'){ o.off.fill(0); o.vel.fill(0); }
      if(o.type === 'crum'){ o.state = 0; o.y = o.y0; o.vy = 0; o.rot = 0; o.segs[0].on = true; }
    }
    t.tick(0, null);
  };
  // bike: a moto (para a gangorra e a ponte saberem onde ela está)
  t.tick = (dt, bike) => {
    t.time += dt; t.dt = dt || t.dt;
    const c = bike ? bike.center() : null;
    for(const o of t.dyn){
      if(o.type === 'elev'){
        // a moto entrando ou saindo (uma roda em cada lado): o elevador espera, para não prensar
        const T = ELEV[0] + ELEV[1] + ELEV[2] + ELEV[3];
        let hold = false;
        if(bike){
          const xs = [bike.R.x, bike.F.x], kk = o.clock % T;
          const atBottom = kk < ELEV[0], atTop = kk >= ELEV[0] + ELEV[1] && kk < ELEV[0] + ELEV[1] + ELEV[2];
          const ys = [bike.R.y, bike.F.y];
          // uma roda no chão e outra na plataforma, perto de uma das pontas: espera
          if(xs.some(x => x > o.xe + 2) && xs.some(x => x < o.xe - 2) && Math.max(...ys) > o.yLow - 150 && o.y > o.yLow - 120) hold = true;
          if(xs.some(x => x > o.x1 + 2) && xs.some(x => x < o.x1 - 2) && Math.min(...ys) < o.yHigh + 90 && o.y < o.yHigh + 120) hold = true;
        }
        if(!hold) o.clock += dt;
        const k = o.clock % T;
        let u;
        if(k < ELEV[0]) u = 0;
        else if(k < ELEV[0] + ELEV[1]) u = smooth((k - ELEV[0]) / ELEV[1]);
        else if(k < ELEV[0] + ELEV[1] + ELEV[2]) u = 1;
        else u = 1 - smooth((k - ELEV[0] - ELEV[1] - ELEV[2]) / ELEV[3]);
        const ny = o.yLow + (o.yHigh - o.yLow) * u;
        o.vy = dt ? (ny - o.y) / dt : 0; o.y = ny; o.u = u;
        setSeg(o.segs[0], o.x0, o.y, o.x1, o.y);            // em cima da plataforma
        setSeg(o.segs[1], o.x1, o.y + 26, o.x0, o.y + 26);  // embaixo (não deixa atravessar por baixo)
        // cancela na beira: fechada enquanto a plataforma não está embaixo (a moto espera, não cai)
        // (não fecha em cima de uma roda)
        const want = o.u > .02, wheelAt = bike && [bike.R, bike.F].some(p => Math.abs(p.x - (o.xe - 40)) < 34 && p.y > o.yLow - 90);
        o.gate = want && (o.gate || !wheelAt);
        setSeg(o.segs[2], o.xe - 40, o.yLow, o.xe - 40, o.yLow - 56); o.segs[2].on = o.gate; // (um pouco antes da beirada)
      } else if(o.type === 'saw'){
        // a moto em cima da prancha: desce para o lado dela; sem moto, volta devagar à posição de subir
        let on = false;
        if(c && ((bike.gR && bike.gR.dyn === o) || (bike.gF && bike.gF.dyn === o))) on = true;
        const want = on ? (c.x > o.px ? o.ang : -o.ang) : -o.ang;
        const wMax = on ? 1.5 : .6;
        o.w = Math.max(-wMax, Math.min(wMax, (want - o.a) * 5));
        o.a += o.w * dt;
        const ca = Math.cos(o.a), sa = Math.sin(o.a), h = o.L / 2;
        setSeg(o.segs[0], o.px - ca * h, o.py - sa * h, o.px + ca * h, o.py + sa * h);
      } else if(o.type === 'wob'){
        // as tábuas afundam perto da moto e balançam de leve
        const n = o.n, onB = c && c.x > o.x0 - 20 && c.x < o.x1 + 20 && Math.abs(c.y - o.y) < 120;
        for(let i = 0; i <= n; i++){
          if(i === 0 || i === n){ o.off[i] = 0; o.vel[i] = 0; continue; }
          const xi = o.x0 + (o.x1 - o.x0) * i / n, edge = Math.sin(Math.PI * i / n);
          const want = (onB ? 30 * Math.exp(-(((xi - c.x) / 120) ** 2)) : 0) * edge + Math.sin(t.time * 2.2 + i * .7) * 3 * edge;
          const old = o.off[i];
          o.off[i] += (want - o.off[i]) * Math.min(1, dt * 7);
          o.vel[i] = dt ? (o.off[i] - old) / dt : 0;
        }
        for(let i = 0; i < n; i++){
          const xa = o.x0 + (o.x1 - o.x0) * i / n, xb = o.x0 + (o.x1 - o.x0) * (i + 1) / n;
          setSeg(o.segs[i], xa, o.y + o.off[i], xb, o.y + o.off[i + 1]);
        }
      } else if(o.type === 'crum'){
        if(o.state === 1 && t.time - o.tt > .55){ o.state = 2; o.segs[0].on = false; } // quebrou
        if(o.state === 2){ o.vy += 1150 * dt; o.y += o.vy * dt; o.rot += dt * 2; }
        setSeg(o.segs[0], o.x0 + 1, o.y, o.x1 - 1, o.y);
      }
    }
    t.dynSegs = t.dyn.flatMap(o => o.segs);
  };
  // velocidade (por segundo) da peça no ponto (x, y): para a moto andar junto e não quicar
  t.dynVel = (s, x, y) => {
    const o = s.dyn;
    if(o.type === 'elev') return [0, s === o.segs[0] ? o.vy : 0];
    if(o.type === 'saw') return [-o.w * (y - o.py), o.w * (x - o.px)];
    if(o.type === 'wob'){ const k = Math.max(0, Math.min(1, (x - s.ax) / (s.bx - s.ax || 1))); return [0, o.vel[s.i] * (1 - k) + o.vel[s.i + 1] * k]; }
    return [0, 0];
  };
  // a roda encostou numa tábua que quebra: ela cai daqui a pouco
  t.dynTouch = s => { const o = s.dyn; if(o.type === 'crum' && o.state === 0){ o.state = 1; o.tt = t.time; } };
  t.resetDyn();
  // pedaço do looping que vale agora (metade 1 antes do topo, metade 2 depois)
  t.segOn = s => s.loop === undefined || (t.loops[s.loop].phase === 0 ? s.half === 1 : s.half === 2);
  // c = meio da moto. Passou do topo (está em cima e à esquerda do centro): vale a descida.
  // Longe do aro: volta a valer a subida (para a próxima vez).
  t.updateLoops = c => {
    for(const L of t.loops){
      if(Math.abs(c.x - L.cx) > L.r + 130){ L.phase = 0; continue; }
      if(L.phase === 0 && c.y < L.cy && c.x < L.cx - L.r * .05) L.phase = 1;
    }
  };
  t.inLoop = c => t.loops.find(L => Math.abs(c.x - L.cx) < L.r + 60 && c.y > L.cy - L.r - 80 && c.y < L.y0 + 10) || null;
  // o chão logo abaixo de (px, py): o primeiro que estiver embaixo do ponto
  t.groundBelow = (px, py) => {
    let best = null;
    t.near(px).forEach(s => {
      if(s.loop !== undefined || px < Math.min(s.ax, s.bx) || px > Math.max(s.ax, s.bx) || Math.abs(s.bx - s.ax) < 1) return;
      const yy = s.ay + (s.by - s.ay) * (px - s.ax) / (s.bx - s.ax);
      if(yy >= py - 30 && (best === null || yy < best)) best = yy;
    });
    return best;
  };
  // altura do chão em x (o chão mais alto ali), ou null se for água
  t.groundAt = px => {
    let best = null;
    t.near(px).forEach(s => {
      if(s.loop !== undefined || px < Math.min(s.ax, s.bx) || px > Math.max(s.ax, s.bx) || Math.abs(s.bx - s.ax) < 1) return;
      const yy = s.ay + (s.by - s.ay) * (px - s.ax) / (s.bx - s.ax);
      if(best === null || yy < best) best = yy;
    });
    return best;
  };
  return t;
}

return {build};
})();

// ---------- As fases (dados) ----------
// Pedaços: flat(comprimento) · slope(comprimento, desce +/sobe -) · hill(comprimento, altura, letra?)
// kicker(comprimento, altura) + gap(largura, desce, letra?) · bridge(comprimento, letra?) · loop(raio)
// boost(comprimento) · elevator(largura, altura) · seesaw(comprimento, graus) · wobble(comprimento, letra?) · crumble(comprimento)
// fork(vão, deque, altura): bifurcação com placa, impulso e rampa; a letra certa fica sempre no alto, a errada no chão
// spot(dx, altura): lugar de letra · check(): bandeirinha · tip(texto, dx): aviso na tela · decor(tipo, dx) · finish(): chegada
// A Praia tem 7 fases: as 6 primeiras são curtas e cada uma ensina uma coisa nova;
// a 7ª (Grande desafio) junta tudo. Na largada a moto fica em x = 0 (a pista começa em -300),
// por isso a primeira reta tem 300 a mais do que o embalo que ela dá.
const ML_FASES = [
  // Cada fase: trechos curtos de preparação → obstáculo → ação → recuperação.
  {
    id:'praia1', name:'Primeiro passeio', novo:'Acelerar, pular a primeira rampa e pegar as letras', mundo:'praia', words:'facil', maxLen:5, water:260,
    pista:[
    ['decor', 'start', 40], ['flat', 700], ['spot', -150],
    ['hill', 420, 50, true], ['flat', 300], ['check'], ['flat', 600],
    ['kicker', 104, 48], ['gap', 140, 20, true], ['slope', 200, 24], ['flat', 260],
    ['hill', 170, 28], ['hill', 170, 34, true], ['hill', 170, 28], ['flat', 260],
    ['spot', -150], ['flat', 200], ['finish'], ['decor', 'finish'], ['flat', 900],
  ],
  },
  {
    id:'praia2', name:'Dois caminhos', novo:'A letra certa tá sempre no alto! Voa no impulso pra pegar. A de baixo é errada, desvia dela!', mundo:'praia', words:'facil', maxLen:4, water:260,
    pista:[
    ['decor', 'start', 40], ['flat', 700], ['spot', -150], ['flat', 600],
    ['fork', 185, 360, 155], ['flat', 200],
    ['hill', 170, 28], ['hill', 170, 34, true], ['hill', 170, 28], ['flat', 200], ['check'], ['flat', 300],
    ['fork', 185, 360, 155], ['flat', 260], ['spot', -150],
    ['flat', 200], ['finish'], ['decor', 'finish'], ['flat', 900],
  ],
  },
  {
    id:'praia3', name:'Vale e saltos', novo:'Saltos em cadeia: ladeiras, dois vales e vãos cada vez maiores — embale para voar por cima de tudo', mundo:'praia', words:'facil', maxLen:5, water:300,
    pista:[
    ['decor', 'start', 40], ['flat', 700], ['spot', -150],
    ['hill', 300, 40, true], ['flat', 150],
    ['kicker', 118, 55], ['gap', 170, 30, true], ['slope', 220, 30], ['flat', 150],
    ['hill', 200, 40, true], ['flat', 150],
    ['kicker', 118, 55], ['gap', 160, 30, true], ['slope', 220, 30], ['check'], ['flat', 150],
    ['vale', 520, 60], ['flat', 150], ['spot', -150], ['flat', 150],
    ['kicker', 118, 55], ['gap', 170, 20, true], ['slope', 220, 30], ['flat', 150],
    ['hill', 250, 44, true], ['slope', 300, 60], ['slope', 300, -60], ['flat', 150], ['check'], ['flat', 150],
    ['vale', 600, 70], ['flat', 150], ['spot', -150], ['flat', 150],
    ['kicker', 118, 55], ['gap', 180, 30, true], ['slope', 220, 30], ['flat', 150], ['check'], ['flat', 150],
    ['bridge', 400, true], ['flat', 150],
    ['kicker', 118, 55], ['gap', 160, 20, true], ['slope', 220, 30], ['flat', 150],
    ['hill', 200, 36], ['flat', 150], ['spot', -150], ['flat', 150],
    ['finish'], ['decor', 'finish'], ['flat', 900],
  ],
  },
  {
    id:'praia4', name:'Peças que se mexem', novo:'Ponte que balança, gangorra e piso que quebra — duas vezes seguidas, com um vale no meio. Não pare em cima!', mundo:'praia', words:'facil', maxLen:5, water:300,
    pista:[
    ['decor', 'start', 40], ['flat', 700], ['spot', -150], ['tip', 'Ponte que balança! Siga em frente ➡', -100],
    ['wobble', 560, true], ['flat', 200], ['tip', 'Gangorra! Ela vira quando você passa do meio', -200],
    ['seesaw', 320, 16], ['flat', 200], ['spot', -130], ['check'], ['flat', 200],
    ['hill', 250, 40, true], ['flat', 200], ['tip', 'Piso que quebra! Não pare em cima', -200],
    ['crumble', 340], ['flat', 200], ['spot', -200], ['flat', 200],
    ['wobble', 480, true], ['flat', 200], ['tip', 'Outra gangorra! Segure o acelerador', -200],
    ['seesaw', 320, 16], ['flat', 200], ['check'], ['flat', 200],
    ['crumble', 400], ['flat', 200], ['spot', -200], ['flat', 200], ['check'], ['flat', 200],
    ['vale', 520, 60], ['flat', 200], ['spot', -150], ['flat', 200],
    ['wobble', 400, true], ['flat', 200], ['spot', -150], ['flat', 200],
    ['seesaw', 320, 16], ['flat', 200], ['check'], ['flat', 200],
    ['crumble', 340], ['flat', 200], ['spot', -200], ['flat', 200],
    ['finish'], ['decor', 'finish'], ['flat', 900],
  ],
  },
  {
    id:'praia5', name:'Freio na descida', novo:'Desce, sobe, freia e repete: duas descidas grandes com freio, duas subidas e duas bifurcações', mundo:'praia', words:'facil', maxLen:5, water:440,
    pista:[
    ['decor', 'start', 40], ['flat', 700], ['spot', -150],
    ['hill', 300, 40, true], ['flat', 150], ['check'], ['flat', 150], ['tip', 'Freie na descida! ⏬', -300],
    ['slope', 420, 120], ['gap', 0, 150], ['flat', 200], ['spot', -140, 46], ['flat', 150],
    ['kicker', 100, 47], ['gap', 120, 10, true], ['flat', 150], ['spot', -200], ['flat', 150],
    ['slope', 400, -190], ['flat', 150], ['hill', 200, 36], ['flat', 150], ['check'], ['flat', 150], ['tip', 'Freie na descida! ⏬', -300],
    ['slope', 420, 120], ['gap', 0, 150], ['flat', 200], ['spot', -140, 46], ['flat', 150],
    ['kicker', 118, 55], ['gap', 150, 20, true], ['slope', 220, 30], ['flat', 150],
    ['slope', 400, -160], ['flat', 150], ['spot', -150], ['flat', 150], ['check'], ['flat', 150],
    ['fork', 185, 360, 155], ['flat', 200], ['check'], ['flat', 150],
    ['hill', 250, 40, true], ['flat', 150], ['spot', -150], ['flat', 150],
    ['slope', 400, -160], ['flat', 150], ['check'], ['flat', 150],
    ['fork', 185, 360, 155], ['flat', 200], ['spot', -150], ['flat', 150],
    ['finish'], ['decor', 'finish'], ['flat', 900],
  ],
  },
  {
    id:'praia6', name:'Impulso e looping', novo:'Impulso, salto gigante e looping — duas vezes! E duas bifurcações no meio do caminho', mundo:'praia', words:'facil', maxLen:5, water:560,
    pista:[
    ['decor', 'start', 40], ['flat', 900], ['spot', -400], ['tip', 'Passe no impulso! Salto gigante! 🚀', -480], ['boost', 220],
    ['kicker', 180, 84], ['gap', 240, 300, true], ['slope', 300, 40], ['flat', 150], ['spot', -300], ['flat', 150],
    ['hill', 250, 44, true], ['flat', 300], ['tip', 'Looping! Segure o acelerador 🔄', -480],
    ['loop', 260, 1], ['flat', 400], ['spot', -200], ['check'], ['flat', 150],
    ['hill', 300, 44, true], ['flat', 150],
    ['kicker', 118, 55], ['gap', 170, 30, true], ['slope', 220, 30], ['flat', 150],
    ['fork', 185, 360, 155], ['flat', 200], ['check'], ['flat', 150],
    ['tip', 'Passe no impulso! Salto gigante! 🚀', -480], ['boost', 220],
    ['kicker', 180, 84], ['gap', 220, 280, true], ['slope', 300, 40], ['flat', 150], ['spot', -300], ['flat', 300], ['tip', 'Looping! Segure o acelerador 🔄', -480],
    ['loop', 260, 1], ['flat', 400], ['spot', -200], ['check'], ['flat', 150],
    ['fork', 185, 360, 155], ['flat', 200], ['spot', -150], ['flat', 150],
    ['kicker', 118, 55], ['gap', 160, 30, true], ['slope', 220, 30], ['flat', 150], ['spot', -150], ['flat', 150],
    ['finish'], ['decor', 'finish'], ['flat', 900],
  ],
  },
  {
    // Grande desafio: tudo junto, duas vezes, em sequência e sem retas vazias
    id:'praia', name:'Grande desafio', novo:'Tudo junto e duas vezes: deque, ponte, vale, gangorra, freio, salto gigante e looping — agora com o dobro de tudo', mundo:'praia', words:'facil', maxLen:5, water:620,
    pista:[
    ['decor', 'start', 40], ['flat', 700], ['spot', -150], ['flat', 600],
    ['fork', 185, 360, 155], ['flat', 200], ['tip', 'Ponte que balança! Siga em frente ➡', -100],
    ['wobble', 480, true], ['flat', 300], ['check'], ['flat', 400],
    ['vale', 520, 60], ['flat', 200], ['tip', 'Gangorra! Ela vira quando você passa do meio', -150],
    ['seesaw', 320, 16], ['flat', 260], ['spot', -130], ['check'], ['flat', 500], ['tip', 'Freie na descida! ⏬', -300],
    ['slope', 420, 120], ['gap', 0, 150], ['flat', 280], ['spot', -140, 46], ['kicker', 100, 47], ['gap', 100, 10], ['flat', 300],
    ['slope', 400, -190], ['flat', 160], ['check'], ['flat', 680], ['tip', 'Passe no impulso! Salto gigante! 🚀', -480], ['boost', 220],
    ['kicker', 180, 84], ['gap', 240, 300, true], ['slope', 300, 40], ['flat', 1200], ['tip', 'Looping! Segure o acelerador 🔄', -480],
    ['loop', 260, 1], ['flat', 600], ['spot', -200], ['check'], ['flat', 300],
    ['tip', 'Passe no impulso! Salto gigante! 🚀', -480], ['boost', 220],
    ['kicker', 180, 84], ['gap', 220, 280, true], ['slope', 300, 40], ['flat', 150], ['spot', -300], ['flat', 150], ['check'], ['flat', 150],
    ['tip', 'Ponte que balança! Siga em frente ➡', -100],
    ['wobble', 480, true], ['flat', 200], ['tip', 'Gangorra! Ela vira quando você passa do meio', -150],
    ['seesaw', 320, 16], ['flat', 200], ['spot', -130], ['flat', 150], ['tip', 'Piso que quebra! Não pare em cima', -200],
    ['crumble', 380], ['flat', 200], ['spot', -200], ['flat', 150], ['check'], ['flat', 150],
    ['vale', 600, 70], ['flat', 200], ['spot', -150], ['flat', 150],
    ['bridge', 400, true], ['flat', 150], ['hill', 250, 44, true], ['flat', 150], ['check'], ['flat', 150],
    ['tip', 'Freie na descida! ⏬', -300],
    ['slope', 420, 120], ['gap', 0, 150], ['flat', 200], ['spot', -140, 46], ['flat', 150],
    ['slope', 400, -190], ['flat', 150], ['hill', 250, 40, true], ['flat', 150], ['check'], ['flat', 150],
    ['tip', 'Looping! Segure o acelerador 🔄', -480],
    ['loop', 260, 1], ['flat', 400], ['spot', -200], ['check'], ['flat', 150],
    ['fork', 185, 360, 155], ['flat', 200], ['spot', -150], ['flat', 150],
    ['hill', 250, 44, true], ['flat', 150],
    ['kicker', 118, 55], ['gap', 170, 30, true], ['slope', 220, 30], ['flat', 150], ['spot', -150], ['flat', 150],
    ['finish'], ['decor', 'finish'], ['flat', 900],
  ],
  },
];
