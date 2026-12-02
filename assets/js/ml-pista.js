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
    polys:[], segs:[], grid:new Map(), spots:[], cps:[], ramps:[], bridges:[], decor:[], water:[], tips:[], loops:[], boosts:[], dyn:[], dynSegs:[], time:0, dt:1 / 240,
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
        const T = ELEV[0] + ELEV[1] + ELEV[2] + ELEV[3], k = t.time % T;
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
        o.gate = o.u > .02;
        setSeg(o.segs[2], o.xe - 4, o.yLow, o.xe - 4, o.yLow - 56); o.segs[2].on = o.gate;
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
// spot(dx, altura): lugar de letra · check(): bandeirinha · tip(texto, dx): aviso na tela · decor(tipo, dx) · finish(): chegada
// A Praia tem 7 fases: as 6 primeiras são curtas e cada uma ensina uma coisa nova;
// a 7ª (Grande desafio) junta tudo. Na largada a moto fica em x = 0 (a pista começa em -300),
// por isso a primeira reta tem 300 a mais do que o embalo que ela dá.
const ML_FASES = [
  {
    id:'praia1', name:'Primeiro passeio', novo:'Acelerar e dar os primeiros pulos', mundo:'praia', words:'facil', maxLen:5, water:260,
    pista:[
    ['decor', 'start', 40], ['flat', 760], ['spot', -150],
    ['hill', 520, 60, true], ['flat', 260], ['check'], ['flat', 700],
    ['kicker', 104, 48], ['gap', 155, 20, true], ['slope', 200, 24], ['flat', 300],
    ['hill', 170, 28], ['hill', 170, 28], ['hill', 170, 34, true], ['hill', 170, 28], ['hill', 170, 28], ['flat', 300],
    ['spot', -150], ['flat', 300], ['finish'], ['decor', 'finish'], ['flat', 900],
  ],
  },
  {
    id:'praia2', name:'Ponte que balança', novo:'Atravessar a ponte que balança', mundo:'praia', words:'facil', maxLen:5, water:260,
    pista:[
    ['decor', 'start', 40], ['flat', 760], ['spot', -150],
    ['hill', 320, 40, true], ['flat', 260], ['tip', 'Ponte que balança! Siga em frente ➡', -200],
    ['wobble', 560, true], ['flat', 260], ['check'], ['flat', 720],
    ['kicker', 118, 55], ['gap', 160, 30, true], ['slope', 220, 30], ['flat', 300], ['spot', -150],
    ['hill', 620, 105, true], ['flat', 300], ['wobble', 440], ['flat', 300], ['spot', -150],
    ['flat', 200], ['finish'], ['decor', 'finish'], ['flat', 900],
  ],
  },
  {
    id:'praia3', name:'Sobe e desce', novo:'Gangorra e degraus: incline a moto', mundo:'praia', words:'facil', maxLen:5, water:260,
    pista:[
    ['decor', 'start', 40], ['flat', 760], ['spot', -150],
    ['hill', 420, 70], ['hill', 420, 90, true], ['flat', 260], ['tip', 'Gangorra! Ela vira quando você passa do meio', -200],
    ['seesaw', 320, 16], ['flat', 200], ['spot', -100], ['check'], ['flat', 300],
    ['slope', 100, -45], ['flat', 240], ['slope', 100, -45], ['flat', 240], ['spot', -120], ['slope', 100, -45], ['flat', 320],
    ['slope', 420, 180], ['flat', 300], ['seesaw', 320, 16], ['flat', 300], ['spot', -150],
    ['flat', 200], ['finish'], ['decor', 'finish'], ['flat', 900],
  ],
  },
  {
    id:'praia4', name:'Ilhas e elevador', novo:'Pular de ilha em ilha e esperar o elevador', mundo:'praia', words:'facil', maxLen:5, water:260,
    pista:[
    ['decor', 'start', 40], ['flat', 1060], ['spot', -400],
    ['kicker', 100, 47], ['gap', 150, 10], ['flat', 420], ['spot', -160],
    ['kicker', 100, 47], ['gap', 130, 10, true], ['flat', 240], ['check'], ['flat', 300],
    ['crumble', 340], ['flat', 420], ['spot', -200], ['tip', 'Espere o elevador ⬆', -320], ['elevator', 260, 170], ['flat', 400], ['spot', -200],
    ['flat', 200], ['finish'], ['decor', 'finish'], ['flat', 900],
  ],
  },
  {
    id:'praia5', name:'Freio na descida', novo:'Frear na hora certa', mundo:'praia', words:'facil', maxLen:5, water:420,
    pista:[
    ['decor', 'start', 40], ['flat', 760], ['spot', -150],
    ['hill', 300, 40, true], ['flat', 300], ['check'], ['flat', 500], ['tip', 'Freie na descida! ⏬', -300],
    ['slope', 420, 120], ['gap', 0, 150], ['flat', 280], ['spot', -140, 46], ['kicker', 100, 47], ['gap', 100, 10], ['flat', 420], ['spot', -200],
    ['slope', 400, -190], ['flat', 300], ['hill', 300, 50, true], ['flat', 300], ['spot', -150],
    ['flat', 200], ['finish'], ['decor', 'finish'], ['flat', 900],
  ],
  },
  {
    id:'praia6', name:'Impulso e looping', novo:'Impulsionador, salto gigante e looping', mundo:'praia', words:'facil', maxLen:5, water:560,
    pista:[
    ['decor', 'start', 40], ['flat', 980], ['spot', -500], ['tip', 'Passe no impulso! Salto gigante! 🚀', -480], ['boost', 220],
    ['kicker', 180, 84], ['gap', 240, 300, true], ['slope', 300, 40], ['flat', 1200], ['spot', -700], ['tip', 'Looping! Segure o acelerador 🔄', -480],
    ['loop', 260, 1], ['flat', 700], ['spot', -200], ['check'], ['flat', 300],
    ['hill', 300, 50, true], ['flat', 500], ['spot', -150],
    ['flat', 200], ['finish'], ['decor', 'finish'], ['flat', 900],
  ],
  },
  {
    // Grande desafio: 7 trechos com dificuldade crescente e uma bandeirinha no começo de cada um.
    // A aquecimento · B lombadas e ponte que balança · C sobe e desce, gangorra e degraus · D ilhas, piso que quebra e elevador
    // E freio na descida (sem frear, voa por cima da ilha) · F impulso, salto gigante e looping · G subida forte e salto final
    id:'praia', name:'Grande desafio', novo:'Tudo junto: a pista inteira da Praia', mundo:'praia', words:'facil', maxLen:5, water:260,
    pista:[
    // A — aquecimento (fácil)
    ['decor', 'start', 40], ['flat', 760], ['spot', -150],
    ['hill', 520, 60, true], ['flat', 260], ['check'], ['flat', 700],
    ['kicker', 104, 48], ['gap', 155, 20, true], ['slope', 200, 24], ['flat', 300],
    // B — ondas e ponte
    ['hill', 170, 28], ['hill', 170, 28], ['hill', 170, 34, true], ['hill', 170, 28], ['hill', 170, 28], ['flat', 260],
    ['wobble', 560, true], ['flat', 260], ['check'], ['flat', 720],
    ['kicker', 118, 55], ['gap', 160, 30, true], ['slope', 220, 30], ['flat', 300],
    // C — sobe e desce
    ['hill', 620, 105, true], ['flat', 200], ['hill', 420, 70], ['hill', 420, 90, true], ['flat', 260], ['seesaw', 320, 16], ['flat', 200], ['check'], ['flat', 300],
    ['slope', 100, -45], ['flat', 240], ['slope', 100, -45], ['flat', 240], ['spot', -120], ['slope', 100, -45], ['flat', 320],
    ['slope', 420, 180], ['flat', 300],
    // D — ilhas
    ['check'], ['flat', 760],
    ['kicker', 100, 47], ['gap', 150, 10], ['flat', 420], ['spot', -160],
    ['kicker', 100, 47], ['gap', 130, 10, true], ['flat', 240],
    ['crumble', 340], ['flat', 420], ['tip', 'Espere o elevador ⬆', -320], ['elevator', 260, 170], ['flat', 260],
    // E — freio antes da queda
    ['check'], ['flat', 500], ['tip', 'Freie na descida! ⏬', -300],
    ['slope', 420, 120], ['gap', 0, 150], ['flat', 280], ['spot', -140, 46], ['kicker', 100, 47], ['gap', 100, 10], ['flat', 420],
    // F — salto gigante
    ['slope', 400, -190], ['flat', 160],
    ['check'], ['flat', 680], ['tip', 'Passe no impulso! Salto gigante! 🚀', -480], ['boost', 220],
    ['kicker', 180, 84], ['gap', 240, 300, true], ['slope', 300, 40], ['flat', 1200], ['tip', 'Looping! Segure o acelerador 🔄', -480],
    ['loop', 260, 1], ['flat', 700], ['spot', -200],
    // G — subida forte e final
    ['check'], ['flat', 420], ['tip', 'Subida forte: incline para a frente ➡', -300],
    ['slope', 220, -180], ['flat', 560], ['spot', -150],
    ['kicker', 180, 84], ['gap', 205, 140, true], ['slope', 300, 120], ['flat', 300],
    ['hill', 170, 30], ['hill', 170, 30], ['flat', 300], ['spot', -150],
    ['flat', 200], ['finish'], ['decor', 'finish'], ['flat', 900],
  ],
  },
];
