// ============================================================
// Moto Letras: a física da moto.
// A moto são 3 pontos: roda de trás (R), roda da frente (F) e o corpo/piloto (H),
// presos por "varetas" (a de cima é mais mole: é a suspensão). Cada ponto anda
// sozinho com a gravidade e as varetas puxam de volta. As rodas batem no chão;
// se a cabeça (H) bater no chão, a moto caiu.
// ============================================================
const MLMoto = (function(){
const G = 1150;            // gravidade
const WR = 21, HR = 14;    // raio das rodas e do corpo
const HEAD = [34, -80], HEAD_R = 21; // o capacete do piloto (preso na moto)
const WB = 76;             // distância entre as rodas
const HX = 30, HY = -58;   // onde fica o corpo em relação à roda de trás
const VMAX = 720, BRAKE = 1300, REV = 170;
// aceleração progressiva: forte saindo do parado, mais fraca perto da velocidade máxima
// (chega a 80% da máxima em ~1,5 s). No aro do looping o motor tem força própria (LOOP_ACC).
const ACC_MIN = 500, ACC_SPAN = 2400, LOOP_ACC = 2600;
const accelAt = v => ACC_MIN + ACC_SPAN * (1 - Math.max(0, Math.min(1, v / VMAX))) ** 2;
const NOSE_MAX = .35, WHEELIE_MAX = .75;
const BOOST_V = 1050, BOOST_ACC = 9000; // impulsionador // no chão, inclinar para trás empina até ~45° e segura ali (não vira de costas sozinha)
const LEAN_AIR = 22, LEAN_GROUND = 30, OMEGA_AIR = 10.5, OMEGA_GROUND = 2.6; // giro no ar afrouxado p/ criança conseguir o mortal: gira mais rápido e com mais força

const pt = (x, y, w) => ({x, y, px:x, py:y, w});

function Bike(track){
  this.track = track;
  this.L = [WB, Math.hypot(HX, HY), Math.hypot(WB - HX, HY)];
  this.input = {gas:0, brake:0, lean:0};
  this.place(0);
}

// coloca a moto parada no chão em x (largada ou bandeirinha)
Bike.prototype.place = function(x){
  const t = this.track;
  const gy = Math.min(t.groundAt(x) ?? 0, t.groundAt(x + WB) ?? 0);
  const y = gy - WR - 1;
  this.R = pt(x, y, 1); this.F = pt(x + WB, y, 1); this.H = pt(x + HX, y + HY, 1.3);
  this.gR = this.gF = null;
  this.spinR = this.spinF = 0;
  this.airT = 0; this.airRot = 0; this.ang = 0;
  this.autoFlip = false; this.autoFlipRot = 0; // flip automático da bifurcação (liga na decolagem com o acelerador)
  this.crashed = false; this.splash = false; this.loopSlip = null; this.slipT = 0;
  if(t.resetDyn) t.resetDyn(); // volta as peças que se mexem ao começo (tábuas que caíram voltam)
  this.comp = 0;
  this.events = [];
};

Bike.prototype.center = function(){ return {x:(this.R.x + this.F.x + this.H.x) / 3, y:(this.R.y + this.F.y + this.H.y) / 3}; };
Bike.prototype.speed = function(dt){ return ((this.R.x - this.R.px) + (this.F.x - this.F.px)) / 2 / dt; };

// encosta o ponto p (raio r) no chão. Devolve a direção "para fora" do chão, ou null.
function collide(track, p, r, bounce){
  let best = null, pen = 0;
  const segs = track.near(p.x);
  for(let i = 0; i < segs.length; i++){
    const s = segs[i];
    if(s.loop !== undefined && !track.segOn(s)) continue; // metade do looping que não vale agora
    const ex = s.bx - s.ax, ey = s.by - s.ay;
    let k = ((p.x - s.ax) * ex + (p.y - s.ay) * ey) / (s.len * s.len);
    const side = (p.x - s.ax) * s.nx + (p.y - s.ay) * s.ny; // + = do lado de fora
    if(k > 0 && k < 1){
      if(side < r && side > -r * 1.6 && r - side > pen){ pen = r - side; best = {x:s.nx, y:s.ny, mat:s.mat, seg:s, dyn:s.dyn}; }
    } else {
      k = k <= 0 ? 0 : 1;
      const qx = s.ax + ex * k, qy = s.ay + ey * k;
      const dx = p.x - qx, dy = p.y - qy, d = Math.hypot(dx, dy);
      if(d < r && d > 1e-4 && side > -2 && r - d > pen){ pen = r - d; best = {x:dx / d, y:dy / d, mat:s.mat, seg:s, dyn:s.dyn}; }
    }
  }
  if(!best) return null;
  p.x += best.x * pen; p.y += best.y * pen;
  // peça que se mexe: a batida conta a velocidade em relação a ela (a moto anda junto)
  let svx = 0, svy = 0;
  if(best.dyn){ const v = track.dynVel(best.seg, p.x, p.y); svx = v[0] * track.dt; svy = v[1] * track.dt; track.dynTouch(best.seg); }
  const vx = p.x - p.px - svx, vy = p.y - p.py - svy, vn = vx * best.x + vy * best.y;
  if(vn < 0){ p.px += best.x * vn * (1 + bounce); p.py += best.y * vn * (1 + bounce); }
  return best;
}

// só pergunta se o ponto (x, y) de raio r encosta no chão (sem empurrar)
function touches(track, x, y, r){
  const segs = track.near(x);
  for(let i = 0; i < segs.length; i++){
    const s = segs[i], ex = s.bx - s.ax, ey = s.by - s.ay;
    if(s.loop !== undefined && !track.segOn(s)) continue;
    if(s.soft) continue; // lado/baixo do deque: encostar a cabeça ali não é queda
    let k = ((x - s.ax) * ex + (y - s.ay) * ey) / (s.len * s.len);
    k = Math.max(0, Math.min(1, k));
    const dx = x - (s.ax + ex * k), dy = y - (s.ay + ey * k);
    if(dx * dx + dy * dy < r * r) return true;
  }
  return false;
}

// looping: a roda que corre perto da borda de dentro do aro fica apoiada na pista.
// Se a "força para fora" da curva (v²/raio) não vence a parte da gravidade que puxa
// para o centro (no topo, a gravidade inteira), a moto perde o impulso: o motor
// desliga e ela escorrega de volta pela rampa até a entrada (bike.loopSlip).
function rail(track, p, dt, bike){
  for(const L of track.loops){
    const dx = p.x - L.cx, dy = p.y - L.cy, d = Math.hypot(dx, dy);
    const rc = L.r - WR;
    const slipping = bike.loopSlip === L;
    if(d < rc - (slipping ? 110 : 18) || d > L.r + 4) continue; // longe da borda do aro
    if(L.phase === 0 ? dx < -2 : dx > 2) continue;      // metade do aro que não vale agora
    if(L.phase === 0 && dy > 0 && dx < L.r * .35) continue; // pé da subida: o chão já segura
    const ux = dx / d, uy = dy / d;                     // para fora (do centro para a pista)
    const vx = (p.x - p.px) / dt, vy = (p.y - p.py) / dt;
    const vr = vx * ux + vy * uy;
    // velocidade da moto inteira ao longo da pista (média das rodas: não pisca com a inclinação)
    const mx = ((bike.R.x - bike.R.px) + (bike.F.x - bike.F.px)) / 2 / dt, my = ((bike.R.y - bike.R.py) + (bike.F.y - bike.F.py)) / 2 / dt;
    const mr = mx * ux + my * uy, vt2 = mx * mx + my * my - mr * mr;
    if(uy < -.15 && vt2 / rc < G * -uy * .85) bike.slipT += dt / 2; // (duas rodas: meia conta cada)
    if(bike.slipT > .08) bike.loopSlip = L;                         // sem velocidade: escorrega de volta
    // encosta a roda na pista e tira a velocidade de "descolar"
    // (escorregando: a roda que soltou volta aos poucos para a pista)
    const k = slipping && d < rc - 18 ? .15 : 1;
    const nx = p.x + (L.cx + ux * rc - p.x) * k, ny = p.y + (L.cy + uy * rc - p.y) * k;
    p.x = nx; p.y = ny;
    p.px = p.x - (vx - vr * ux) * dt; p.py = p.y - (vy - vr * uy) * dt;
    // escorregando: a rampa empurra de leve de volta para a entrada (ou para a saída, se já passou do topo)
    if(slipping){ const dir = L.phase === 0 ? -1 : 1, a = 700 * dt * dt; p.x += dir * uy * a; p.y -= dir * ux * a; }
    return {x:-ux, y:-uy, mat:'loop'};
  }
  return null;
}

function link(a, b, L, k){
  const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1e-6;
  const f = (d - L) / d * k / (a.w + b.w);
  a.x += dx * f * a.w; a.y += dy * f * a.w;
  b.x -= dx * f * b.w; b.y -= dy * f * b.w;
}

Bike.prototype.step = function(dt){
  const {R, F, H, input, track} = this, dt2 = dt * dt;
  if(track.tick) track.tick(dt, this); // peças que se mexem (elevador, gangorra, ponte...)
  if(this.boosted) this.boosted = Math.max(0, this.boosted - dt);
  if(track.loops && track.loops.length){
    const c = this.center();
    if(!this.loopSlip) this.slipT = Math.max(0, this.slipT - dt * .5);
    track.updateLoops(c);
    // escorregou de volta: o motor só volta quando a moto já desceu a rampa e quase parou
    const L = this.loopSlip;
    if(L && ((c.x < L.x0 + 10 && this.speed(dt) > -60) || c.x > L.cx + L.r + 130)) this.loopSlip = null;
  }
  const ps = [R, F, H];
  for(const p of ps){
    const vx = (p.x - p.px) * .9996, vy = (p.y - p.py) * .9996;
    p.px = p.x; p.py = p.y;
    p.x += vx; p.y += vy + G * dt2;
  }
  const air = !this.gR && !this.gF;
  if(!this.crashed){
    // inclinar (setas para os lados): gira a moto em volta do meio
    // no aro, as rodas estão presas na pista: inclinar não gira a moto (não atrapalha a volta)
    const onLoop = (this.gR && this.gR.mat === 'loop') || (this.gF && this.gF.mat === 'loop') ||
      (!air && track.inLoop && track.inLoop(this.center()));
    // flip automático na bifurcação: com o acelerador segurado na decolagem,
    // a moto gira sozinha para frente (como se estivesse inclinando) até completar o mortal
    const leanEff = (this.autoFlip && air) ? 1 : input.lean;
    if(leanEff && !onLoop){
      const dx = F.x - R.x, dy = F.y - R.y;
      const dvx = (F.x - F.px) - (R.x - R.px), dvy = (F.y - F.py) - (R.y - R.py);
      const om = (dx * dvy - dy * dvx) / (dx * dx + dy * dy) / dt;
      // empinando no chão: para de girar quando a moto já está bem de pé em relação ao chão
      let capped = false;
      const gN = this.gR || this.gF;
      if(!air && gN){
        const gAng = Math.atan2(gN.x, -gN.y); // inclinação do chão sob a moto
        let rel = Math.atan2(dy, dx) - gAng;
        if(rel > Math.PI) rel -= Math.PI * 2; else if(rel < -Math.PI) rel += Math.PI * 2;
        // para trás empina até ~43°; para a frente abaixa o nariz só até ~20° (não bate a cabeça)
        capped = leanEff < 0 ? rel < -WHEELIE_MAX : rel > NOSE_MAX;
        // passou do ponto: empurra de volta, devagar
        if(capped && om * leanEff > -.5){
          const a = -leanEff * LEAN_GROUND * .8 * dt2, cx = (R.x + F.x + H.x) / 3, cy = (R.y + F.y + H.y) / 3;
          for(const p of ps){ const rx = p.x - cx, ry = p.y - cy; p.x -= ry * a; p.y += rx * a; }
        }
      }
      if(!capped && om * leanEff < (air ? OMEGA_AIR : OMEGA_GROUND)){
        const a = (air ? LEAN_AIR : LEAN_GROUND) * leanEff * dt2;
        const cx = (R.x + F.x + H.x) / 3, cy = (R.y + F.y + H.y) / 3;
        for(const p of ps){ const rx = p.x - cx, ry = p.y - cy; p.x -= ry * a; p.y += rx * a; }
      }
    }
    // ajuda contra virar de costas no chão (mesmo sem inclinar, a arrancada empina a moto):
    // passou de ~55° em pé em relação ao chão, o nariz é empurrado de volta para baixo
    if(!air && this.gR && !onLoop){
      const dx = F.x - R.x, dy = F.y - R.y;
      const gAng = Math.atan2(this.gR.x, -this.gR.y);
      let rel = Math.atan2(dy, dx) - gAng;
      if(rel > Math.PI) rel -= Math.PI * 2; else if(rel < -Math.PI) rel += Math.PI * 2;
      if(rel < -WHEELIE_MAX - .2 && rel > -2.6){
        const a = LEAN_GROUND * 1.2 * dt2, cx = (R.x + F.x + H.x) / 3, cy = (R.y + F.y + H.y) / 3;
        for(const p of ps){ const rx = p.x - cx, ry = p.y - cy; p.x -= ry * a; p.y += rx * a; }
      }
    }
    // no ar, sem inclinar: a moto se endireita devagar (ajuda as crianças a cair de rodas)
    // (pausado durante o flip automático, para o nivelamento não brigar com o giro)
    else if(air && this.airT > .15 && !this.autoFlip){
      const dx = F.x - R.x, dy = F.y - R.y;
      const dvx = (F.x - F.px) - (R.x - R.px), dvy = (F.y - F.py) - (R.y - R.py);
      const om = (dx * dvy - dy * dvx) / (dx * dx + dy * dy) / dt;
      let want = -this.ang * 2.2 - om * .9; // gira de volta para "reto", sem balançar
      if(Math.abs(this.ang) > 2.2) want = 0;  // de cabeça para baixo: deixa a criança girar
      const a = Math.max(-4, Math.min(4, want)) * dt2;
      const cx = (R.x + F.x + H.x) / 3, cy = (R.y + F.y + H.y) / 3;
      for(const p of ps){ const rx = p.x - cx, ry = p.y - cy; p.x -= ry * a; p.y += rx * a; }
    }
    // acelerar e frear: só com a roda no chão
    const wheel = (p, n, drive) => {
      const tx = -n.y, ty = n.x;
      const vt = ((p.x - p.px) * tx + (p.y - p.py) * ty) / dt;
      let dv = 0;
      const boost = drive && !input.brake && track.boosts.length && track.boosts.some(B => p.x > B.x0 && p.x < B.x1); // freando, o impulso não pega
      if(boost){
        dv = vt < BOOST_V ? BOOST_ACC * dt : 0; // impulsionador: empurra até a velocidade de impulso
        if(!this.boosted) this.events.push({type:'boost'});
        this.boosted = .6;
      } else if(this.loopSlip && n.mat !== 'loop'){
        dv = -vt * 4 * dt; // desceu a rampa do looping: perde o impulso e para na entrada
      } else if(input.brake){
        if(vt > 25) dv = -Math.min(vt, BRAKE * dt);
        else if(drive && vt > -REV) dv = -900 * dt; // parada: anda de ré devagar
      } else if(drive && input.gas && vt < VMAX && !this.loopSlip){
        dv = (n.mat === 'loop' ? LOOP_ACC * track.loopDrive : accelAt(vt)) * dt; // no aro o motor empurra menos: precisa chegar embalado
      } else if(!input.gas){
        dv = -vt * .35 * dt; // solta devagar
      }
      p.x += tx * dv * dt; p.y += ty * dv * dt;
    };
    if(this.gR) wheel(R, this.gR, true);
    if(this.gF && (input.brake || this.loopSlip)) wheel(F, this.gF, false);
  }
  // varetas + chão (duas rodadas)
  let gR = null, gF = null, hit = null;
  for(let it = 0; it < 2; it++){
    for(let j = 0; j < 3; j++){
      link(R, F, this.L[0], 1);
      link(R, H, this.L[1], .45);
      link(F, H, this.L[2], .45);
    }
    gR = collide(track, R, WR, .08) || gR;
    gF = collide(track, F, WR, .08) || gF;
    if(track.loops && track.loops.length && !this.crashed){ gR = rail(track, R, dt, this) || gR; gF = rail(track, F, dt, this) || gF; }
    const h = collide(track, H, HR, .2);
    if(h && !this.loopSlip && !(h.seg && h.seg.soft)) hit = h; // o corpo encostar no lado/baixo do deque não é queda // escorregando no looping o corpo pode encostar: sem tombo
  }
  // o corpo não pode passar para o outro lado da moto (sem isso, um tombo vira "mola")
  const ang = Math.atan2(F.y - R.y, F.x - R.x);
  const hl = -(H.x - R.x) * Math.sin(ang) + (H.y - R.y) * Math.cos(ang);
  this.comp = hl - HY;
  const wasAir = !this.gR && !this.gF;
  this.gR = gR; this.gF = gF;
  // giro no ar (mortal)
  let da = ang - this.ang;
  if(da > Math.PI) da -= Math.PI * 2; else if(da < -Math.PI) da += Math.PI * 2;
  this.ang = ang;
  const onGround = gR || gF;
  if(!onGround){
    this.airT += dt; this.airRot += da;
    if(this.autoFlip){
      this.autoFlipRot += da;
      if(Math.abs(this.autoFlipRot) >= Math.PI * 2) this.autoFlip = false; // mortal completo: solta o giro e deixa nivelar para o pouso
    }
  }
  else {
    if(wasAir && this.airT > .3) this.events.push({type:'land', air:this.airT});
    if(wasAir && Math.abs(this.airRot) > Math.PI * 1.5 && !this.crashed && !hit) this.events.push({type:'flip', dir:Math.sign(this.airRot), n:Math.round(Math.abs(this.airRot) / (Math.PI * 2))}); // mortal só vale com pouso limpo: se a cabeça bateu no chão no mesmo pouso, não conta — limiar afrouxado (270° em vez de 306°) p/ criança conseguir
    this.airT = 0; this.airRot = 0; this.autoFlip = false; this.autoFlipRot = 0;
  }
  // decolagem da rampa da bifurcação COM o acelerador segurado: liga o flip automático.
  // Sem acelerar (ou freando, ou devagar), não liga — a moto segue a física normal e cai no chão.
  // Vale não tem flip automático: só a bifurcação (f.kind é 'vale' no vale).
  if(!onGround && !wasAir && !this.crashed && !this.loopSlip && input.gas && !input.brake && this.speed(dt) > 500){
    const c = this.center();
    for(const f of track.forks){
      if(f.kind) continue;
      if(c.x > f.lip - 80 && c.x < f.lip + 160){ this.autoFlip = true; this.autoFlipRot = 0; break; }
    }
  }
  // rodas girando
  const sp = (this.speed(dt)) / WR * dt;
  this.spinR += gR ? sp : (input.gas && !this.crashed ? .35 : sp * .99);
  this.spinF += gF ? sp : sp * .99;
  // caiu de cabeça ou na água
  const hx = R.x + Math.cos(ang) * HEAD[0] - Math.sin(ang) * HEAD[1];
  const hy = R.y + Math.sin(ang) * HEAD[0] + Math.cos(ang) * HEAD[1];
  if(!this.crashed && !this.loopSlip && touches(track, hx, hy, HEAD_R)) hit = true; // escorregando no looping: sem tombo
  if(!this.crashed && (hit || (R.y > track.waterY + 6 && F.y > track.waterY - 30))){
    this.crashed = true; this.autoFlip = false;
    this.events.push({type:'crash', water:!hit});
  }
};

return {Bike, WR, WB, HX, HY, G};
})();
