// ============================================================
// Mercadinho do Macaco — desenhos (tudo feito no código, visão isométrica 2.5D)
// Chico, o macaquinho dono do mercado, os clientes bichinhos, as plantações,
// prateleiras, máquinas e os ícones dos produtos.
// ============================================================
const ART = (function(){
const HW = 32, HH = 16;           // meia largura / meia altura do quadradinho na tela
const OUT = '#3A2414';            // contorno de desenho animado
const P = (x, y, z = 0) => [(x - y) * HW, (x + y) * HH - z];

// ---------- formas básicas ----------
function poly(c, pts, fill, stroke, lw){
  c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
  for(let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath();
  if(fill){ c.fillStyle = fill; c.fill(); }
  if(stroke){ c.strokeStyle = stroke; c.lineWidth = lw || 2; c.lineJoin = 'round'; c.stroke(); }
}
function ell(c, x, y, rx, ry, fill, stroke, lw){
  c.beginPath(); c.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), 0, 0, Math.PI * 2);
  if(fill){ c.fillStyle = fill; c.fill(); }
  if(stroke){ c.strokeStyle = stroke; c.lineWidth = lw || 2; c.stroke(); }
}
function rr(c, x, y, w, h, r, fill, stroke, lw){
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  if(fill){ c.fillStyle = fill; c.fill(); }
  if(stroke){ c.strokeStyle = stroke; c.lineWidth = lw || 2; c.stroke(); }
}
// losango do chão
function tile(c, x, y, fill, stroke){
  poly(c, [P(x, y), P(x + 1, y), P(x + 1, y + 1), P(x, y + 1)], fill, stroke, 1);
}
// caixa isométrica: retângulo [x, x+w] x [y, y+d], altura h (em px), começando na altura z
function box(c, x, y, w, d, h, top, left, right, z = 0, stroke = OUT){
  const a = P(x, y + d, z), b = P(x + w, y + d, z), e = P(x + w, y, z);
  const at = P(x, y + d, z + h), bt = P(x + w, y + d, z + h), et = P(x + w, y, z + h), ft = P(x, y, z + h);
  poly(c, [a, b, bt, at], left, stroke, 2);      // frente esquerda
  poly(c, [b, e, et, bt], right, stroke, 2);     // frente direita
  poly(c, [ft, et, bt, at], top, stroke, 2);     // tampa
}
function shade(hex, k){ // clareia (k > 0) ou escurece (k < 0)
  const n = parseInt(hex.slice(1), 16);
  let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const f = v => Math.max(0, Math.min(255, Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k))));
  return '#' + ((1 << 24) + (f(r) << 16) + (f(g) << 8) + f(b)).toString(16).slice(1);
}
function shadow(c, x, y, rx, ry, a = .22){ ell(c, x, y, rx, ry, `rgba(30,40,20,${a})`); }

// ---------- ícones dos produtos (desenhados uma vez num quadro de 64 px) ----------
const ICON_DRAW = {
  banana(c){
    for(const [dy, rot] of [[-9, -.18], [0, 0], [9, .18]]){
      c.save(); c.translate(33, 30 + dy); c.rotate(rot);
      c.beginPath(); c.moveTo(-22, -5); c.quadraticCurveTo(0, 30, 23, -7); c.quadraticCurveTo(0, 12, -22, -5); c.closePath();
      c.fillStyle = '#FFD93B'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 2.5; c.stroke();
      c.beginPath(); c.moveTo(-14, 1); c.quadraticCurveTo(0, 16, 15, -1); c.strokeStyle = '#F2B705'; c.lineWidth = 2; c.stroke();
      ell(c, 23, -7, 2, 2, '#5A3A22');
      c.restore();
    }
    rr(c, 6, 18, 9, 11, 3, '#7A9A2E', OUT, 2.5);
  },
  milho(c){
    c.save(); c.translate(32, 32); c.rotate(.5);
    ell(c, 0, 0, 10, 22, '#FFC928', OUT, 3);
    c.fillStyle = '#E8A800';
    for(let i = -16; i <= 16; i += 6) for(let j = -5; j <= 5; j += 5) ell(c, j, i, 2, 2.2, '#E8A800');
    c.beginPath(); c.moveTo(-4, 20); c.quadraticCurveTo(-18, 6, -10, -14); c.quadraticCurveTo(-8, 4, 0, 22); c.closePath();
    c.fillStyle = '#5DBB3A'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 2.5; c.stroke();
    c.beginPath(); c.moveTo(4, 20); c.quadraticCurveTo(18, 6, 10, -14); c.quadraticCurveTo(8, 4, 0, 22); c.closePath();
    c.fillStyle = '#4AA52C'; c.fill(); c.stroke();
    c.restore();
  },
  maca(c){
    c.beginPath(); c.moveTo(32, 18); c.bezierCurveTo(10, 6, 6, 38, 20, 50); c.bezierCurveTo(26, 56, 30, 54, 32, 52);
    c.bezierCurveTo(34, 54, 38, 56, 44, 50); c.bezierCurveTo(58, 38, 54, 6, 32, 18);
    c.fillStyle = '#EF3B36'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 3; c.stroke();
    ell(c, 24, 28, 4, 6, 'rgba(255,255,255,.55)');
    c.beginPath(); c.moveTo(32, 18); c.lineTo(34, 8); c.stroke();
    c.beginPath(); c.ellipse(41, 11, 7, 3.5, -.5, 0, 7); c.fillStyle = '#4CB33A'; c.fill(); c.stroke();
  },
  ovo(c){
    for(const [x, y, s] of [[22, 36, 1], [40, 34, 1], [31, 26, 1.05]]){
      ell(c, x, y, 10 * s, 13 * s, '#FFF8EC', OUT, 3);
      ell(c, x - 3, y - 4, 3, 4, 'rgba(255,255,255,.9)');
    }
  },
  morango(c){
    c.beginPath(); c.moveTo(32, 54); c.bezierCurveTo(12, 40, 12, 16, 32, 18); c.bezierCurveTo(52, 16, 52, 40, 32, 54);
    c.fillStyle = '#F2334E'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 3; c.stroke();
    c.fillStyle = '#FFE58A';
    for(const [x, y] of [[26, 28], [36, 27], [31, 36], [24, 40], [39, 38], [32, 46]]) ell(c, x, y, 1.6, 2.2, '#FFE58A');
    c.beginPath(); for(let i = 0; i < 5; i++){ const a = Math.PI + i * Math.PI / 4; c.lineTo(32 + Math.cos(a) * 12, 18 + Math.sin(a) * 6 - 2); c.lineTo(32 + Math.cos(a + .4) * 4, 17); }
    c.closePath(); c.fillStyle = '#43B02A'; c.fill(); c.lineWidth = 2.5; c.stroke();
  },
  leite(c){
    poly(c, [[22, 22], [42, 22], [44, 30], [44, 54], [20, 54], [20, 30]], '#FFFFFF', OUT, 3);
    rr(c, 25, 10, 14, 13, 3, '#2F7DE1', OUT, 3);
    rr(c, 20, 34, 24, 12, 2, '#7CC2FF');
    ell(c, 32, 40, 5, 3.5, '#fff');
  },
  pipoca(c){
    poly(c, [[16, 28], [48, 28], [43, 56], [21, 56]], '#fff', OUT, 3);
    c.save(); c.beginPath(); c.moveTo(16, 28); c.lineTo(48, 28); c.lineTo(43, 56); c.lineTo(21, 56); c.closePath(); c.clip();
    c.fillStyle = '#EF3B36'; for(let x = 14; x < 50; x += 10) c.fillRect(x, 26, 5, 32);
    c.restore(); poly(c, [[16, 28], [48, 28], [43, 56], [21, 56]], null, OUT, 3);
    for(const [x, y, r] of [[20, 24, 7], [30, 20, 8], [41, 23, 7], [25, 14, 6], [36, 12, 6]]) ell(c, x, y, r, r * .9, '#FFF6D8', OUT, 2.5);
  },
  suco(c){
    poly(c, [[20, 18], [44, 18], [41, 54], [23, 54]], 'rgba(255,255,255,.85)', OUT, 3);
    poly(c, [[21.5, 28], [42.5, 28], [41, 52], [23, 52]], '#FF9F1C');
    poly(c, [[20, 18], [44, 18], [41, 54], [23, 54]], null, OUT, 3);
    c.lineWidth = 3; c.strokeStyle = '#E8343F'; c.beginPath(); c.moveTo(36, 26); c.lineTo(42, 6); c.stroke();
    ell(c, 21, 20, 7, 7, '#FFCB3B', OUT, 2.5);
  },
  iogurte(c){
    poly(c, [[18, 24], [46, 24], [42, 54], [22, 54]], '#FFF1F7', OUT, 3);
    rr(c, 15, 18, 34, 8, 3, '#F472B6', OUT, 3);
    ell(c, 32, 40, 7, 6, '#F2334E'); ell(c, 30, 38, 2, 2, '#FFE58A');
  },
  trigo(c){
    c.strokeStyle = OUT; c.lineWidth = 2.5;
    for(const dx of [-8, 0, 8]){
      c.beginPath(); c.moveTo(32 + dx * .4, 58); c.lineTo(32 + dx, 22); c.strokeStyle = '#B7892C'; c.lineWidth = 3; c.stroke();
      for(let i = 0; i < 4; i++){ ell(c, 32 + dx - 3, 14 + i * 6, 3.5, 4.5, '#F2C14E', OUT, 1.8); ell(c, 32 + dx + 3, 14 + i * 6 + 3, 3.5, 4.5, '#F2C14E', OUT, 1.8); }
    }
    rr(c, 22, 40, 20, 6, 2, '#C2410C', OUT, 2);
  },
  farinha(c){
    c.beginPath(); c.moveTo(18, 22); c.quadraticCurveTo(32, 14, 46, 22); c.lineTo(50, 54); c.quadraticCurveTo(32, 60, 14, 54); c.closePath();
    c.fillStyle = '#F5EBDD'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 3; c.stroke();
    rr(c, 22, 32, 20, 14, 3, '#E9B949', OUT, 2);
    c.fillStyle = OUT; c.font = '800 11px Nunito, sans-serif'; c.textAlign = 'center'; c.fillText('F', 32, 43);
  },
  cafegrao(c){
    for(const [x, y, a] of [[24, 28, -.5], [40, 26, .4], [31, 42, .1]]){
      c.save(); c.translate(x, y); c.rotate(a);
      ell(c, 0, 0, 9, 12, '#7A4520', OUT, 3);
      c.beginPath(); c.moveTo(0, -10); c.quadraticCurveTo(-4, 0, 0, 10); c.strokeStyle = '#4A2710'; c.lineWidth = 2.5; c.stroke();
      c.restore();
    }
  },
  cafe(c){
    rr(c, 16, 24, 28, 28, 7, '#FFFFFF', OUT, 3);
    ell(c, 30, 26, 13, 4, '#6B3A1B', OUT, 2);
    c.beginPath(); c.arc(46, 37, 7, -1.4, 1.4); c.strokeStyle = OUT; c.lineWidth = 4; c.stroke();
    c.strokeStyle = 'rgba(120,120,120,.6)'; c.lineWidth = 3;
    for(const x of [24, 34]){ c.beginPath(); c.moveTo(x, 18); c.quadraticCurveTo(x - 5, 12, x, 6); c.stroke(); }
  },
  chocolate(c){
    c.save(); c.translate(32, 33); c.rotate(-.25);
    rr(c, -16, -20, 32, 40, 4, '#6B3A1B', OUT, 3);
    c.fillStyle = '#8A4E27'; for(let i = 0; i < 2; i++) for(let j = 0; j < 3; j++) rr(c, -13 + i * 14, -17 + j * 13, 11, 10, 2, '#8A4E27');
    rr(c, -17, 4, 34, 18, 3, '#E8343F', OUT, 3);
    c.restore();
  },
  uva(c){
    c.beginPath(); c.moveTo(32, 16); c.lineTo(34, 6); c.strokeStyle = '#7A4A2A'; c.lineWidth = 3.5; c.stroke();
    c.beginPath(); c.ellipse(42, 12, 9, 5, -.4, 0, 7); c.fillStyle = '#4CB33A'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 2.5; c.stroke();
    for(const [x, y] of [[22, 22], [32, 20], [42, 22], [27, 31], [37, 31], [22, 40], [32, 40], [42, 40], [27, 49], [37, 49], [32, 57]]) if(y < 58) ell(c, x, y - 2, 6.2, 6.2, '#7C3AED', OUT, 2.2);
    for(const [x, y] of [[20, 19], [30, 17], [25, 28], [20, 37]]) ell(c, x, y, 1.8, 1.8, 'rgba(255,255,255,.6)');
  },
  geleia(c){
    rr(c, 17, 22, 30, 32, 7, 'rgba(255,255,255,.9)', OUT, 3);
    rr(c, 19.5, 30, 25, 21.5, 5, '#8B2FC9');
    rr(c, 17, 22, 30, 32, 7, null, OUT, 3);
    rr(c, 14, 12, 36, 11, 3, '#fff', OUT, 3);
    c.fillStyle = '#E8343F'; for(let i = 0; i < 4; i++) c.fillRect(16 + i * 9, 14, 4.5, 7);
    rr(c, 23, 34, 18, 11, 3, '#FFF8EC', OUT, 1.8);
    ell(c, 32, 39.5, 3.4, 3.4, '#7C3AED');
  },
  bombom(c){
    for(const [x, y, col] of [[22, 34, '#7A4520'], [42, 34, '#F472B6'], [32, 22, '#A0522D']]){
      ell(c, x, y, 11, 10, col, OUT, 3); ell(c, x - 3, y - 3, 3, 2, 'rgba(255,255,255,.5)');
      poly(c, [[x - 11, y], [x - 19, y - 6], [x - 19, y + 6]], '#FFD23F', OUT, 2); poly(c, [[x + 11, y], [x + 19, y - 6], [x + 19, y + 6]], '#FFD23F', OUT, 2);
    }
  },
  // reserva até chegarem os ícones desenhados (p-mel, p-peixe)
  mel(c){
    rr(c, 16, 24, 32, 30, 9, '#F2A900', OUT, 3); rr(c, 19, 30, 26, 20, 6, '#FFC93C');
    rr(c, 13, 14, 38, 12, 4, '#E8343F', OUT, 3); c.fillStyle = '#fff'; for(let i = 0; i < 4; i++) c.fillRect(16 + i * 9, 16, 4, 8);
    ell(c, 24, 36, 3, 5, 'rgba(255,255,255,.55)');
  },
  peixe(c){
    c.beginPath(); c.ellipse(30, 34, 20, 11, 0, 0, 7); c.fillStyle = '#4FA3E0'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 3; c.stroke();
    poly(c, [[48, 34], [58, 24], [58, 44]], '#2F7DE1', OUT, 3);
    ell(c, 30, 38, 14, 5, '#BFE3FF'); ell(c, 18, 31, 3, 3, '#fff', OUT, 1.5); ell(c, 18, 31, 1.3, 1.3, OUT);
  },
  // reserva até chegarem os ícones desenhados (p-pao, p-queijo)
  pao(c){
    c.beginPath(); c.ellipse(32, 36, 24, 13, -.25, 0, 7); c.fillStyle = '#E0A050'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 3; c.stroke();
    ell(c, 30, 32, 17, 6, '#F2C27A');
    c.strokeStyle = '#B9752F'; c.lineWidth = 2.5; for(const dx of [-10, 0, 10]){ c.beginPath(); c.moveTo(32 + dx - 4, 34 - dx * .25 + 3); c.lineTo(32 + dx + 4, 34 - dx * .25 - 4); c.stroke(); }
  },
  queijo(c){
    poly(c, [[10, 42], [52, 28], [54, 44], [12, 54]], '#F5B82E', OUT, 3);
    poly(c, [[10, 42], [52, 28], [40, 20]], '#FFD95A', OUT, 3);
    for(const [x, y, r] of [[24, 45, 3], [38, 41, 4], [46, 46, 2.5], [33, 30, 2.5]]) ell(c, x, y, r, r * .8, '#D99A16');
  },
  dinheiro(c){
    for(let i = 0; i < 3; i++){
      rr(c, 12, 34 - i * 7, 40, 16, 3, i === 2 ? '#6BD35A' : '#4DB33D', OUT, 2.5);
      ell(c, 32, 42 - i * 7, 5, 5, '#2E8B2E');
    }
  },
};
const iconCache = {};
function icon(type){
  if(iconCache[type]) return iconCache[type];
  const cv = document.createElement('canvas'); cv.width = cv.height = 96;
  const c = cv.getContext('2d'); c.lineJoin = 'round';
  const pr = MM.ART && MM.ART.prod[type], N = MM.ART ? MM.ART.prodN : 96;
  if(pr && SPR.pok) c.drawImage(SPR.prod, pr[0], pr[1], N, N, 0, 0, 96, 96);   // desenho novo (produtos.webp)
  else { c.scale(1.5, 1.5); (ICON_DRAW[type] || ICON_DRAW.dinheiro)(c); }
  // enquanto a imagem dos produtos não chega, o desenho feito no código não fica guardado
  if(SPR.pok || !pr) iconCache[type] = cv;
  return cv;
}
const urlCache = {};
function iconURL(type){ if(urlCache[type]) return urlCache[type]; const u = icon(type).toDataURL(); if(iconCache[type]) urlCache[type] = u; return u; }
function item(c, type, x, y, s = 20){ c.drawImage(icon(type), x - s / 2, y - s / 2, s, s); }

// ---------- acessórios do Chico (desenho do ícone e no personagem) ----------
// accessory(c, id, x, y, s, part): part 'back' = atrás do corpo, 'front' = na frente; sem part = ícone
function accessory(c, id, x, y, s, part){
  c.save(); c.translate(x, y); c.scale(s, s); c.lineJoin = 'round';
  const icon = !part;
  if(id === 'bone' && icon){
    c.beginPath(); c.arc(0, 4, 12, Math.PI, 0); c.closePath(); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 2; c.stroke();
    c.beginPath(); c.arc(-3, 4, 9, Math.PI, Math.PI * 1.6); c.lineTo(-3, 4); c.fillStyle = '#22A447'; c.fill();
    c.beginPath(); c.ellipse(10, 4, 10, 3.2, 0, 0, 7); c.fillStyle = '#178A38'; c.fill(); c.stroke();
  }else if(id === 'oculos' && (icon || part === 'front')){
    for(const k of [-1, 1]) rr(c, k * 9 - 7, -5, 14, 10, 4, '#1F2937', OUT, 1.5);
    c.strokeStyle = '#1F2937'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(-2, -2); c.lineTo(2, -2); c.stroke();
    c.fillStyle = 'rgba(255,255,255,.6)'; c.fillRect(-14, -3, 4, 2); c.fillRect(4, -3, 4, 2);
  }else if(id === 'coroa' && (icon || part === 'front')){
    poly(c, [[-12, 6], [-13, -8], [-6, -1], [0, -11], [6, -1], [13, -8], [12, 6]], '#FFD23F', OUT, 2);
    ell(c, 0, 1, 2.5, 2.5, '#E8343F'); ell(c, -7, 2, 2, 2, '#2F7DE1'); ell(c, 7, 2, 2, 2, '#22A447');
  }else if(id === 'flor' && (icon || part === 'front')){
    for(let i = 0; i < 5; i++){ const a = i * Math.PI * 2 / 5; ell(c, Math.cos(a) * 6, Math.sin(a) * 6, 4.5, 4.5, '#F472B6', OUT, 1.5); }
    ell(c, 0, 0, 3.5, 3.5, '#FFD23F', OUT, 1.5);
  }else if(id === 'capa' && (icon || part === 'back')){
    poly(c, icon ? [[-8, -12], [8, -12], [15, 12], [0, 15], [-15, 12]] : [[-9, 0], [9, 0], [20, 34], [0, 38], [-20, 34]], '#DC2626', OUT, 2);
    if(icon){ ell(c, 0, -12, 8, 2.5, '#991B1B'); }
  }else if(id === 'estrela' && (icon || part === 'front')){
    const pts = []; for(let i = 0; i < 10; i++){ const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 5 : 12; pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
    poly(c, pts, '#FFD23F', OUT, 2);
  }else if(id === 'gravata' && (icon || part === 'front')){
    poly(c, [[0, 0], [-11, -7], [-11, 7]], '#E8343F', OUT, 2); poly(c, [[0, 0], [11, -7], [11, 7]], '#E8343F', OUT, 2); ell(c, 0, 0, 3, 3, '#B91C1C', OUT, 1.5);
  }else if(id === 'fazendeiro' && (icon || part === 'front')){
    ell(c, 0, 4, 19, 5.5, '#F2C14E', OUT, 2);
    c.beginPath(); c.moveTo(-10, 4); c.quadraticCurveTo(-10, -10, 0, -10); c.quadraticCurveTo(10, -10, 10, 4); c.closePath(); c.fillStyle = '#F7D37A'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 2; c.stroke();
    rr(c, -10, -1, 20, 4, 1.5, '#22A447', OUT, 1.2);
    c.strokeStyle = 'rgba(150,100,30,.5)'; c.lineWidth = 1; for(const x of [-13, -6, 6, 13]){ c.beginPath(); c.moveTo(x, 2); c.lineTo(x * 1.15, 7); c.stroke(); }
  }else if(id === 'laco' && (icon || part === 'front')){
    c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-6, -12, -16, -8, -13, 2); c.bezierCurveTo(-11, 9, -4, 6, 0, 0); c.fillStyle = '#F472B6'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 2; c.stroke();
    c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(6, -12, 16, -8, 13, 2); c.bezierCurveTo(11, 9, 4, 6, 0, 0); c.fill(); c.stroke();
    poly(c, [[-2, 2], [-6, 12], [-2, 10]], '#EC4899', OUT, 1.5); poly(c, [[2, 2], [6, 12], [2, 10]], '#EC4899', OUT, 1.5);
    ell(c, 0, 0, 3.5, 3.5, '#DB2777', OUT, 1.5);
  }else if(id === 'mochila' && (icon || part === 'back')){
    rr(c, -11, -13, 22, 26, 7, '#FFC928', OUT, 2);
    rr(c, -8, 1, 16, 9, 3, '#F59E0B', OUT, 1.5);
    rr(c, -7, -16, 14, 6, 3, null, OUT, 2);
    ell(c, 0, -6, 2, 2, '#fff', OUT, 1);
  }else if(id === 'coracao' && (icon || part === 'front')){
    for(const k of [-1, 1]){
      c.save(); c.translate(k * 9, 0);
      c.beginPath(); c.moveTo(0, 6); c.bezierCurveTo(-10, -1, -7, -9, 0, -4); c.bezierCurveTo(7, -9, 10, -1, 0, 6); c.closePath();
      c.fillStyle = '#FF5C93'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.6; c.stroke();
      ell(c, -3, -3, 1.6, 1.2, 'rgba(255,255,255,.75)');
      c.restore();
    }
    c.strokeStyle = OUT; c.lineWidth = 2; c.beginPath(); c.moveTo(-2, -1); c.lineTo(2, -1); c.stroke();
  }
  c.restore();
}
// ícone do acessório (menu e festa): o desenho novo cabe num quadrado de 30*s px
// "Sem acessório" (id bone) mostra o rosto do Tio Tatá
function hat(c, id, x, y, s){
  const A = MM.ART, box = 30 * s;
  if(A && SPR.ok){
    if(id === 'bone'){ const f = A.cast.macaco.f.pf, h = f[3] * .42, k = Math.min(box / f[2], box / h); c.drawImage(SPR.img, f[0], f[1], f[2], h, x - f[2] * k / 2, y - h * k / 2, f[2] * k, h * k); return; }
    const r = A.ico[id];
    if(r){ const k = Math.min(box / r[2], box / r[3]); c.drawImage(SPR.img, r[0], r[1], r[2], r[3], x - r[2] * k / 2, y - r[3] * k / 2, r[2] * k, r[3] * k); return; }
  }
  accessory(c, id, x, y, s * 1.1);
}

// ---------- personagens do elenco (imagens do atlas elenco.webp, animadas aqui) ----------
// Cada personagem tem poses: parado e passo, de frente e de costas (a caminhada alterna passo ↔ parado).
// Tio Tatá (id "macaco") tem ainda carregando, colhendo, abastecendo e comemorando;
// a equipe tem a pose de trabalho; os clientes, feliz e bravo.
// As poses de frente olham para baixo e a direita; as de costas, para cima e a esquerda. O resto espelha.
const SPR = {img:null, ok:false, prod:null, pok:false};
function loadSprites(src, done){
  const im = new Image(); im.decoding = 'async';
  im.onload = () => { SPR.ok = true; if(done) done(); };
  im.src = src; SPR.img = im;
  // produtos: ao chegar, os ícones são refeitos com o desenho novo
  const pr = new Image(); pr.decoding = 'async';
  pr.onload = () => { SPR.pok = true; for(const k in iconCache) delete iconCache[k]; for(const k in urlCache) delete urlCache[k]; };
  pr.src = src.replace(/elenco\.webp.*$/, 'produtos.webp' + (src.match(/\?.*$/) || [''])[0]); SPR.prod = pr;
}
const castOf = id => MM.ART && MM.ART.cast[id];
// largura do corpo na tela, para uma altura H
function bodyW(id, H){ const C = castOf(id); return C ? C.bw * H / C.bh : H * .5; }
// onde fica a pilha de produtos: o Tio Tatá leva acima da cabeça; a equipe, na frente do peito
function stackBase(id, x, y, H, dir){
  if(id === 'macaco') return [x + dir * H * .02, y - H * 1.02];
  return [x + dir * bodyW(id, H) * .38, y - H * .3];
}
function pickPose(id, C, o, moving, ph, loaded){
  const back = o.back && !o.sleep, mode = o.mode || 'idle';
  if(id === 'macaco'){
    if(mode === 'cheer' || mode === 'harvest' || mode === 'stock') return mode;
    if(loaded && !back) return 'carry';
  }else{
    if((o.mood === 'happy' || mode === 'cheer') && C.f.happy) return 'happy';
    if(o.mood === 'sad' && C.f.sad) return 'sad';
    if((mode === 'harvest' || mode === 'stock' || mode === 'cash') && C.f.work) return 'work';
  }
  if(moving && Math.sin(ph) > 0) return back ? 'ac' : 'af';
  return back ? 'pc' : 'pf';
}
// o: {t, dir, mode, back, mood, carry, h (altura na tela), sleep, seed, acc (acessório), basket,
//     sway (balanço da pilha, px), squash (0..1 amassadinho ao pegar/largar), turn (0..1 virando), hide (itens ainda voando)}
function sprite(c, id, x, y, o){
  const C = castOf(id);
  if(!C || !SPR.ok) return false;
  const t = o.t || 0, mode = o.mode || 'idle', dir = o.dir || 1, H = o.h || 60, w = bodyW(id, H), sd = o.seed || 0;
  const moving = mode === 'walk' || mode === 'run';
  const loaded = o.carry && o.carry.length > 0;
  const ph = t * (mode === 'run' ? 15 : 10.5) + sd;
  const pose = pickPose(id, C, o, moving, ph, loaded), f = C.f[pose] || C.f.pf;
  const back = pose === 'pc' || pose === 'ac';
  let bob = 0, rot = 0, sx = 1, sy = 1, lean = 0;
  if(o.sleep){ sy = .96; rot = .12; }
  else if(moving){
    // passinho: sobe e desce duas vezes por ciclo, amassa ao pisar
    const step = Math.abs(Math.sin(ph));
    bob = -step * H * (loaded ? .04 : .06);
    rot = Math.sin(ph) * (mode === 'run' ? .04 : .05);
    const contact = Math.pow(1 - step, 3);
    sy = 1 - contact * .05 + step * .02; sx = 1 + contact * .04;
    lean = mode === 'run' ? .08 : 0;
  }else if(pose === 'cheer' || pose === 'happy'){
    // pulo de alegria: agacha, sobe esticado, cai amassando
    const k = (t * 1.6) % 1, up = Math.max(0, Math.sin(k * Math.PI * 2));
    bob = -up * H * (pose === 'happy' ? .1 : .18); sy = 1 + up * .06 - (k > .5 ? Math.sin((k - .5) * Math.PI * 2) * .08 : 0); sx = 2 - sy;
  }
  else if(mode === 'harvest'){ const k = Math.abs(Math.sin(t * 11)); sy = 1 + k * .04; bob = -k * 2; }
  else if(mode === 'stock'){ const k = Math.abs(Math.sin(t * 12)); sx = 1 + k * .03; lean = k * .04; }
  else if(mode === 'cash'){ const j = Math.abs(Math.sin(t * 10)); bob = -j * 3; rot = Math.sin(t * 10) * .03; }
  else if(pose === 'sad'){ rot = Math.sin(t * 9) * .025; }
  else { sy = 1 + Math.sin(t * 2.4 + sd) * .018; sx = 2 - sy; }
  if(o.squash > 0){ sy *= 1 - o.squash * .14; sx *= 1 + o.squash * .1; }
  if(o.turn > 0) sx *= 1 - Math.sin(o.turn * Math.PI) * .35;
  shadow(c, x, y, Math.max(11, w * .42) * (1 + bob / H), Math.max(4.5, w * .16) * (1 + bob / H));
  const k = H / C.bh, img = SPR.img;
  // de costas o desenho olha para a esquerda: espelha ao contrário
  const fl = back ? -dir : dir;
  c.save(); c.translate(x, y + bob); c.rotate((rot + lean) * dir); c.scale(fl * sx, sy);
  // acessório do Tio Tatá (âncoras da cabeça "h" e do corpo "b" em cada pose)
  const A = id === 'macaco' && o.acc && o.acc !== 'bone' && MM.ART.acc ? MM.ART.acc : null;
  const an = A && C.anch && C.anch[pose];
  const drawAcc = (key, mirror) => {
    const a = A[key]; if(!a || !an) return;
    const off = a[6] === 'face' || a[6] === 'head' || a[6] === 'top' ? an.h : an.b;
    let ax = a[4] + off[0], ay = a[5] + off[1];
    if(mirror) ax = -ax - a[2];
    if(key === 'estrela'){ ay += Math.sin(t * 3) * 6; }
    c.drawImage(img, a[0], a[1], a[2], a[3], ax * k, ay * k, a[2] * k, a[3] * k);
  };
  if(an && o.acc === 'capa' && !back) drawAcc('capa');
  c.drawImage(img, f[0], f[1], f[2], f[3], f[4] * k, f[5] * k, f[2] * k, f[3] * k);
  if(an){
    const g = o.acc;
    if(g === 'capa' && back) drawAcc('capa');
    else if(g === 'mochila') drawAcc(back ? 'mochila' : 'alcas');
    else if((g === 'oculos' || g === 'coracao' || g === 'flor' || g === 'gravata') && !back) drawAcc(g);
    else if(g === 'laco') drawAcc('laco', back);
    else if(g === 'estrela') drawAcc('estrela');
  }
  // produtos dentro da cestinha (os clientes já são desenhados com a cesta vazia)
  // o Tio Tatá como cliente não tem cestinha no desenho: uma cestinha de palha na mão
  if(o.basket && !C.bk && !back){
    const bx = -C.bw * .34, by = -C.bh * .4;
    rr(c, (bx - 30) * k, (by - 6) * k, 60 * k, 34 * k, 10 * k, '#D6A15A', OUT, 2);
    c.strokeStyle = OUT; c.lineWidth = 2; c.beginPath(); c.arc(bx * k, (by - 6) * k, 24 * k, Math.PI, 0); c.stroke();
  }
  if(o.basket && (C.bk || !back)){
    const b = C.bk ? (C.bk[pose] || C.bk.pf) : [-C.bw * .34, -C.bh * .4 - 4], n = Math.min(3, o.basket.length - (o.bhide || 0)), s = H * .26;
    for(let i = 0; i < n; i++){
      const ix = (b[0] - 1) * k + (i - (n - 1) / 2) * s * .42, iy = b[1] * k - s * .38 - (i % 2) * s * .12;
      c.save(); c.translate(ix, iy); c.scale(fl, 1); c.drawImage(icon(o.basket[i]), -s / 2, -s / 2, s, s); c.restore();
    }
  }
  c.restore();
  // pilha de produtos
  const carry = o.carry && o.carry.length ? o.carry : null;
  if(carry){
    // a pilha balança com atraso (sway): quanto mais alto, mais balança
    const s = Math.max(16, H * .27), step = s * .42, n = carry.length - (o.hide || 0), sw = o.sway || 0;
    const [hx, hy0] = stackBase(id, x, y, H, dir), hy = hy0 + bob;
    for(let i = 0; i < n; i++){
      const kk = Math.pow(i / Math.max(1, n), 1.4);
      const wob = sw * kk * 1.6 + (moving ? Math.sin(ph - i * .5) * Math.min(2, i * .2) : 0);
      c.drawImage(icon(carry[i]), hx + wob - s / 2, hy - i * step - s / 2 - Math.abs(sw) * kk * .3, s, s);
    }
  }
  if(o.sleep){
    c.fillStyle = '#fff'; c.strokeStyle = OUT; c.lineWidth = 3; c.font = '800 14px Nunito, sans-serif'; c.textAlign = 'center';
    const zz = (t * 1.2) % 1;
    c.globalAlpha = 1 - zz; c.strokeText('z', x + 12 + zz * 8, y - H - 4 - zz * 14); c.fillText('z', x + 12 + zz * 8, y - H - 4 - zz * 14);
    c.globalAlpha = 1; c.strokeText('Z', x + 20, y - H - 16); c.fillText('Z', x + 20, y - H - 16);
  }
  return true;
}
// rosto/busto do personagem numa área (painéis da equipe e festas)
function face(c, id, x, y, wBox, hBox, part = .62){
  const C = castOf(id); if(!C || !SPR.ok) return false;
  const f = C.f.pf, h = f[3] * part, s = Math.min(wBox / f[2], hBox / h);
  c.drawImage(SPR.img, f[0], f[1], f[2], h, x + (wBox - f[2] * s) / 2, y + hBox - h * s, f[2] * s, h * s);
  return true;
}

// ---------- o macaquinho (Chico) e a equipe ----------
// o: {dir: 1 direita / -1 esquerda, back: de costas, t: tempo, mode, carry: [tipos], hat, uniform, sleep, speed}
function monkey(c, x, y, o){
  const t = o.t || 0, dir = o.dir || 1, mode = o.mode || 'idle';
  const moving = mode === 'walk' || mode === 'run';
  const sp = mode === 'run' ? 16 : 11;
  const sw = moving ? Math.sin(t * sp) : 0;
  let bob = moving ? Math.abs(Math.sin(t * sp)) * -3 : Math.sin(t * 2.4) * 1.2;
  if(mode === 'cheer') bob = -Math.abs(Math.sin(t * 9)) * 12;
  if(o.sleep) bob = 0;
  const fur = o.fur || '#9A5B2C', furD = shade(fur, -.25), face = '#F6D3A1', uni = o.uniform || '#F97316';
  shadow(c, x, y, 15, 6);
  c.save(); c.translate(x, y + bob); c.scale(dir * (o.s || 1), o.s || 1);
  c.lineJoin = 'round'; c.lineCap = 'round';
  const carrying = o.carry && o.carry.length;
  // rabo
  const tw = Math.sin(t * 3) * 3;
  c.beginPath(); c.moveTo(-8, -12); c.bezierCurveTo(-26, -10 + tw, -24, -34, -14, -32 + tw); c.strokeStyle = OUT; c.lineWidth = 6; c.stroke();
  c.strokeStyle = fur; c.lineWidth = 3.5; c.stroke();
  // pernas
  for(const k of [-1, 1]){
    const lift = moving ? Math.max(0, sw * k) * 4 : 0, fx = k * 5 + (moving ? sw * k * 4 : 0);
    rr(c, fx - 3.5, -10 - lift, 7, 10, 3, furD, OUT, 2);
    ell(c, fx + 1, -1 - lift, 5, 3, face, OUT, 2);
  }
  // corpo (macacão do uniforme)
  ell(c, 0, -18, 12, 12, fur, OUT, 2.5);
  c.beginPath(); c.moveTo(-10, -18); c.lineTo(10, -18); c.lineTo(9, -9); c.quadraticCurveTo(0, -5, -9, -9); c.closePath();
  c.fillStyle = uni; c.fill(); c.strokeStyle = OUT; c.lineWidth = 2; c.stroke();
  rr(c, -6, -24, 12, 8, 2, uni, OUT, 2);
  c.strokeStyle = uni; c.lineWidth = 2.5; c.beginPath(); c.moveTo(-6, -23); c.lineTo(-9, -29); c.moveTo(6, -23); c.lineTo(9, -29); c.stroke();
  if(!o.back) ell(c, 0, -20, 2, 2, '#FFD23F', OUT, 1);
  // braços
  const armUp = mode === 'cheer' || mode === 'cash';
  const reach = mode === 'harvest' ? Math.sin(t * 14) : 0;
  function arm(k){
    c.beginPath();
    let hx, hy;
    if(carrying){ hx = 10 * k + 4; hy = -22; }
    else if(armUp){ hx = 13 * k; hy = -40 - Math.abs(Math.sin(t * 9)) * 3; }
    else if(mode === 'harvest'){ hx = 12 + k * 2; hy = -34 - reach * 5 * (k > 0 ? 1 : -1); }
    else if(mode === 'stock'){ hx = 15; hy = -20 + Math.sin(t * 12 + k) * 3; }
    else { hx = 12 * k + (moving ? -sw * k * 3 : 0); hy = -12; }
    c.moveTo(9 * k, -24); c.quadraticCurveTo(13 * k, -22, hx, hy);
    c.strokeStyle = OUT; c.lineWidth = 6.5; c.stroke(); c.strokeStyle = fur; c.lineWidth = 4; c.stroke();
    ell(c, hx, hy, 3.6, 3.6, face, OUT, 1.8);
  }
  arm(-1);
  // cabeça
  const hy = -40;
  for(const k of [-1, 1]){ ell(c, k * 13, hy - 2, 5.5, 5.5, fur, OUT, 2); ell(c, k * 13, hy - 2, 3, 3, '#F0B989'); }
  ell(c, 0, hy, 13, 12, fur, OUT, 2.5);
  if(!o.back){
    c.beginPath(); c.moveTo(0, hy - 2); c.bezierCurveTo(-12, hy - 12, -12, hy + 9, 0, hy + 9); c.bezierCurveTo(12, hy + 9, 12, hy - 12, 0, hy - 2);
    c.fillStyle = face; c.fill();
    if(o.sleep){
      c.strokeStyle = OUT; c.lineWidth = 1.8;
      for(const k of [-1, 1]){ c.beginPath(); c.arc(k * 4 + 1, hy - 3, 2.4, .2, Math.PI - .2); c.stroke(); }
    }else{
      const blink = (Math.sin(t * 1.3 + (o.seed || 0)) > .985) ? .3 : 1;
      for(const k of [-1, 1]){ ell(c, k * 4 + 1.5, hy - 3, 2.6, 3.2 * blink, '#1B1B1B'); ell(c, k * 4 + 2.3, hy - 4.3, .9, .9 * blink, '#fff'); }
    }
    ell(c, 1.5, hy + 2, 1.2, .8, '#5A3A22'); ell(c, 4, hy + 2, 1.2, .8, '#5A3A22');
    c.beginPath(); c.arc(2.5, hy + 3.5, 3.4, .25, Math.PI - .25); c.strokeStyle = OUT; c.lineWidth = 1.6; c.stroke();
    ell(c, -6, hy + 2.5, 2.4, 1.5, 'rgba(255,120,120,.45)'); ell(c, 10, hy + 2.5, 2.4, 1.5, 'rgba(255,120,120,.45)');
  }
  hat(c, o.hat || 'bone', 0, hy - 8, 1);
  arm(1);
  // pilha de produtos na frente
  if(carrying){
    const n = o.carry.length;
    for(let i = 0; i < n; i++){
      const wob = moving ? Math.sin(t * sp - i * .5) * Math.min(3, i * .35) : 0;
      c.save(); c.translate(14 + wob, -26 - i * 8.5); c.scale(dir, 1);
      c.drawImage(icon(o.carry[i]), -10, -10, 20, 20);
      c.restore();
    }
  }
  c.restore();
  if(o.sleep){
    c.fillStyle = '#fff'; c.strokeStyle = OUT; c.lineWidth = 3; c.font = '800 14px Nunito, sans-serif'; c.textAlign = 'center';
    const zz = (t * 1.2) % 1;
    c.globalAlpha = 1 - zz; c.strokeText('z', x + 12 + zz * 8, y - 60 - zz * 14); c.fillText('z', x + 12 + zz * 8, y - 60 - zz * 14);
    c.globalAlpha = 1; c.strokeText('Z', x + 20, y - 72); c.fillText('Z', x + 20, y - 72);
  }
}

// ---------- clientes (bichinhos) ----------
const LOOK = {
  urso:   {fur:'#A0673C', face:'#E8C39A', ear:'round'},
  coelho: {fur:'#F3F0EC', face:'#FFFFFF', ear:'long', inner:'#F9A8C9'},
  gato:   {fur:'#F59E3B', face:'#FFE1B8', ear:'tri'},
  porco:  {fur:'#F7A8B8', face:'#FFC4D0', ear:'tri', snout:true},
  sapo:   {fur:'#6CC04A', face:'#B6E99A', ear:'eyes'},
  pato:   {fur:'#FFF6D8', face:'#FFFFFF', ear:'none', beak:true},
  raposa: {fur:'#F2711C', face:'#FFF1E0', ear:'tri'},
  panda:  {fur:'#FFFFFF', face:'#FFFFFF', ear:'round', earC:'#2B2B2B', patch:true},
};
const SHIRTS = ['#2F7DE1', '#E8343F', '#9225B8', '#16A34A', '#F59E0B', '#0EA5E9', '#DB2777', '#64748B'];
function critter(c, x, y, o){
  const L = LOOK[o.look] || LOOK.urso, t = o.t || 0, dir = o.dir || 1;
  const sw = o.walk ? Math.sin(t * 10) : 0, bob = o.walk ? -Math.abs(Math.sin(t * 10)) * 2.5 : Math.sin(t * 2) * 1;
  shadow(c, x, y, 13, 5.5);
  c.save(); c.translate(x, y + bob); c.scale(dir * .95, .95); c.lineJoin = 'round';
  const shirt = SHIRTS[o.shirt % SHIRTS.length];
  for(const k of [-1, 1]){ const lift = Math.max(0, sw * k) * 3; rr(c, k * 5 - 3.5 + sw * k * 3, -9 - lift, 7, 9, 3, shade(L.fur, -.2), OUT, 2); }
  ell(c, 0, -18, 11, 11, shirt, OUT, 2.5);
  ell(c, 0, -14, 7, 5, shade(shirt, .25));
  const hy = -37;
  if(L.ear === 'round') for(const k of [-1, 1]) ell(c, k * 10, hy - 9, 5, 5, L.earC || L.fur, OUT, 2);
  if(L.ear === 'long') for(const k of [-1, 1]){ ell(c, k * 5, hy - 18, 4.5, 11, L.fur, OUT, 2); ell(c, k * 5, hy - 18, 2, 7, L.inner); }
  if(L.ear === 'tri') for(const k of [-1, 1]) poly(c, [[k * 4, hy - 9], [k * 12, hy - 19], [k * 13, hy - 5]], L.fur, OUT, 2);
  ell(c, 0, hy, 12, 11, L.fur, OUT, 2.5);
  if(L.ear === 'eyes') for(const k of [-1, 1]){ ell(c, k * 6, hy - 9, 5, 5, L.fur, OUT, 2); ell(c, k * 6, hy - 9, 2.5, 2.8, '#1B1B1B'); }
  if(!o.back){
    ell(c, 2, hy + 3, 8, 6, L.face);
    if(L.patch) for(const k of [-1, 1]) ell(c, k * 4.5 + 2, hy - 2, 3.5, 4, '#2B2B2B');
    if(L.ear !== 'eyes') for(const k of [-1, 1]){ ell(c, k * 4.5 + 2, hy - 2, 1.8, 2.4, L.patch ? '#fff' : '#1B1B1B'); }
    if(L.snout){ ell(c, 3, hy + 4, 4.5, 3.2, '#F48FA6', OUT, 1.5); ell(c, 1.6, hy + 4, .9, 1, OUT); ell(c, 4.4, hy + 4, .9, 1, OUT); }
    else if(L.beak){ ell(c, 4, hy + 4, 6, 3, '#FFA62B', OUT, 1.5); }
    else { ell(c, 2, hy + 2, 1.6, 1.1, '#3A2414'); c.beginPath(); c.arc(2, hy + 3.5, 2.6, .3, Math.PI - .3); c.strokeStyle = OUT; c.lineWidth = 1.4; c.stroke(); }
  }
  // cestinha com as compras
  if(o.basket){
    rr(c, 8, -24, 14, 10, 3, '#C98A47', OUT, 2);
    c.beginPath(); c.arc(15, -24, 6, Math.PI, 0); c.strokeStyle = OUT; c.lineWidth = 2; c.stroke();
    o.basket.slice(0, 3).forEach((it, i) => { c.save(); c.translate(11 + i * 4, -27 - (i % 2) * 2); c.scale(dir, 1); c.drawImage(icon(it), -6, -6, 12, 12); c.restore(); });
  }
  c.restore();
}
// balãozinho de pensamento com o produto (ou carinha triste)
// balão com a palavra do produto (para ler): largura conforme a palavra
function bubbleWord(c, x, y, word, t){
  const by = y - 70 + Math.sin(t * 3) * 2;
  c.font = '800 13px Nunito, sans-serif';
  const w = Math.max(34, c.measureText(word).width + 16);
  rr(c, x - w / 2, by - 13, w, 26, 10, '#fff', OUT, 2);
  poly(c, [[x - 4, by + 12], [x + 4, by + 12], [x, by + 19]], '#fff', OUT, 2); c.fillStyle = '#fff'; c.fillRect(x - 3, by + 10, 6, 3);
  c.fillStyle = '#1F2937'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(word, x, by + 1); c.textBaseline = 'alphabetic';
}
function bubble(c, x, y, type, mood, t){
  const by = y - 70 + Math.sin(t * 3) * 2;
  rr(c, x - 16, by - 16, 32, 30, 10, '#fff', OUT, 2);
  poly(c, [[x - 4, by + 13], [x + 4, by + 13], [x, by + 20]], '#fff', OUT, 2); c.fillStyle = '#fff'; c.fillRect(x - 3, by + 11, 6, 3);
  if(mood === 'sad'){ c.font = '20px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('😟', x, by - 1); c.textBaseline = 'alphabetic'; }
  else if(mood === 'happy'){ c.font = '20px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('😊', x, by - 1); c.textBaseline = 'alphabetic'; }
  else item(c, type, x, by - 1, 24);
}

// ---------- cenário com imagens (atlas cenario.webp; peças e âncoras em mm-cenario.js) ----------
// Enquanto a imagem não chega, cada função usa o desenho antigo feito no código.
const CEN = {img:null, ok:false, ver:0};
function loadScenery(src, done){
  const im = new Image(); im.decoding = 'async';
  im.onload = () => { CEN.ok = true; CEN.ver++; if(done) done(); };
  im.src = src; CEN.img = im;
}
// desenha uma peça com a âncora em (x, y); s = px da tela por px do desenho original (1 quadradinho = 256 px → .25)
function pic(c, key, x, y, s = .25, flip = false){
  const p = MM.CEN && MM.CEN.p[key];
  if(!p || !CEN.ok) return false;
  const k = s / MM.CEN.A;
  if(flip){ c.save(); c.translate(x, y); c.scale(-1, 1); c.drawImage(CEN.img, p[0], p[1], p[2], p[3], p[4] * s, p[5] * s, p[2] * k, p[3] * k); c.restore(); }
  else c.drawImage(CEN.img, p[0], p[1], p[2], p[3], x + p[4] * s, y + p[5] * s, p[2] * k, p[3] * k);
  return true;
}
// estica uma peça comprida (tábua, parede) entre dois pontos da tela:
// u0 e u1 são os pontos correspondentes no desenho (em relação à âncora); d = escala na vertical
function span(c, key, x0, y0, x1, y1, u0, u1, d){
  const p = MM.CEN && MM.CEN.p[key];
  if(!p || !CEN.ok) return false;
  const ux = u1[0] - u0[0], uy = u1[1] - u0[1];
  const a = (x1 - x0) / ux, b = (y1 - y0 - d * uy) / ux;
  c.save();
  c.transform(a, b, 0, d, x0 - a * u0[0], y0 - b * u0[0] - d * u0[1]);
  c.drawImage(CEN.img, p[0], p[1], p[2], p[3], p[4], p[5], p[2] / MM.CEN.A, p[3] / MM.CEN.A);
  c.restore();
  return true;
}
// piso de um quadradinho (um pouco maior, para não aparecer risca entre os vizinhos)
function floorTile(c, x, y, kind){
  const [tx, ty] = P(x, y), g = 1.035, s = .25 * g;
  return pic(c, 'chao-' + kind, tx, ty + 16 - 16 * g, s);
}
// árvore em duas partes: tronco parado e copa balançando; devolve o centro da copa (para as frutas)
function tree2(c, kind, x, y, s, sway){
  const T = MM.CEN.tree[kind];
  pic(c, kind + '-tronco', x, y, s);
  const ay = y + T.lift * s;
  pic(c, kind + '-copa', x + sway, ay, s);
  return {x:x + sway, y:ay + T.cy * s, rx:T.cw * s / 2, ry:T.ch * s / 2};
}
function field2(c, f, t){
  const look = f.look, n = f.stock, cx = f.x + f.w / 2, cy = f.y + f.h / 2;
  const [sx, sy] = P(cx, cy);
  const sway = Math.sin(t * 1.3 + f.x) * 1.5;
  if(look === 'tree' || look === 'appletree' || look === 'coffee' || look === 'cacao'){
    shadow(c, sx, sy + 4, 24, 10, .22);
    const kind = {tree:'bananeira', appletree:'macieira', coffee:'cafezal', cacao:'cacaueiro'}[look];
    const C = tree2(c, kind, sx, sy + 6, look === 'tree' ? .2 : .16, sway);
    if(look === 'tree'){
      const spots = [[-.3, .2], [.3, .25], [0, .35], [-.15, .5], [.18, .52]];
      for(let i = 0; i < Math.min(n, spots.length); i++) item(c, 'banana', C.x + spots[i][0] * C.rx, C.y + spots[i][1] * C.ry, 18);
      return true;
    }
    const spots = [[-.55, .1], [.5, .15], [-.1, -.35], [.15, .45], [-.4, .55], [.6, .55]];
    for(let i = 0; i < Math.min(n, spots.length); i++){
      const x = C.x + spots[i][0] * C.rx, y = C.y + spots[i][1] * C.ry;
      if(look === 'appletree') item(c, 'maca', x, y, 15);
      else if(look === 'coffee'){ ell(c, x, y, 4, 4, '#D7263D', OUT, 1.5); ell(c, x + 5, y + 2, 3.5, 3.5, '#D7263D', OUT, 1.5); }
      else { c.save(); c.translate(x, y + 4); c.rotate(.3); ell(c, 0, 0, 4.5, 8, '#E0A12B', OUT, 1.8); c.restore(); }
    }
    return true;
  }
  if(look === 'hive'){
    shadow(c, sx, sy + 4, 22, 9, .22);
    const [hx, hy] = P(f.x + 1, f.y + 1);
    if(!pic(c, 'colmeia', hx, hy, .22)){
      box(c, f.x + .2, f.y + .2, .6, .6, 8, '#9C6B3C', '#7A4A2A', '#5E3820');
      for(let i = 0; i < 3; i++) box(c, f.x + .25, f.y + .25, .5, .5, 13, i % 2 ? '#F6C453' : '#E9B949', i % 2 ? '#D99A16' : '#C98A12', '#B07F12', 8 + i * 13);
      box(c, f.x + .2, f.y + .2, .6, .6, 4, '#F7DDB0', '#C9904C', '#B07F45', 47);
    }
    for(let i = 0; i < (MM.CEN.p.colmeia ? 1 : 3); i++){ const a = t * 2.2 + i * 2.1, bx = sx + Math.cos(a) * 18, by = sy - 46 + Math.sin(a * 1.3) * 10; ell(c, bx, by, 3.2, 2.6, '#FFD23F', OUT, 1.2); ell(c, bx - 1, by - 3, 2, 1.4, 'rgba(255,255,255,.85)'); }
    for(let i = 0; i < Math.min(n, 4); i++){ const [ix, iy] = P(f.x + .25 + (i % 2) * .5, f.y + 1.05 + Math.floor(i / 2) * .1); item(c, 'mel', ix, iy - 6, 14); }
    return true;
  }
  if(look === 'pond'){
    const [bx, by] = P(f.x + f.w, f.y + f.h);
    if(!pic(c, 'lago', bx, by, .25)){
      poly(c, [P(f.x + .1, f.y + .1), P(f.x + f.w - .1, f.y + .1), P(f.x + f.w - .1, f.y + f.h - .1), P(f.x + .1, f.y + f.h - .1)], '#9CA3AF', OUT, 2);
      poly(c, [P(f.x + .3, f.y + .3), P(f.x + f.w - .3, f.y + .3), P(f.x + f.w - .3, f.y + f.h - .3), P(f.x + .3, f.y + f.h - .3)], '#5BC0EB');
      ell(c, sx - 10, sy - 2, 7, 3.5, '#4CB85A', OUT, 1.2); ell(c, sx + 14, sy + 4, 6, 3, '#4CB85A', OUT, 1.2);
    }
    // peixinhos: pulam de vez em quando (um por peixe pronto)
    for(let i = 0; i < Math.min(n, 5); i++){
      const ph = (t * .7 + i * .37) % 1, jump = Math.max(0, Math.sin(ph * Math.PI * 2)), [fx, fy] = P(f.x + .5 + (i % 3) * .5, f.y + .6 + Math.floor(i / 3) * .7);
      if(jump > .05){ c.save(); c.translate(fx, fy - 4 - jump * 16); c.rotate((ph - .25) * 2); item(c, 'peixe', 0, 0, 15); c.restore(); }
      else ell(c, fx, fy - 2, 6, 2.5, 'rgba(255,255,255,.6)');
    }
    return true;
  }
  if(look === 'vine'){
    shadow(c, sx, sy + 2, 36, 12, .2);
    const [bx, by] = P(f.x + f.w, f.y + f.h);
    pic(c, 'parreira', bx, by, .25);
    const a = P(f.x + .3, f.y + .45, 40), b = P(f.x + f.w - .3, f.y + .45, 40);
    for(let i = 0; i < Math.min(n, 6); i++){ const k = (i + .5) / 6, x = a[0] + (b[0] - a[0]) * k, y = a[1] + (b[1] - a[1]) * k; item(c, 'uva', x + sway, y + (i % 2) * 5, 15); }
    return true;
  }
  if(look === 'corn' || look === 'wheat' || look === 'bush'){
    const [bx, by] = P(f.x + f.w, f.y + f.h);
    pic(c, 'canteiro', bx, by, .25 * f.w / 2);
    const plants = [];
    for(let i = 0; i < f.w * 2; i++) for(let j = 0; j < f.h * 2; j++) plants.push([f.x + .25 + i * .5, f.y + .25 + j * .5]);
    plants.sort((a, b) => (a[0] + a[1]) - (b[0] + b[1]));
    plants.forEach(([px, py], k) => {
      const [x, y] = P(px, py), ripe = k < Math.ceil(n * plants.length / f.max);
      const sw2 = Math.sin(t * 2 + px * 3 + py) * 1.2;
      if(look === 'corn'){ pic(c, 'milho', x + sw2 * .3, y + 2, .12); if(ripe) item(c, 'milho', x + 5 + sw2, y - 20, 15); }
      else if(look === 'wheat') pic(c, ripe ? 'trigo-maduro' : 'trigo', x + sw2 * .3, y + 2, .13);
      else { pic(c, 'morango', x, y + 2, .13); if(ripe){ item(c, 'morango', x - 5, y - 8, 11); item(c, 'morango', x + 6, y - 11, 11); } }
    });
    return true;
  }
  if(look === 'coop'){
    poly(c, [P(f.x, f.y), P(f.x + f.w, f.y), P(f.x + f.w, f.y + f.h), P(f.x, f.y + f.h)], '#D9C08E', OUT, 2);
    const [gx, gy] = P(f.x + .75, f.y + .75);
    shadow(c, gx, gy, 26, 10, .2);
    pic(c, 'galinheiro', gx, gy + 8, .15);
    for(let i = 0; i < 2; i++){
      const [hx, hy2] = P(f.x + 1.5 - i * .3 + Math.sin(t * .7 + i) * .15, f.y + 1.4 + i * .35);
      const peck = Math.sin(t * 2.2 + i * 2) > .55;
      shadow(c, hx, hy2 + 1, 8, 3);
      pic(c, peck ? 'galinha-b' : 'galinha-a', hx, hy2 + 2, .1, i ? true : false);
    }
    const [nx, ny] = P(f.x + .5, f.y + 1.6);
    pic(c, 'ninho', nx, ny + 3, .14);
    for(let i = 0; i < Math.min(n, 6); i++) ell(c, nx - 9 + (i % 3) * 9, ny - 6 - Math.floor(i / 3) * 5, 4, 5, '#FFF8EC', OUT, 1.5);
    return true;
  }
  if(look === 'cow'){
    poly(c, [P(f.x, f.y), P(f.x + f.w, f.y), P(f.x + f.w, f.y + f.h), P(f.x, f.y + f.h)], '#7CC95A', OUT, 2);
    const [cx2, cy2] = P(f.x + .9, f.y + .5);
    shadow(c, cx2, cy2, 26, 8);
    pic(c, Math.sin(t * 1.4) > 0 ? 'vaca-b' : 'vaca-a', cx2, cy2 + 4, .17);
    for(let i = 0; i < Math.min(n, 5); i++){ const [bx, by] = P(f.x + 1.6, f.y + .15 + i * .17); item(c, 'leite', bx + 4, by - 8, 16); }
    return true;
  }
  return false;
}
function shelf2(c, s){
  const x = s.x, y = s.y, [bx, by] = P(x + 2, y + 1);
  pic(c, 'prateleira', bx, by, .25);
  const st = Math.max(0, s.stock - (s.hideN || 0));
  // 3 andares: de baixo para cima, até 3 + 3 + 2 produtos
  const lv = [[.55, 9, 3], [.42, 33, 3], [.3, 57, 2]];
  let i = 0;
  for(const [yy, z, m] of lv) for(let j = 0; j < m && i < st; j++, i++){ const [ix, iy] = P(x + .45 + j * .55 + (m === 2 ? .27 : 0), y + yy, z); item(c, s.item, ix, iy - 6, 19); }
  const [px, py] = P(x + 1, y + .95, 6);
  plate(c, px, py, s.item);
  if(s.stock === 0){ const [qx, qy] = P(x + 1, y + .5, 86); c.font = '800 13px Nunito, sans-serif'; c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = '#fff'; c.strokeText('VAZIA', qx, qy); c.fillStyle = '#DC2626'; c.fillText('VAZIA', qx, qy); }
  return true;
}
function register2(c, r, cash){
  const [bx, by] = P(r.x + 1, r.y + 1);
  pic(c, 'caixa', bx, by, .25);
  if(cash > 0){
    const n = Math.min(12, Math.ceil(cash / 8));
    for(let i = 0; i < n; i++){
      const [x, y] = P(r.x + .2 + (i % 2) * .3, r.y + 1.15 + ((i >> 1) % 2) * .25, 3 + Math.floor(i / 4) * 5);
      c.save(); c.translate(x, y); c.scale(1, .55); c.rotate(-.5); rr(c, -11, -6, 22, 12, 2, '#4DB33D', OUT, 1.5); ell(c, 0, 0, 3, 3, '#2E8B2E'); c.restore();
    }
  }
  return true;
}
function machine2(c, m, t){
  const col = MACHINE_COLOR[m.item] || '#64748B', work = m.in > 0;
  const shake = work ? Math.sin(t * 30) * .5 : 0;
  const [bx, by] = P(m.x + 2, m.y + 2);
  pic(c, 'maquina', bx + shake, by, .25);
  // faixa com a cor do produto, embaixo da tela branca
  const [ix, iy] = P(m.x + 1, m.y + 1.1, 78);
  rr(c, ix - 17, iy - 17, 34, 34, 9, '#fff', col, 3); item(c, m.item, ix, iy, 26);
  if(work){
    const [wx, wy] = P(m.x + 1.75, m.y + 1.05, 50);
    c.save(); c.translate(wx, wy); c.rotate(t * 6); c.strokeStyle = col; c.lineWidth = 3; c.beginPath(); c.moveTo(-6, 0); c.lineTo(6, 0); c.moveTo(0, -6); c.lineTo(0, 6); c.stroke(); c.restore();
    for(let i = 0; i < 3; i++){ const k = (t * .8 + i / 3) % 1; ell(c, ix - 22 + Math.sin(i * 2 + t) * 4, iy - 34 - k * 26, 4 + k * 5, 4 + k * 5, `rgba(255,255,255,${.7 - k * .7})`); }
  }
  const ing = MM.PRODUCTS[m.item].from;
  for(let i = 0; i < Math.min(m.in, 6); i++){ const [x2, y2] = P(m.x + .1, m.y + 1.85, 6 + i * 7); item(c, ing, x2 - 8, y2 - 4, 15); }
  for(let i = 0; i < Math.min(m.out, 8); i++){ const [x2, y2] = P(m.x + 1.2 + (i % 2) * .4, m.y + 1.98, 6 + Math.floor(i / 2) * 8); item(c, m.item, x2, y2 - 4, 16); }
  if(work){ const [qx, qy] = P(m.x + 1, m.y + 1, 128); rr(c, qx - 18, qy, 36, 6, 3, '#1F2937'); rr(c, qx - 18, qy, 36 * m.prog, 6, 3, '#69C442'); }
  return true;
}
function depot2(c, d, stock){
  const [bx, by] = P(d.x + 1, d.y + 1);
  pic(c, 'deposito', bx, by, .25);
  const types = Object.keys(stock).filter(k => stock[k] > 0);
  let i = 0;
  types.forEach(k => { for(let j = 0; j < Math.min(stock[k], 6) && i < 12; j++, i++){ const [x, y] = P(d.x + .3 + (i % 3) * .2, d.y + .7, 10 + Math.floor(i / 3) * 13); item(c, k, x, y - 4, 14); } });
  const [sx, sy] = P(d.x + .5, d.y + .5, 96);
  rr(c, sx - 26, sy - 9, 52, 15, 6, '#FFD23F', OUT, 1.8);
  c.fillStyle = OUT; c.font = '800 9px Nunito, sans-serif'; c.textAlign = 'center'; c.fillText('DEPÓSITO', sx, sy + 2);
  return true;
}
function booth2(c, b, t, glow){
  if(glow){ const [gx, gy] = P(b.x + .5, b.y + .5); ell(c, gx, gy, 40 + Math.sin(t * 4) * 4, 18 + Math.sin(t * 4) * 2, 'rgba(255,210,63,.45)'); }
  const [bx, by] = P(b.x + 1, b.y + 1);
  pic(c, 'barraca', bx, by, .25);
  // letras nos 3 blocos do balcão
  const cols = ['#E8343F', '#2F7DE1', '#22A447'];
  'ABC'.split('').forEach((ch, i) => {
    const [lx, ly] = P(b.x + .22 + i * .28, b.y + .98, 40 + Math.sin(t * 3 + i) * 1.5);
    c.font = '800 13px Fredoka, Nunito, sans-serif'; c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = '#fff';
    c.strokeText(ch, lx, ly); c.fillStyle = cols[i]; c.fillText(ch, lx, ly);
  });
  return true;
}
function trash2(c, b){
  const [x, y] = P(b.x + .5, b.y + .5);
  shadow(c, x, y, 14, 6);
  return pic(c, 'lixeira', x, y + 6, .2);
}
// tábua da cerca e parede: pontas no desenho (em relação à âncora)
const PLANK = [[-117, -148], [116, -47]], WALLU = [[-88, -95], [88, -18]]   // um pouco para dentro: os painéis vizinhos se encostam;
function fence2(c, x, y, sides){
  const [px, py] = P(x + .5, y + .5);
  for(const [nx, ny] of sides){
    if(nx < 0 || ny < 0) continue;   // cada tábua é desenhada uma vez só (pelo lado de cima)
    const [qx, qy] = P(x + .5 + nx, y + .5 + ny);
    for(const h of [9, 19]) span(c, 'tabua', px, py - h, qx, qy - h, PLANK[0], PLANK[1], .17);
  }
  pic(c, 'poste-cerca', px, py + 2, .12);
  return true;
}
function wall2(c, x, y, o){
  const key = o.win ? 'parede-janela' : 'parede';
  if(o.n){ const a = P(x, y + 1), b = P(x + 1, y + 1); span(c, key, a[0], a[1], b[0], b[1], WALLU[0], WALLU[1], .21); }
  if(o.w){ const a = P(x + 1, y + 1), b = P(x + 1, y); span(c, key, a[0], a[1], b[0], b[1], WALLU[0], WALLU[1], .21); }
  return true;
}
function deco2(c, d, t){
  const [x, y] = P(d.x, d.y);
  if(d.k === 'tree'){ shadow(c, x, y, 20, 8, .2); tree2(c, 'arvore', x, y + 4, .15, Math.sin(t * 1.1 + d.x) * 1.2); }
  else if(d.k === 'bush') pic(c, 'arbusto', x, y + 3, .16);
  else if(d.k === 'flower'){ const f = 'flor-' + (1 + d.v % 3); pic(c, f, x - 5, y + 1, .16); pic(c, 'flor-' + (1 + (d.v + 1) % 3), x + 6, y - 2, .14); }
  else if(d.k === 'rock') pic(c, 'pedra', x, y + 2, .12);
  else if(d.k === 'lamp') pic(c, 'poste', x, y + 2, .14);
  return true;
}

// ---------- plantações ----------
function field(c, f, t, gx, gy){
  if(CEN.ok && field2(c, f, t)) return;
  const look = f.look, n = f.stock, cx = f.x + f.w / 2, cy = f.y + f.h / 2;
  const [sx, sy] = P(cx, cy);
  if(look === 'tree' || look === 'appletree' || look === 'coffee' || look === 'cacao'){
    poly(c, [P(f.x + .05, f.y + .05), P(f.x + .95, f.y + .05), P(f.x + .95, f.y + .95), P(f.x + .05, f.y + .95)], '#8A5A2F', null);
    shadow(c, sx, sy + 2, 26, 11, .25);
    const sway = Math.sin(t * 1.3 + f.x) * 1.5;
    if(look === 'tree'){ // bananeira
      rr(c, sx - 5, sy - 52, 10, 52, 4, '#9C7A3C', OUT, 2.5);
      c.strokeStyle = '#7E5F2B'; c.lineWidth = 1.5; for(let i = 1; i < 6; i++){ c.beginPath(); c.moveTo(sx - 5, sy - i * 9); c.lineTo(sx + 5, sy - i * 9 - 3); c.stroke(); }
      for(const [a, len] of [[-2.6, 34], [-2.0, 38], [-1.1, 38], [-.5, 34], [-1.6, 30]]){
        c.save(); c.translate(sx, sy - 54); c.rotate(a + sway * .02);
        c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(len * .5, -12, len, 4); c.quadraticCurveTo(len * .5, 8, 0, 0);
        c.fillStyle = '#4DBE3C'; c.fill(); c.strokeStyle = OUT; c.lineWidth = 2.5; c.stroke();
        c.beginPath(); c.moveTo(2, 0); c.quadraticCurveTo(len * .5, -3, len - 2, 3); c.strokeStyle = '#2E8B2A'; c.lineWidth = 1.5; c.stroke();
        c.restore();
      }
      const spots = [[-9, -46], [9, -44], [0, -38], [-6, -30], [7, -30]];
      for(let i = 0; i < Math.min(n, spots.length); i++) item(c, 'banana', sx + spots[i][0], sy + spots[i][1], 18);
    }else{
      const leaf = look === 'coffee' ? '#2F8F3A' : look === 'cacao' ? '#3E9D45' : '#55C243';
      rr(c, sx - 5, sy - 34, 10, 34, 4, '#8A5A2F', OUT, 2.5);
      const r = look === 'coffee' ? 20 : 25, hy = look === 'coffee' ? sy - 34 : sy - 48;
      for(const [dx, dy, k] of [[-12, 4, .8], [12, 4, .8], [0, -8, 1], [0, 6, .9]]) ell(c, sx + dx + sway, hy + dy, r * k, r * k * .85, leaf, OUT, 2.5);
      ell(c, sx - 8 + sway, hy - 8, 8, 5, 'rgba(255,255,255,.2)');
      const fruit = look === 'appletree' ? 'maca' : look === 'coffee' ? 'cafegrao' : 'chocolate';
      const spots = [[-14, -2], [12, 0], [-2, -12], [4, 10], [-10, 12], [16, 12]];
      for(let i = 0; i < Math.min(n, spots.length); i++){
        const [dx, dy] = spots[i];
        if(fruit === 'maca') item(c, 'maca', sx + dx + sway, hy + dy, 15);
        else if(fruit === 'cafegrao'){ ell(c, sx + dx + sway, hy + dy, 4, 4, '#D7263D', OUT, 1.5); ell(c, sx + dx + 5 + sway, hy + dy + 2, 3.5, 3.5, '#D7263D', OUT, 1.5); }
        else { c.save(); c.translate(sx + dx + sway, hy + dy + 4); c.rotate(.3); ell(c, 0, 0, 4.5, 8, '#E0A12B', OUT, 1.8); c.restore(); }
      }
    }
    return;
  }
  if(look === 'vine'){ // parreira: dois postes, uma trave e cachos de uva pendurados
    poly(c, [P(f.x + .05, f.y + .1), P(f.x + f.w - .05, f.y + .1), P(f.x + f.w - .05, f.y + .9), P(f.x + .05, f.y + .9)], '#8A5A2F', OUT, 2);
    shadow(c, sx, sy + 2, 34, 12, .22);
    const sway = Math.sin(t * 1.3 + f.x) * 1.2;
    const a = P(f.x + .25, f.y + .5), b = P(f.x + f.w - .25, f.y + .5);
    for(const q of [a, b]) rr(c, q[0] - 3.5, q[1] - 40, 7, 40, 2, '#9C6B3C', OUT, 2);
    c.beginPath(); c.moveTo(a[0], a[1] - 40); c.lineTo(b[0], b[1] - 40); c.strokeStyle = OUT; c.lineWidth = 6; c.stroke(); c.strokeStyle = '#B07A45'; c.lineWidth = 3.5; c.stroke();
    for(let i = 0; i <= 5; i++){ const k = i / 5, x = a[0] + (b[0] - a[0]) * k, y = a[1] + (b[1] - a[1]) * k - 42; ell(c, x + sway, y, 11, 8, i % 2 ? '#3FAE3A' : '#55C243', OUT, 2); }
    for(let i = 0; i < Math.min(n, 6); i++){ const k = (i + .5) / 6, x = a[0] + (b[0] - a[0]) * k, y = a[1] + (b[1] - a[1]) * k - 30; item(c, 'uva', x + sway, y + (i % 2) * 5, 15); }
    return;
  }
  // canteiros (2x2 ou 2x1)
  const soil = look === 'coop' ? '#D9C08E' : look === 'cow' ? '#7CC95A' : '#8A5A2F';
  poly(c, [P(f.x, f.y), P(f.x + f.w, f.y), P(f.x + f.w, f.y + f.h), P(f.x, f.y + f.h)], soil, OUT, 2);
  if(look === 'corn' || look === 'wheat' || look === 'bush'){
    // fileiras de terra
    c.strokeStyle = 'rgba(60,35,15,.35)'; c.lineWidth = 3;
    for(let i = 1; i < f.w * 2; i++){ const a = P(f.x + i / 2, f.y + .1), b = P(f.x + i / 2, f.y + f.h - .1); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
    const plants = [];
    for(let i = 0; i < f.w * 2; i++) for(let j = 0; j < f.h * 2; j++) plants.push([f.x + .25 + i * .5, f.y + .25 + j * .5]);
    plants.sort((a, b) => (a[0] + a[1]) - (b[0] + b[1]));
    plants.forEach(([px, py], k) => {
      const [x, y] = P(px, py), ripe = k < Math.ceil(n * plants.length / f.max);
      const sw2 = Math.sin(t * 2 + px * 3 + py) * 1.5;
      if(look === 'corn'){
        c.strokeStyle = OUT; c.lineWidth = 4.5; c.beginPath(); c.moveTo(x, y); c.lineTo(x + sw2, y - 30); c.stroke();
        c.strokeStyle = '#5DBB3A'; c.lineWidth = 2.5; c.stroke();
        for(const k2 of [-1, 1]){ c.beginPath(); c.moveTo(x + sw2 * .5, y - 14); c.quadraticCurveTo(x + k2 * 12, y - 22, x + k2 * 14 + sw2, y - 12); c.strokeStyle = '#4AA52C'; c.lineWidth = 3; c.stroke(); }
        if(ripe) item(c, 'milho', x + 5 + sw2, y - 24, 15);
      }else if(look === 'wheat'){
        for(let s = -1; s <= 1; s++){
          c.strokeStyle = ripe ? '#C9962E' : '#7FBF4A'; c.lineWidth = 2; c.beginPath(); c.moveTo(x + s * 3, y); c.lineTo(x + s * 4 + sw2, y - 24); c.stroke();
          ell(c, x + s * 4 + sw2, y - 27, 2.6, 5.5, ripe ? '#F2C14E' : '#A7D86B', OUT, 1.3);
        }
      }else{
        ell(c, x, y - 7, 12, 9, '#3FAE3A', OUT, 2); ell(c, x - 3, y - 10, 5, 3, 'rgba(255,255,255,.2)');
        if(ripe){ item(c, 'morango', x - 5, y - 6, 11); item(c, 'morango', x + 6, y - 9, 11); }
      }
    });
  }else if(look === 'coop'){
    // galinheiro: casinha vermelha + galinhas + ovos no ninho
    box(c, f.x + .15, f.y + .1, 1.1, .9, 28, '#B5352C', '#E14B3B', '#C33A2F');
    const roofA = P(f.x + .1, f.y + 1.05, 28), roofB = P(f.x + 1.3, f.y + 1.05, 28), roofC = P(f.x + 1.3, f.y + .05, 28), roofT = P(f.x + .7, f.y + .55, 46);
    poly(c, [roofA, roofB, roofT], '#7A4A2A', OUT, 2); poly(c, [roofB, roofC, roofT], '#5E3820', OUT, 2);
    const d = P(f.x + .75, f.y + 1, 0); rr(c, d[0] - 6, d[1] - 18, 12, 16, 5, '#4A2A16', OUT, 2);
    for(let i = 0; i < 2; i++){
      const [hx, hy2] = P(f.x + 1.5 - i * .3 + Math.sin(t * .7 + i) * .15, f.y + 1.4 + i * .35);
      hen(c, hx, hy2, t + i * 2, i ? -1 : 1);
    }
    const [nx, ny] = P(f.x + .5, f.y + 1.6);
    ell(c, nx, ny - 3, 16, 7, '#C9962E', OUT, 2);
    for(let i = 0; i < Math.min(n, 6); i++) ell(c, nx - 9 + (i % 3) * 9, ny - 6 - Math.floor(i / 3) * 5, 4, 5, '#FFF8EC', OUT, 1.5);
  }else if(look === 'cow'){
    // cercadinho com a vaquinha e garrafas de leite
    const [cx2, cy2] = P(f.x + .9, f.y + .5);
    cow(c, cx2, cy2, t);
    for(let i = 0; i < Math.min(n, 5); i++){ const [bx, by] = P(f.x + 1.6, f.y + .15 + i * .17); item(c, 'leite', bx + 4, by - 8, 16); }
  }
}
function hen(c, x, y, t, dir){
  c.save(); c.translate(x, y - Math.abs(Math.sin(t * 4)) * 2); c.scale(dir, 1);
  shadow(c, 0, 2, 8, 3);
  ell(c, 0, -8, 9, 7, '#fff', OUT, 2); ell(c, 7, -15, 5, 5, '#fff', OUT, 2);
  poly(c, [[11, -15], [15, -14], [11, -12]], '#FFA62B', OUT, 1.2); ell(c, 7, -20, 2.4, 2.4, '#E8343F');
  ell(c, 8, -16, 1, 1, OUT);
  c.restore();
}
function cow(c, x, y, t){
  c.save(); c.translate(x, y);
  shadow(c, 0, 2, 26, 8);
  for(const k of [-14, -6, 8, 14]) rr(c, k - 2.5, -14, 5, 14, 2, '#fff', OUT, 1.8);
  rr(c, -20, -30, 38, 20, 9, '#fff', OUT, 2.5);
  ell(c, -8, -24, 6, 4, '#2B2B2B'); ell(c, 6, -18, 5, 3.5, '#2B2B2B');
  ell(c, 20, -30, 9, 8, '#fff', OUT, 2.5); ell(c, 24, -26, 6, 4, '#F7A8B8', OUT, 1.5);
  ell(c, 18, -33, 1.4, 1.6, OUT);
  poly(c, [[14, -36], [12, -42], [17, -38]], '#E9D8B0', OUT, 1.5); poly(c, [[24, -37], [27, -43], [27, -36]], '#E9D8B0', OUT, 1.5);
  c.beginPath(); c.moveTo(-20, -26); c.quadraticCurveTo(-28, -20 + Math.sin(t * 3) * 3, -26, -12); c.strokeStyle = OUT; c.lineWidth = 2; c.stroke();
  c.restore();
}

// ---------- prateleira ----------
function shelf(c, s, t){
  if(s.look === 'stall') return stall(c, s, t);
  if(CEN.ok) return shelf2(c, s);
  const x = s.x, y = s.y;
  // painel do fundo, base com faixa colorida e uma tábua no meio
  box(c, x + .04, y + .08, 1.92, .14, 62, '#F3D3A0', '#D9A563', '#C08A4B');
  box(c, x + .04, y + .22, 1.92, .7, 14, '#F7DDB0', '#E4A95E', '#C9904C');
  const fr = [P(x + .04, y + .92, 3), P(x + 1.96, y + .92, 3), P(x + 1.96, y + .92, 11), P(x + .04, y + .92, 11)];
  poly(c, fr, '#2FA8EC');
  // produtos de cima (na tábua) e de baixo (na base)
  box(c, x + .04, y + .22, 1.92, .42, 5, '#F7DDB0', '#E4A95E', '#C9904C', 36);
  const st = Math.max(0, s.stock - (s.hideN || 0));   // (os que ainda estão voando até a prateleira não aparecem)
  for(let i = 4; i < st; i++){ const [ix, iy] = P(x + .3 + (i - 4) * .46, y + .43, 41); item(c, s.item, ix, iy - 8, 20); }
  for(let i = 0; i < Math.min(4, st); i++){ const [ix, iy] = P(x + .3 + i * .46, y + .62, 14); item(c, s.item, ix, iy - 8, 21); }
  // plaquinha com o produto
  const [px, py] = P(x + 1, y + .92, 8);
  plate(c, px, py, s.item);
  if(s.stock === 0){ const [qx, qy] = P(x + 1, y + .5, 70); c.font = '800 13px Nunito, sans-serif'; c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = '#fff'; c.strokeText('VAZIA', qx, qy); c.fillStyle = '#DC2626'; c.fillText('VAZIA', qx, qy); }
}
// ---------- caixa registradora ----------
function register(c, r, t, cash){
  if(CEN.ok) return register2(c, r, cash);
  box(c, r.x + .05, r.y + .1, .9, .8, 26, '#5BC0EB', '#2F86C4', '#246DA3');
  box(c, r.x + .25, r.y + .3, .5, .45, 14, '#4B5563', '#374151', '#1F2937', 26);
  const [sx, sy] = P(r.x + .5, r.y + .5, 40);
  rr(c, sx - 10, sy - 12, 20, 10, 2, '#9EF3A0', OUT, 1.5);
  c.fillStyle = '#14532D'; c.font = '800 7px Nunito, sans-serif'; c.textAlign = 'center'; c.fillText('R$', sx, sy - 4.5);
  // pilha de dinheiro ao lado
  if(cash > 0){
    const n = Math.min(12, Math.ceil(cash / 8));
    for(let i = 0; i < n; i++){
      const [bx, by] = P(r.x + .2 + (i % 2) * .3, r.y + 1.15 + ((i >> 1) % 2) * .25, 3 + Math.floor(i / 4) * 5);
      c.save(); c.translate(bx, by); c.scale(1, .55); c.rotate(-.5); rr(c, -11, -6, 22, 12, 2, '#4DB33D', OUT, 1.5); ell(c, 0, 0, 3, 3, '#2E8B2E'); c.restore();
    }
  }
}
// ---------- máquina ----------
const MACHINE_COLOR = {bombom:'#DB2777', pipoca:'#E8343F', suco:'#FF9F1C', iogurte:'#F472B6', farinha:'#C2A878', cafe:'#7A4520', geleia:'#7C3AED', queijo:'#EAB308', pao:'#B45309'};
function machine(c, m, t){
  if(CEN.ok) return machine2(c, m, t);
  const col = MACHINE_COLOR[m.item] || '#64748B';
  const work = m.in > 0;
  const shake = work ? Math.sin(t * 30) * .6 : 0;
  box(c, m.x + .15, m.y + .15, 1.7, 1.5, 40, shade(col, .2), col, shade(col, -.2));
  box(c, m.x + .4, m.y + .3, 1.1, .9, 22, '#E5E7EB', '#CBD5E1', '#94A3B8', 40);
  const [wx, wy] = P(m.x + 1.85, m.y + .9, 28);
  ell(c, wx - 10 + shake, wy, 9, 9, '#DBEAFE', OUT, 2);
  if(work){ c.save(); c.translate(wx - 10, wy); c.rotate(t * 6); c.strokeStyle = col; c.lineWidth = 2.5; c.beginPath(); c.moveTo(-6, 0); c.lineTo(6, 0); c.moveTo(0, -6); c.lineTo(0, 6); c.stroke(); c.restore(); }
  const [ix, iy] = P(m.x + 1, m.y + .8, 70);
  rr(c, ix - 15, iy - 15, 30, 30, 8, '#fff', OUT, 2); item(c, m.item, ix, iy, 24);
  if(work) for(let i = 0; i < 3; i++){ const k = (t * .8 + i / 3) % 1; ell(c, ix + 14 + Math.sin(i * 2 + t) * 4, iy - 14 - k * 26, 4 + k * 5, 4 + k * 5, `rgba(255,255,255,${.7 - k * .7})`); }
  // entrada (ingrediente) e saída (produto pronto)
  const ing = MM.PRODUCTS[m.item].from;
  for(let i = 0; i < Math.min(m.in, 6); i++){ const [x2, y2] = P(m.x + .1, m.y + 1.85 - i * .0, 6 + i * 7); item(c, ing, x2 - 8, y2 - 4, 15); }
  for(let i = 0; i < Math.min(m.out, 8); i++){ const [x2, y2] = P(m.x + 1.2 + (i % 2) * .4, m.y + 1.95, 6 + Math.floor(i / 2) * 8); item(c, m.item, x2, y2 - 4, 16); }
  // barra de trabalho
  if(work){ const [bx, by] = P(m.x + 1, m.y + 1, 98); rr(c, bx - 18, by, 36, 6, 3, '#1F2937'); rr(c, bx - 18, by, 36 * m.prog, 6, 3, '#69C442'); }
}
// ---------- depósito ----------
function depot(c, d, stock, t){
  if(CEN.ok) return depot2(c, d, stock);
  box(c, d.x, d.y + .1, 1, .9, 6, '#C98F4E', '#A87136', '#8E5E2B');
  box(c, d.x + .05, d.y + .05, .9, .08, 52, '#9CA3AF', '#6B7280', '#4B5563');
  const types = Object.keys(stock).filter(k => stock[k] > 0);
  let i = 0;
  types.forEach(k => { for(let j = 0; j < Math.min(stock[k], 6) && i < 18; j++, i++){ const [x, y] = P(d.x + .25 + (i % 3) * .25, d.y + .6, 8 + Math.floor(i / 3) * 8); item(c, k, x, y - 4, 15); } });
  const [sx, sy] = P(d.x + .5, d.y + .1, 62);
  rr(c, sx - 26, sy - 9, 52, 15, 6, '#FFD23F', OUT, 1.8);
  c.fillStyle = OUT; c.font = '800 9px Nunito, sans-serif'; c.textAlign = 'center'; c.fillText('DEPÓSITO', sx, sy + 2);
}
// ---------- Alfabeto do Mercado (barraquinha das letras) ----------
function booth(c, b, t, glow){
  if(CEN.ok) return booth2(c, b, t, glow);
  if(glow){ const [gx, gy] = P(b.x + .5, b.y + .5); ell(c, gx, gy, 40 + Math.sin(t * 4) * 4, 18 + Math.sin(t * 4) * 2, 'rgba(255,210,63,.45)'); }
  box(c, b.x + .05, b.y + .05, .9, .9, 24, '#A78BFA', '#7C3AED', '#6D28D9');
  for(const [px, py] of [[b.x + .1, b.y + .9], [b.x + .9, b.y + .9], [b.x + .9, b.y + .1]]){ const a = P(px, py, 24), e = P(px, py, 58); c.strokeStyle = OUT; c.lineWidth = 4; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(e[0], e[1]); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke(); }
  // toldo listrado
  const A = P(b.x - .05, b.y + 1.05, 58), B = P(b.x + 1.05, b.y + 1.05, 58), C = P(b.x + 1.05, b.y - .05, 58), D = P(b.x - .05, b.y - .05, 58), T = P(b.x + .5, b.y + .5, 74);
  poly(c, [A, B, T], '#FF5A5F', OUT, 2); poly(c, [B, C, T], '#E8343F', OUT, 2);
  c.save(); c.beginPath(); c.moveTo(A[0], A[1]); c.lineTo(B[0], B[1]); c.lineTo(T[0], T[1]); c.closePath(); c.clip();
  c.fillStyle = '#fff'; for(let k = 0; k < 5; k++){ const p1 = P(b.x - .05 + k * .24, b.y + 1.05, 58); c.beginPath(); c.moveTo(p1[0], p1[1]); c.lineTo(T[0], T[1]); c.lineTo(p1[0] + 7, p1[1] - 3); c.fill(); }
  c.restore(); poly(c, [A, B, T], null, OUT, 2);
  // letras no balcão
  const cols = ['#E8343F', '#2F7DE1', '#22A447'];
  'ABC'.split('').forEach((ch, i) => {
    const [lx, ly] = P(b.x + .2 + i * .3, b.y + .95, 24 + Math.sin(t * 3 + i) * 2);
    rr(c, lx - 8, ly - 18, 16, 16, 4, cols[i], OUT, 1.6);
    c.fillStyle = '#fff'; c.font = '800 12px Fredoka, Nunito, sans-serif'; c.textAlign = 'center'; c.fillText(ch, lx, ly - 6);
  });
}
function trash(c, b){
  if(CEN.ok) return trash2(c, b);
  const [x, y] = P(b.x + .5, b.y + .5);
  shadow(c, x, y, 14, 6);
  poly(c, [[x - 12, y - 30], [x + 12, y - 30], [x + 9, y], [x - 9, y]], '#2F86C4', OUT, 2.5);
  rr(c, x - 14, y - 35, 28, 7, 3, '#246DA3', OUT, 2);
  c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 2; for(const k of [-5, 0, 5]){ c.beginPath(); c.moveTo(x + k, y - 25); c.lineTo(x + k * .8, y - 5); c.stroke(); }
}
// ---------- cerca ----------
function fence(c, x, y, sides){
  if(CEN.ok) return fence2(c, x, y, sides);
  // sides: lados com vizinho de cerca (para ligar as tábuas)
  const [px, py] = P(x + .5, y + .5);
  c.lineCap = 'round';
  for(const [nx, ny] of sides){
    const [qx, qy] = P(x + .5 + nx * .5, y + .5 + ny * .5);
    for(const h of [10, 20]){ c.strokeStyle = OUT; c.lineWidth = 5; c.beginPath(); c.moveTo(px, py - h); c.lineTo(qx, qy - h); c.stroke(); c.strokeStyle = '#F4D7A1'; c.lineWidth = 3; c.stroke(); }
  }
  rr(c, px - 3.5, py - 26, 7, 27, 2.5, '#E7B972', OUT, 2);
}
// ---------- parede do fundo da loja (no lugar da cerca dos lados de trás) ----------
// o: {n: parede do lado norte (chão da loja em y+1), w: lado oeste (chão em x+1), post: quina}
const WALL = {h:52, face:'#FFF4DF', faceR:'#F2DFC0', band:'#7FD1AE', bandR:'#5FB894', cap:'#E7B972', capD:'#C98F4E', win:'#BFE6FF'};
function wall(c, x, y, o){
  if(CEN.ok) return wall2(c, x, y, o);
  const H = WALL.h, T = .14;
  const seg = (a0, a1, b0, b1, face, band, isR) => {
    // a0-a1: linha de baixo da face que aparece; b0-b1: a mesma linha recuada (espessura)
    poly(c, [P(...a0, 0), P(...a1, 0), P(...a1, H), P(...a0, H)], face, OUT, 2);
    poly(c, [P(...a0, 0), P(...a1, 0), P(...a1, 15), P(...a0, 15)], band);
    c.strokeStyle = 'rgba(58,36,20,.35)'; c.lineWidth = 1.5; c.beginPath(); const s1 = P(...a0, 15), s2 = P(...a1, 15); c.moveTo(s1[0], s1[1]); c.lineTo(s2[0], s2[1]); c.stroke();
    if(o.win){ const m0 = [a0[0] + (a1[0] - a0[0]) * .25, a0[1] + (a1[1] - a0[1]) * .25], m1 = [a0[0] + (a1[0] - a0[0]) * .75, a0[1] + (a1[1] - a0[1]) * .75];
      poly(c, [P(...m0, 24), P(...m1, 24), P(...m1, 43), P(...m0, 43)], isR ? shade(WALL.win, -.1) : WALL.win, OUT, 1.6);
      const q0 = P(...m0, 38), q1 = P(m0[0] + (m1[0] - m0[0]) * .45, m0[1] + (m1[1] - m0[1]) * .45, 28); c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 2; c.beginPath(); c.moveTo(q0[0], q0[1]); c.lineTo(q1[0], q1[1]); c.stroke(); }
    poly(c, [P(...a0, H), P(...a1, H), P(...b1, H), P(...b0, H)], WALL.cap, OUT, 2);
    poly(c, [P(...a0, H - 5), P(...a1, H - 5), P(...a1, H), P(...a0, H)], WALL.capD, OUT, 1.5);
  };
  if(o.n) seg([x, y + 1], [x + 1, y + 1], [x, y + 1 - T], [x + 1, y + 1 - T], WALL.face, WALL.band, false);
  if(o.w) seg([x + 1, y], [x + 1, y + 1], [x + 1 - T, y], [x + 1 - T, y + 1], WALL.faceR, WALL.bandR, true);
  if(o.post){ box(c, x + 1 - T, y + 1 - T, T, T, H + 2, WALL.cap, WALL.face, WALL.faceR); }
}
// sombra macia no chão em volta de um objeto (fica guardada no desenho do chão)
function contactShadow(c, x, y, w, h, k = 1){
  for(let i = 3; i >= 1; i--){
    const g = .1 * i;
    poly(c, [P(x - g, y - g * .4), P(x + w + g * .6, y - g * .4), P(x + w + g * .6, y + h + g), P(x - g, y + h + g)], `rgba(40,30,10,${.07 * k})`);
  }
}

// ---------- decoração ----------
function deco(c, d, t){
  if(CEN.ok) return deco2(c, d, t);
  const [x, y] = P(d.x, d.y);
  if(d.k === 'tree'){
    shadow(c, x, y, 20, 8, .2);
    rr(c, x - 4, y - 26, 8, 26, 3, '#8A5A2F', OUT, 2);
    ell(c, x, y - 40, 20, 18, '#3FA34D', OUT, 2.5); ell(c, x - 10, y - 30, 12, 10, '#46B556', OUT, 2.5); ell(c, x + 11, y - 31, 12, 10, '#46B556', OUT, 2.5);
    ell(c, x - 5, y - 46, 7, 4, 'rgba(255,255,255,.18)');
  }else if(d.k === 'bush'){
    ell(c, x - 6, y - 6, 10, 8, '#4CB85A', OUT, 2); ell(c, x + 6, y - 6, 10, 8, '#4CB85A', OUT, 2); ell(c, x, y - 11, 10, 8, '#5ACB67', OUT, 2);
  }else if(d.k === 'flower'){
    const col = ['#F472B6', '#FFD23F', '#fff', '#A78BFA'][d.v % 4];
    for(let i = 0; i < 3; i++){ const fx = x + (i - 1) * 7, fy = y - 2 - (i % 2) * 4; c.strokeStyle = '#3F8F3A'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(fx, fy + 6); c.lineTo(fx, fy); c.stroke(); ell(c, fx, fy, 3.2, 3.2, col, OUT, 1); ell(c, fx, fy, 1.2, 1.2, '#F59E0B'); }
  }else if(d.k === 'rock'){
    ell(c, x, y - 4, 10, 7, '#9CA3AF', OUT, 2); ell(c, x - 3, y - 7, 4, 2, 'rgba(255,255,255,.4)');
  }else if(d.k === 'lamp'){
    rr(c, x - 2, y - 56, 4, 56, 2, '#374151', OUT, 1.5); ell(c, x, y - 58, 7, 7, '#FFF3B0', OUT, 2);
  }
}
// caminhãozinho das entregas: ocupa x..x+len no eixo da rua (y no meio da faixa); a cabine vai na frente (+x)
function truck(c, x, y, len, t, moving){
  const b = moving ? Math.abs(Math.sin(t * 18)) * 1.2 : 0;
  const [sx, sy] = P(x + len / 2, y);
  shadow(c, sx, sy + 4, 46, 14, .25);
  // desenho novo (lote 10): andando, alterna as rodas A/B
  if(CEN.ok && MM.CEN.p['caminhao-a']){ pic(c, moving && Math.sin(t * 22) > 0 ? 'caminhao-b' : 'caminhao-a', sx, sy + 13 - b, .16); return; }
  c.save(); c.translate(0, -b);
  // rodas de trás (atrás da carroceria)
  for(const k of [.45, len - .45]){ const [wx, wy] = P(x + k, y - .36); ell(c, wx, wy - 5, 6, 6, '#1F2937', OUT, 2); }
  // carroceria
  box(c, x, y - .36, len - .78, .72, 40, '#FFFFFF', '#F1F5F9', '#CBD5E1', 6);
  poly(c, [P(x, y + .36, 18), P(x + len - .78, y + .36, 18), P(x + len - .78, y + .36, 26), P(x, y + .36, 26)], '#22A447');
  // caixa desenhada na lateral
  const [bx, by] = P(x + (len - .78) / 2, y + .36, 32); rr(c, bx - 9, by - 7, 18, 13, 2, '#E9B949', OUT, 1.5); c.strokeStyle = OUT; c.lineWidth = 1.2; c.beginPath(); c.moveTo(bx, by - 7); c.lineTo(bx, by + 6); c.stroke();
  // cabine
  box(c, x + len - .76, y - .34, .76, .68, 30, '#FDBA74', '#F97316', '#EA580C', 6);
  poly(c, [P(x + len, y - .26, 20), P(x + len, y + .26, 20), P(x + len, y + .22, 31), P(x + len, y - .22, 31)], '#BFE6FF', OUT, 1.5);
  poly(c, [P(x + len - .7, y + .34, 22), P(x + len - .2, y + .34, 22), P(x + len - .2, y + .34, 31), P(x + len - .7, y + .34, 31)], '#BFE6FF', OUT, 1.5);
  // rodas da frente
  for(const k of [.45, len - .45]){ const [wx, wy] = P(x + k, y + .36); ell(c, wx, wy - 5, 7, 7, '#1F2937', OUT, 2); ell(c, wx, wy - 5, 2.6, 2.6, '#9CA3AF'); }
  c.restore();
}
// barraquinha da feira (1 quadradinho): balcão, toldo e os produtos em cima
function stall(c, s, t){
  const x = s.x, y = s.y, [bx, by] = P(x + 1, y + 1);
  if(!pic(c, 'barraca-feira', bx, by, .25)){
    box(c, x + .08, y + .2, .84, .7, 22, '#E7C48A', '#C99A5B', '#B07F45');
    for(const [px, py] of [[x + .12, y + .88], [x + .88, y + .88], [x + .88, y + .12]]){ const a = P(px, py, 22), e = P(px, py, 54); c.strokeStyle = OUT; c.lineWidth = 4; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(e[0], e[1]); c.stroke(); c.strokeStyle = '#D9A563'; c.lineWidth = 2; c.stroke(); }
    const A = P(x - .05, y + 1.05, 54), B = P(x + 1.05, y + 1.05, 54), C = P(x + 1.05, y - .05, 54), T = P(x + .5, y + .5, 68);
    poly(c, [A, B, T], '#4ADE80', OUT, 2); poly(c, [B, C, T], '#22A447', OUT, 2);
    c.save(); c.beginPath(); c.moveTo(A[0], A[1]); c.lineTo(B[0], B[1]); c.lineTo(T[0], T[1]); c.closePath(); c.clip();
    c.fillStyle = '#fff'; for(let k = 0; k < 5; k++){ const p1 = P(x - .05 + k * .24, y + 1.05, 54); c.beginPath(); c.moveTo(p1[0], p1[1]); c.lineTo(T[0], T[1]); c.lineTo(p1[0] + 7, p1[1] - 3); c.fill(); }
    c.restore(); poly(c, [A, B, T], null, OUT, 2);
  }
  const st = Math.max(0, s.stock - (s.hideN || 0));
  for(let i = 0; i < Math.min(st, 6); i++){ const [ix, iy] = P(x + .28 + (i % 3) * .24, y + .62 - Math.floor(i / 3) * .2, 24 + Math.floor(i / 3) * 5); item(c, s.item, ix, iy - 5, 15); }
  const [px, py] = P(x + .5, y + 1, 4);
  plate(c, px, py, s.item);
  if(s.stock === 0){ const [qx, qy] = P(x + .5, y + .5, 78); c.font = '800 12px Nunito, sans-serif'; c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = '#fff'; c.strokeText('VAZIA', qx, qy); c.fillStyle = '#DC2626'; c.fillText('VAZIA', qx, qy); }
}
// plaquinha da prateleira: figura do produto, ou o nome escrito (BANANA) quando a criança já lê palavras
const LABEL = {words:null};   // o jogo põe aqui {banana:'BANANA', ...} depois do 1º nível do desafio
function plate(c, px, py, it){
  const w = LABEL.words && LABEL.words[it];
  if(!w){ rr(c, px - 15, py - 9, 30, 15, 5, '#FFD23F', OUT, 1.6); item(c, it, px, py - 1.5, 13); return; }
  c.font = '800 10px Nunito, sans-serif';
  const tw = Math.max(30, c.measureText(w).width + 12);
  rr(c, px - tw / 2, py - 10, tw, 16, 5, '#FFD23F', OUT, 1.6);
  c.fillStyle = '#7C2D12'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(w, px, py - 1.5); c.textBaseline = 'alphabetic';
}
// carrinho da rua (x..x+len no eixo da rua, y no meio da faixa); a frente vai para +x
function car(c, x, y, len, col, t, moving, kind){
  const key = 'carro-' + (kind || 'a'), [sx, sy] = P(x + len / 2, y);
  shadow(c, sx, sy + 3, 30, 10, .25);
  if(CEN.ok && MM.CEN.p[key]){ pic(c, key, sx, sy + 10 - (moving ? Math.abs(Math.sin(t * 20)) : 0), .14, false); return; }
  const b = moving ? Math.abs(Math.sin(t * 20)) * .8 : 0;
  c.save(); c.translate(0, -b);
  for(const k of [.35, len - .35]){ const [wx, wy] = P(x + k, y - .3); ell(c, wx, wy - 4, 5, 5, '#1F2937', OUT, 1.8); }
  box(c, x, y - .3, len, .6, 12, shade(col, .25), col, shade(col, -.2), 4);
  box(c, x + .3, y - .26, len - .75, .52, 11, '#E0F2FE', '#BFE6FF', '#93C5FD', 16);
  box(c, x + .3, y - .26, len - .75, .52, 3, shade(col, .3), col, shade(col, -.2), 27);
  for(const k of [.35, len - .35]){ const [wx, wy] = P(x + k, y + .3); ell(c, wx, wy - 4, 5.5, 5.5, '#1F2937', OUT, 1.8); ell(c, wx, wy - 4, 2, 2, '#9CA3AF'); }
  const [hx, hy] = P(x + len, y + .15, 9); ell(c, hx, hy, 2.4, 2.4, '#FFF3B0', OUT, 1);
  c.restore();
}
// semáforo de pedestre: bonequinho vermelho (parado) ou verde (andando), com a contagem no verde
function trafficLight(c, x, y, walk, left, side){
  // desenho novo (lote 12): acende por cima a luz certa (centros medidos na imagem 128x448)
  if(CEN.ok && MM.CEN.p['semaforo']){
    const k = .18, at = (ix, iy) => [x + (ix - 64) * k, y + 2 - (448 - iy) * k];
    pic(c, 'semaforo', x, y + 2, k);
    const [lx, ly] = walk ? at(45.8, 99.4) : at(45.2, 44.1), col = walk ? '#4ADE80' : '#FF4D4D';
    ell(c, lx, ly, 7, 7, walk ? 'rgba(74,222,128,.35)' : 'rgba(255,77,77,.35)');
    ell(c, lx, ly, 3.6, 3.6, col, OUT, 1);
    ell(c, lx - 1, ly - 1, 1.2, 1.2, 'rgba(255,255,255,.85)');
    if(walk && left <= 5){ c.font = '800 9px Nunito, sans-serif'; c.textAlign = 'center'; c.lineWidth = 2.5; c.strokeStyle = OUT; c.strokeText(Math.ceil(left), lx + 12, ly + 3); c.fillStyle = '#FFE45C'; c.fillText(Math.ceil(left), lx + 12, ly + 3); }
    return;
  }
  rr(c, x - 2, y - 58, 4, 58, 2, '#374151', OUT, 1.5); rr(c, x - 9, y - 84, 18, 30, 5, '#1F2937', OUT, 2);
  const cx = x, top = y - 80;
  ell(c, cx, top + 6, 6, 6, walk ? '#3F1D1D' : '#EF4444', OUT, 1);
  ell(c, cx, top + 19, 6, 6, walk ? '#22C55E' : '#14301F', OUT, 1);
  c.fillStyle = '#fff';
  if(walk){ ell(c, cx, top + 15.5, 1.3, 1.3, '#fff'); c.fillRect(cx - .8, top + 17, 1.6, 3); c.fillRect(cx - 2.2, top + 20, 1.3, 2.4); c.fillRect(cx + .9, top + 20, 1.3, 2.4); }
  else { ell(c, cx, top + 2.5, 1.3, 1.3, '#fff'); c.fillRect(cx - .8, top + 4, 1.6, 4); c.fillRect(cx - 1.6, top + 8, 1.2, 2.4); c.fillRect(cx + .4, top + 8, 1.2, 2.4); }
  if(walk && left <= 5){ c.font = '800 9px Nunito, sans-serif'; c.textAlign = 'center'; c.lineWidth = 2.5; c.strokeStyle = OUT; c.strokeText(Math.ceil(left), cx + 12, top + 22); c.fillStyle = '#FFE45C'; c.fillText(Math.ceil(left), cx + 12, top + 22); }
}
// brinquedos da pracinha (imagem se houver; senão desenhados aqui)
function parkItem(c, it, t){
  const key = it.k, [bx, by] = P(it.x + it.w, it.y + it.h), [cx, cy] = P(it.x + it.w / 2, it.y + it.h / 2);
  if(CEN.ok && MM.CEN.p[key]){ pic(c, key, bx, by, .25); if(key === 'fonte') fountainWater(c, cx, cy - 22, t); return; }
  if(key === 'fonte'){
    shadow(c, cx, cy + 4, 40, 16, .2);
    ell(c, cx, cy, 38, 19, '#CBD5E1', OUT, 2.5); ell(c, cx, cy - 2, 31, 14, '#5BC0EB');
    rr(c, cx - 4, cy - 26, 8, 24, 3, '#E2E8F0', OUT, 2); ell(c, cx, cy - 27, 11, 5, '#CBD5E1', OUT, 2);
    fountainWater(c, cx, cy, t);
  }else if(key === 'balanco'){
    const [a1, a2] = [P(it.x + .1, it.y + .5), P(it.x + it.w - .1, it.y + .5)];
    c.strokeStyle = OUT; c.lineWidth = 5; c.lineCap = 'round';
    for(const q of [a1, a2]){ c.beginPath(); c.moveTo(q[0] - 9, q[1]); c.lineTo(q[0], q[1] - 48); c.lineTo(q[0] + 9, q[1]); c.stroke(); }
    c.beginPath(); c.moveTo(a1[0], a1[1] - 48); c.lineTo(a2[0], a2[1] - 48); c.stroke();
    c.strokeStyle = '#E8343F'; c.lineWidth = 3;
    for(const q of [a1, a2]){ c.beginPath(); c.moveTo(q[0] - 9, q[1]); c.lineTo(q[0], q[1] - 48); c.lineTo(q[0] + 9, q[1]); c.stroke(); }
    c.beginPath(); c.moveTo(a1[0], a1[1] - 48); c.lineTo(a2[0], a2[1] - 48); c.stroke();
    // dois assentos balançando
    for(let i = 0; i < 2; i++){ const k = (i + 1) / 3, tx = a1[0] + (a2[0] - a1[0]) * k, ty = a1[1] + (a2[1] - a1[1]) * k - 48, sw = Math.sin(t * 2.4 + i * 1.7) * .35;
      c.save(); c.translate(tx, ty); c.rotate(sw); c.strokeStyle = '#6B7280'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-5, 0); c.lineTo(-5, 34); c.moveTo(5, 0); c.lineTo(5, 34); c.stroke(); rr(c, -8, 33, 16, 5, 2, '#FFD23F', OUT, 1.5); c.restore(); }
  }else if(key === 'escorregador'){
    shadow(c, cx, cy + 3, 22, 9, .2);
    const top = [cx - 8, cy - 46];
    poly(c, [[cx - 14, cy + 2], [cx - 10, cy + 2], [top[0] + 2, top[1]], [top[0] - 2, top[1]]], '#2F7DE1', OUT, 2);
    rr(c, top[0] - 8, top[1] - 6, 16, 8, 3, '#2F7DE1', OUT, 2);
    poly(c, [[top[0] + 6, top[1] - 2], [top[0] + 10, top[1] + 2], [cx + 22, cy + 6], [cx + 16, cy + 8]], '#F59E0B', OUT, 2);
  }else if(key === 'banco'){
    shadow(c, cx, cy + 2, 18, 7, .2);
    box(c, it.x + .15, it.y + .35, .7, .3, 9, '#C98F4E', '#A87136', '#8E5E2B');
    box(c, it.x + .15, it.y + .3, .7, .08, 16, '#C98F4E', '#A87136', '#8E5E2B', 9);
  }
}
function fountainWater(c, x, y, t){
  for(let i = 0; i < 6; i++){ const k = (t * 1.2 + i / 6) % 1, a = i * Math.PI / 3; ell(c, x + Math.cos(a) * k * 18, y - 30 + k * 26 - Math.sin(k * Math.PI) * 10, 2.2, 2.2, `rgba(191,230,255,${1 - k})`); }
}
// loja do outro lado da rua (2x2): prédio com toldo e o nome escrito em cima
function shop(c, p, t){
  const [bx, by] = P(p.x + p.w, p.y + p.h), key = {deco:'loja-enfeites', house:'loja-casas', car:'loja-carros'}[p.shop] || 'loja-acessorios';
  if(!pic(c, key, bx, by, .25)){
    const col = p.shop === 'deco' ? '#F472B6' : '#2F7DE1';
    box(c, p.x + .1, p.y + .1, p.w - .2, p.h - .2, 56, '#FFF4DF', '#FDE7C3', '#F2DFC0');
    box(c, p.x + .05, p.y + .05, p.w - .1, p.h - .1, 8, shade(col, .2), col, shade(col, -.2), 56);
    // vitrine e porta na frente (lado de baixo, à esquerda)
    const y1 = p.y + p.h - .1;
    poly(c, [P(p.x + .3, y1, 14), P(p.x + 1, y1, 14), P(p.x + 1, y1, 40), P(p.x + .3, y1, 40)], '#BFE6FF', OUT, 1.8);
    poly(c, [P(p.x + 1.2, y1, 0), P(p.x + 1.7, y1, 0), P(p.x + 1.7, y1, 36), P(p.x + 1.2, y1, 36)], '#9C6B3C', OUT, 1.8);
    // toldo listrado
    const A = P(p.x + .1, y1 + .35, 44), B = P(p.x + p.w - .1, y1 + .35, 44), C2 = P(p.x + p.w - .1, y1, 54), D = P(p.x + .1, y1, 54);
    poly(c, [A, B, C2, D], col, OUT, 2);
    c.save(); c.beginPath(); c.moveTo(A[0], A[1]); c.lineTo(B[0], B[1]); c.lineTo(C2[0], C2[1]); c.lineTo(D[0], D[1]); c.closePath(); c.clip();
    c.fillStyle = '#fff'; for(let k = 0; k < 6; k++){ const a = P(p.x + .1 + k * .32, y1 + .35, 44), b = P(p.x + .1 + k * .32, y1, 54); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(a[0] + 6, a[1] - 3); c.lineTo(b[0] + 6, b[1] - 3); c.lineTo(b[0], b[1]); c.fill(); }
    c.restore(); poly(c, [A, B, C2, D], null, OUT, 2);
    // vitrine com o que vende
    const [vx, vy] = P(p.x + .65, y1, 27);
    if(p.shop === 'deco'){ ell(c, vx, vy, 5, 5, '#FFD23F', OUT, 1.2); ell(c, vx + 7, vy + 3, 5, 5, '#F472B6', OUT, 1.2); }
    else accessory(c, 'oculos', vx, vy, .55, 'front');
  }
  // placa com o nome da loja (para ler)
  const [sx, sy] = P(p.x + p.w / 2, p.y + p.h / 2, 84);
  c.font = '800 11px Fredoka, Nunito, sans-serif';
  const w = c.measureText(p.sign).width + 16;
  rr(c, sx - w / 2, sy - 9, w, 18, 6, '#FFE7A8', OUT, 2);
  c.fillStyle = '#7C2D12'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(p.sign, sx, sy + 1); c.textBaseline = 'alphabetic';
}
// placa com nome em cima de um prédio
function roofSign(c, x, y, text){
  c.font = '800 11px Fredoka, Nunito, sans-serif';
  const w = c.measureText(text).width + 16;
  rr(c, x - w / 2, y - 9, w, 18, 6, '#FFE7A8', OUT, 2);
  c.fillStyle = '#7C2D12'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, x, y + 1); c.textBaseline = 'alphabetic';
}
// Usina Turbo e Galpão (2x2) do Bairro das Fábricas
function building(c, p, t, working){
  const [bx, by] = P(p.x + p.w, p.y + p.h), key = p.kind === 'turbo' ? 'usina-turbo' : 'galpao';
  if(!pic(c, key, bx, by, .25)){
    if(p.kind === 'turbo'){
      box(c, p.x + .2, p.y + .2, p.w - .4, p.h - .4, 46, '#E5E7EB', '#CBD5E1', '#94A3B8');
      box(c, p.x + .3, p.y + .3, .5, .5, 40, '#9CA3AF', '#6B7280', '#4B5563', 46);
      const [ix, iy] = P(p.x + 1.1, p.y + p.h - .2, 28);
      poly(c, [[ix - 4, iy - 12], [ix + 6, iy - 12], [ix + 1, iy - 2], [ix + 7, iy - 2], [ix - 5, iy + 12], [ix - 1, iy + 1], [ix - 7, iy + 1]], '#FFD23F', OUT, 2);
    }else{
      box(c, p.x + .1, p.y + .1, p.w - .2, p.h - .2, 40, '#C98F4E', '#B5352C', '#9A2C24');
      const A = P(p.x + .05, p.y + p.h - .05, 40), B = P(p.x + p.w - .05, p.y + p.h - .05, 40), C2 = P(p.x + p.w - .05, p.y + .05, 40), T1 = P(p.x + .05, p.y + p.h / 2, 64), T2 = P(p.x + p.w - .05, p.y + p.h / 2, 64);
      poly(c, [A, B, T2, T1], '#7A4A2A', OUT, 2); poly(c, [B, C2, T2], '#5E3820', OUT, 2);
      const [dx, dy] = P(p.x + 1, p.y + p.h - .1, 0); rr(c, dx - 10, dy - 28, 20, 28, 3, '#FFF4DF', OUT, 1.8);
      c.strokeStyle = '#B5352C'; c.lineWidth = 2; c.beginPath(); c.moveTo(dx - 10, dy - 28); c.lineTo(dx + 10, dy); c.moveTo(dx + 10, dy - 28); c.lineTo(dx - 10, dy); c.stroke();
    }
  }
  if(p.kind === 'turbo' && working){ const [sx, sy] = CEN.ok && MM.CEN.p[key] ? P(p.x + 1.45, p.y + .55, 118) : P(p.x + .55, p.y + .55, 90); for(let i = 0; i < 3; i++){ const k = (t * .7 + i / 3) % 1; ell(c, sx + Math.sin(i * 2 + t) * 4, sy - k * 30, 4 + k * 6, 4 + k * 6, `rgba(255,255,255,${.75 - k * .75})`); } }
  const img = CEN.ok && MM.CEN.p[key], [sx, sy] = P(p.x + p.w / 2, p.y + p.h / 2, img ? (p.kind === 'turbo' ? 118 : 128) : (p.kind === 'turbo' ? 92 : 82));
  roofSign(c, sx, sy, p.sign);
}
// enfeites grandes (comprados no Bairro das Fábricas): estátua, coreto e roda-gigante
function landmark(c, p, t){
  const [bx, by] = P(p.x + p.w, p.y + p.h), [cx, cy] = P(p.x + p.w / 2, p.y + p.h / 2);
  if(p.look === 'estatua'){
    shadow(c, cx, cy + 3, 18, 7, .25);
    box(c, p.x + .2, p.y + .2, .6, .6, 16, '#E5E7EB', '#CBD5E1', '#94A3B8');
    // o Tio Tatá dourado em cima do pedestal
    if(SPR.ok && castOf('macaco')){ c.save(); c.filter = 'sepia(1) saturate(3.2) hue-rotate(-12deg) brightness(1.08)'; sprite(c, 'macaco', cx, cy - 16, {t:0, mode:'idle', dir:1, h:62}); c.restore(); }
    return;
  }
  if(pic(c, p.look === 'roda' ? 'roda-gigante' : 'coreto', bx, by, .25)) return;
  if(p.look === 'coreto'){
    shadow(c, cx, cy + 4, 40, 16, .2);
    poly(c, [P(p.x + .2, p.y + 1), P(p.x + 1, p.y + .2), P(p.x + 1.8, p.y + 1), P(p.x + 1, p.y + 1.8)].map(([x, y]) => [x, y - 8]), '#F7DDB0', OUT, 2);
    for(const [px, py] of [[p.x + .35, p.y + 1], [p.x + 1, p.y + 1.65], [p.x + 1.65, p.y + 1]]){ const a = P(px, py, 8), e = P(px, py, 50); c.strokeStyle = OUT; c.lineWidth = 4; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(e[0], e[1]); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke(); }
    const T = P(p.x + 1, p.y + 1, 72), ring = [[p.x + .1, p.y + 1], [p.x + 1, p.y + 1.9], [p.x + 1.9, p.y + 1]].map(([x, y]) => P(x, y, 50));
    poly(c, [ring[0], ring[1], T], '#E8343F', OUT, 2); poly(c, [ring[1], ring[2], T], '#B91C1C', OUT, 2);
    return;
  }
  // roda-gigante girando
  const hub = [cx, cy - 70], R = 52, a0 = t * .35;
  shadow(c, cx, cy + 6, 60, 22, .2);
  c.strokeStyle = OUT; c.lineWidth = 5; c.beginPath(); c.moveTo(cx - 34, cy); c.lineTo(hub[0], hub[1]); c.lineTo(cx + 34, cy); c.stroke();
  c.strokeStyle = '#9CA3AF'; c.lineWidth = 3; c.stroke();
  ell(c, hub[0], hub[1], R, R, null, OUT, 5); ell(c, hub[0], hub[1], R, R, null, '#F472B6', 3);
  for(let i = 0; i < 8; i++){ const a = a0 + i * Math.PI / 4; c.strokeStyle = '#E5E7EB'; c.lineWidth = 2; c.beginPath(); c.moveTo(hub[0], hub[1]); c.lineTo(hub[0] + Math.cos(a) * R, hub[1] + Math.sin(a) * R); c.stroke(); }
  for(let i = 0; i < 8; i++){ const a = a0 + i * Math.PI / 4, gx = hub[0] + Math.cos(a) * R, gy = hub[1] + Math.sin(a) * R; rr(c, gx - 7, gy, 14, 10, 4, ['#E8343F', '#2F7DE1', '#22A447', '#F59E0B'][i % 4], OUT, 1.6); }
  ell(c, hub[0], hub[1], 6, 6, '#FFD23F', OUT, 2);
}
// ---------- casa e carro do Tio Tatá (terreno 3x3 ao lado do mercado) ----------
const HOUSE_LOOK = {
  casa_media:  {wall:'#FFF4DF', side:'#F2DFC0', roof:'#E8343F', roofD:'#B91C1C', h:34, floors:1},
  casa_fazenda:{wall:'#C98F4E', side:'#A87136', roof:'#7A4A2A', roofD:'#5E3820', h:32, floors:1, porch:true},
  casa_alta:   {wall:'#FFFFFF', side:'#E5E7EB', roof:'#2F7DE1', roofD:'#1D4ED8', h:56, floors:2},
  casa_rica:   {wall:'#FDE7C3', side:'#F2D3A0', roof:'#6B7280', roofD:'#4B5563', h:60, floors:2, cols:true},
  casa_luxo:   {wall:'#F8FAFC', side:'#CBD5E1', roof:'#1F2937', roofD:'#111827', h:58, floors:2, flat:true, pool:true},
};
function houseAt(c, id, x, y, w, d, t){
  const L = HOUSE_LOOK[id] || HOUSE_LOOK.casa_media;
  if(L.pool){ poly(c, [P(x + w - .2, y + .1), P(x + w + .7, y + .1), P(x + w + .7, y + d - .2), P(x + w - .2, y + d - .2)], '#5BC0EB', OUT, 2); }
  box(c, x, y, w, d, L.h, L.wall, L.wall, L.side);
  // janelas e porta (frente-esquerda) e janelas do lado
  const fy = y + d;
  for(let f = 0; f < L.floors; f++) for(let i = 0; i < 2; i++){ const x0 = x + .25 + i * (w - .9); poly(c, [P(x0, fy, 10 + f * 24), P(x0 + .4, fy, 10 + f * 24), P(x0 + .4, fy, 22 + f * 24), P(x0, fy, 22 + f * 24)], '#BFE6FF', OUT, 1.4); }
  const dx = x + w / 2 - .2; poly(c, [P(dx, fy, 0), P(dx + .4, fy, 0), P(dx + .4, fy, 18), P(dx, fy, 18)], '#9C6B3C', OUT, 1.6);
  for(let f = 0; f < L.floors; f++){ const y0 = y + .4; poly(c, [P(x + w, y0, 10 + f * 24), P(x + w, y0 + .45, 10 + f * 24), P(x + w, y0 + .45, 22 + f * 24), P(x + w, y0, 22 + f * 24)], '#A5D8F3', OUT, 1.4); }
  if(L.cols) for(const k of [.15, w - .15]){ const a = P(x + k, fy + .05, 0), e = P(x + k, fy + .05, L.h); c.strokeStyle = OUT; c.lineWidth = 5; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(e[0], e[1]); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 3; c.stroke(); }
  if(L.porch) box(c, x - .05, y + d - .05, w + .1, .45, 4, '#B07F45', '#9C6B3C', '#7A4A2A');
  // telhado
  if(L.flat){ box(c, x - .08, y - .08, w + .16, d + .16, 6, L.roof, L.roof, L.roofD, L.h); return; }
  const A = P(x - .1, y + d + .1, L.h), B = P(x + w + .1, y + d + .1, L.h), C2 = P(x + w + .1, y - .1, L.h), T1 = P(x - .1, y + d / 2, L.h + 26), T2 = P(x + w + .1, y + d / 2, L.h + 26);
  poly(c, [A, B, T2, T1], L.roof, OUT, 2); poly(c, [B, C2, T2], L.roofD, OUT, 2);
}
const CAR_LOOK = {carro_popular:{len:1.5, h:10, cab:10, col:'#E5E7EB'}, carro_eletrico:{len:1.6, h:10, cab:11, col:'#0EA5E9', bolt:true},
  caminhonete:{len:2.1, h:15, cab:12, col:'#1F2937', bed:true}, esportivo:{len:1.9, h:7, cab:7, col:'#E8343F', low:true}, supercarro:{len:2, h:6, cab:6, col:'#FACC15', low:true, wedge:true}};
// carro em coordenadas do mundo (x..x+len no eixo x)
function carAt(c, id, x, y, t){
  const L = CAR_LOOK[id] || CAR_LOOK.carro_popular, col = L.col, len = L.len;
  const [sx, sy] = P(x + len / 2, y); shadow(c, sx, sy + 3, len * 20, 10, .25);
  for(const k of [.35, len - .35]){ const [wx, wy] = P(x + k, y - .32); ell(c, wx, wy - 4, 5.5, 5.5, '#1F2937', OUT, 1.8); }
  box(c, x, y - .33, len, .66, L.h, shade(col, .25), col, shade(col, -.2), 4);
  if(L.bed){ box(c, x, y - .3, len * .42, .6, 4, '#374151', shade(col, -.1), shade(col, -.3), 4 + L.h); box(c, x + len * .45, y - .28, len * .5, .56, L.cab, '#E0F2FE', '#BFE6FF', '#93C5FD', 4 + L.h); box(c, x + len * .45, y - .28, len * .5, .56, 3, shade(col, .3), col, shade(col, -.2), 4 + L.h + L.cab); }
  else { const c0 = L.wedge ? .5 : .3; box(c, x + c0, y - .27, len - c0 - .45, .54, L.cab, '#E0F2FE', '#BFE6FF', '#93C5FD', 4 + L.h); box(c, x + c0, y - .27, len - c0 - .45, .54, 3, shade(col, .3), col, shade(col, -.2), 4 + L.h + L.cab); }
  if(L.low){ const [ax, ay] = P(x + .05, y, 4 + L.h + 4); rr(c, ax - 8, ay - 3, 14, 4, 2, OUT); }
  if(L.bolt){ const [bx, by] = P(x + len / 2, y + .33, 10); poly(c, [[bx - 2, by - 6], [bx + 3, by - 6], [bx, by - 1], [bx + 3, by - 1], [bx - 3, by + 6], [bx - 1, by + 1], [bx - 4, by + 1]], '#FFD23F', OUT, 1); }
  for(const k of [.35, len - .35]){ const [wx, wy] = P(x + k, y + .33); ell(c, wx, wy - 4, 6, 6, '#1F2937', OUT, 1.8); ell(c, wx, wy - 4, 2.4, 2.4, '#9CA3AF'); }
  const [hx, hy] = P(x + len, y + .15, 4 + L.h - 2); ell(c, hx, hy, 2.4, 2.4, '#FFF3B0', OUT, 1);
}
// terreno: grama cercada, a casa e o carro na entrada
function home(c, p, house, t){
  const [bx, by] = P(p.x + p.w, p.y + p.h);
  if(!house){ const [cx, cy] = P(p.x + p.w / 2, p.y + p.h / 2); c.font = '800 10px Nunito, sans-serif'; c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = '#fff'; c.strokeText('Terreno à venda', cx, cy); c.fillStyle = '#7C2D12'; c.fillText('Terreno à venda', cx, cy); }
  else if(!pic(c, house.replace('_', '-'), bx, by, .25 * p.w / 3)) houseAt(c, house, p.x + .35, p.y + .35, p.w - .7, p.h - .85, t);
}
function homeCar(c, p, car, t){ if(!car) return; const [bx, by] = P(p.x + 2.6, p.y + p.h + 1.35); if(!pic(c, car.replace('_', '-'), bx, by, .24)) carAt(c, car, p.x + .4, p.y + p.h + .7, t); }
// ---------- jardim do terreno: cerca branca, portão, pergolado do carro e enfeites ----------
function picket(c, x0, y0, x1, y1){
  // com imagem: meio lado por vez, em tamanho menor (cerca baixinha); ao longo de y a imagem é espelhada
  if(CEN.ok && MM.CEN.p['cerca-branca']){ for(const k of [.5, 1]){ const [ex, ey] = P(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k); pic(c, 'cerca-branca', y0 === y1 ? ex - 16 : ex + 16, ey, .125, y0 !== y1); } return; }
  const rail = z => { const a = P(x0, y0, z), b = P(x1, y1, z); c.lineCap = 'round'; c.strokeStyle = OUT; c.lineWidth = 4; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); c.strokeStyle = '#FFFFFF'; c.lineWidth = 2.2; c.stroke(); };
  rail(5); rail(11);
  for(let i = 0; i <= 3; i++){ const k = i / 3, [px, py] = P(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k); c.fillStyle = '#FFFFFF'; c.strokeStyle = OUT; c.lineWidth = 1.3; c.beginPath(); c.moveTo(px - 2, py); c.lineTo(px - 2, py - 13); c.lineTo(px, py - 16); c.lineTo(px + 2, py - 13); c.lineTo(px + 2, py); c.closePath(); c.fill(); c.stroke(); }
}
function gatePost(c, x, y, flower){
  const [px, py] = P(x, y); rr(c, px - 4, py - 26, 8, 26, 2, '#FFFFFF', OUT, 1.6); rr(c, px - 5.5, py - 30, 11, 5, 2, '#E5E7EB', OUT, 1.4);
  if(flower){ ell(c, px, py - 33, 5, 4, '#4CB85A', OUT, 1.2); ell(c, px - 2, py - 35, 2, 2, '#F472B6'); ell(c, px + 2, py - 33, 2, 2, '#FFD23F'); }
}
// garagem do lado da casa (mesmas cores da casa), com portão de enrolar virado para o pátio
function garage(c, g, house, t){
  const L = HOUSE_LOOK[house] || HOUSE_LOOK.casa_media, x = g.x, y = g.y, w = g.w, d = g.d, H = 34;
  contactShadow(c, x, y, w, d, 1);
  { const [bx, by] = P(x + w, y + d); if(pic(c, 'garagem', bx, by, .25)) return; }
  box(c, x, y, w, d, H, L.wall, L.wall, L.side);
  // portão (na frente, virado para o pátio do carro)
  const gx0 = x + .25, gx1 = x + w - .25, fy = y + d;
  poly(c, [P(gx0, fy, 0), P(gx1, fy, 0), P(gx1, fy, 26), P(gx0, fy, 26)], '#CBD5E1', OUT, 2);
  for(let k = 4; k < 26; k += 4.4){ const a1 = P(gx0, fy, k), b1 = P(gx1, fy, k); c.strokeStyle = 'rgba(71,85,105,.55)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(a1[0], a1[1]); c.lineTo(b1[0], b1[1]); c.stroke(); }
  // janelinha do lado e luminária em cima do portão
  poly(c, [P(x + w, y + .55, 12), P(x + w, y + 1.35, 12), P(x + w, y + 1.35, 24), P(x + w, y + .55, 24)], '#BFE6FF', OUT, 1.4);
  const [lx, ly] = P(x + w / 2, fy, 30), glow = .5 + Math.sin(t * 2) * .12; ell(c, lx, ly, 8, 6, `rgba(255,214,90,${glow * .4})`); rr(c, lx - 3.5, ly - 3, 7, 5, 2, '#FDE68A', OUT, 1.2);
  // telhado (inclinado, igual ao da casa; reto se a casa for de telhado reto)
  if(L.flat){ box(c, x - .06, y - .06, w + .12, d + .12, 5, L.roof, L.roof, L.roofD, H); return; }
  const A = P(x - .08, y + d + .08, H), B = P(x + w + .08, y + d + .08, H), C2 = P(x + w + .08, y - .08, H), T1 = P(x - .08, y + d / 2, H + 18), T2 = P(x + w + .08, y + d / 2, H + 18);
  poly(c, [A, B, T2, T1], L.roof, OUT, 2); poly(c, [B, C2, T2], L.roofD, OUT, 2);
}
// carro parado no pátio (cx, cy = centro no chão)
function parkedCar(c, car, cx, cy, t){ const [bx, by] = P(cx + 1.15, cy + .63); if(!pic(c, car.replace('_', '-'), bx, by, .24)) carAt(c, car, cx - .8, cy, t); }
// um pedaço de um enfeite do jardim (r = [x, y, w, h] no mundo)
function gardenItem(c, id, r, t){
  const [x, y, w = 1, h = 1] = r, [cx, cy] = P(x + w / 2, y + h / 2);
  // com imagem (lote 16): desenha a imagem e só as partes que mexem por cima
  const img = (key, tx, ty, tw = 1, th = 1) => { const [bx, by] = P(tx + tw, ty + th); return CEN.ok && MM.CEN.p[key] && pic(c, key, bx, by, .25); };
  if(id === 'flores' && img('canteiro-flores', x, y)) return;
  if(id === 'piscina' && img('piscina', x, y, w, h)) return;
  if(id === 'cachorro' && img('casinha-cachorro', x, y)) return;
  if(id === 'lampioes' && CEN.ok && MM.CEN.p.lampiao){ const [px, py] = P(x + .1, y + .1); ell(c, px, py - 44, 12, 12, `rgba(255,214,90,${(.55 + Math.sin(t * 2.2 + x + y) * .15) * .35})`); pic(c, 'lampiao', px, py, .25); return; }
  if(id === 'churrasco' && CEN.ok && MM.CEN.p.churrasqueira && MM.CEN.p['mesa-guarda-sol']){
    img('churrasqueira', x, y); img('mesa-guarda-sol', x + 1, y);
    const [sx, sy] = P(x + .4, y + .45, 62); for(let i = 0; i < 3; i++){ const k = (t * .6 + i / 3) % 1; ell(c, sx + Math.sin(k * 6 + i) * 4, sy - k * 22, 3 + k * 5, 3 + k * 4, `rgba(226,232,240,${.7 * (1 - k)})`); }
    return;
  }
  if(id === 'cama' && CEN.ok && MM.CEN.p['cama-elastica']){ pic(c, 'cama-elastica', cx, cy + 32 * .78, .25 * .78); const k = Math.abs(Math.sin(t * 3.2)), bx = cx + 4, by = cy - 22 - k * 34; ell(c, bx, by, 7, 7, '#FFD23F', OUT, 1.6); c.strokeStyle = '#E8343F'; c.lineWidth = 2; c.beginPath(); c.arc(bx, by, 7, -.6, 1.2); c.stroke(); return; }
  if(id === 'flores'){
    poly(c, [P(x + .08, y + .15), P(x + .92, y + .15), P(x + .92, y + .85), P(x + .08, y + .85)], '#8B5E3C', OUT, 1.4);
    const cols = ['#F472B6', '#FFD23F', '#E8343F', '#A78BFA', '#FFFFFF'];
    for(let i = 0; i < 6; i++){ const fx = x + .22 + (i % 3) * .28, fy = y + .32 + Math.floor(i / 3) * .34, [px, py] = P(fx, fy), s = Math.sin(t * 2 + i + x) * .8;
      c.strokeStyle = '#3F8F3A'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(px, py); c.lineTo(px + s, py - 8); c.stroke();
      ell(c, px + s, py - 9, 3.6, 3, cols[(i + x * 2) % 5], OUT, 1); ell(c, px + s, py - 9, 1.3, 1.3, '#FDE68A'); }
  }else if(id === 'arvore'){
    deco(c, {k:'tree', x:x + .5, y:y + .55, v:3}, t); deco(c, {k:'bush', x:x + .5, y:y + 1.55, v:1}, t);
  }else if(id === 'lampioes'){
    const [px, py] = P(x + .1, y + .1); shadow(c, px, py, 7, 3, .2);
    rr(c, px - 1.8, py - 40, 3.6, 40, 1.5, '#374151', OUT, 1.2);
    const glow = .55 + Math.sin(t * 2.2 + x + y) * .15; ell(c, px, py - 44, 12, 12, `rgba(255,214,90,${glow * .35})`);
    rr(c, px - 5, py - 51, 10, 11, 3, '#FDE68A', OUT, 1.5); rr(c, px - 6, py - 53, 12, 3, 1.5, '#374151');
  }else if(id === 'cachorro'){
    shadow(c, cx, cy + 3, 26, 11, .2);
    box(c, x + .2, y + .2, .6, .6, 18, '#E8343F', '#E8343F', '#B91C1C');
    const A = P(x + .15, y + .85, 18), B = P(x + .85, y + .85, 18), C2 = P(x + .85, y + .15, 18), T1 = P(x + .15, y + .5, 30), T2 = P(x + .85, y + .5, 30);
    poly(c, [A, B, T2, T1], '#7A4A2A', OUT, 1.6); poly(c, [B, C2, T2], '#5E3820', OUT, 1.6);
    const [dx, dy] = P(x + .5, y + .8); ell(c, dx, dy - 6, 5, 6, '#3A2414');
    // cachorrinho sentado do lado, abanando o rabo
    const [gx, gy] = P(x + .2, y + 1.05), wag = Math.sin(t * 9) * 4;
    c.strokeStyle = '#A16207'; c.lineWidth = 2.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(gx + 6, gy - 5); c.lineTo(gx + 11 + wag, gy - 11); c.stroke();
    ell(c, gx, gy - 6, 7, 6, '#D6A15A', OUT, 1.5); ell(c, gx - 3, gy - 14, 5.5, 5, '#D6A15A', OUT, 1.5);
    ell(c, gx - 7, gy - 15, 2.4, 4, '#A16207', OUT, 1); ell(c, gx - 4.5, gy - 15, 1, 1, OUT); ell(c, gx - 7.6, gy - 12.5, 1.4, 1.1, OUT);
  }else if(id === 'balanco' || id === 'fonte'){
    parkItem(c, {k:id, x, y, w, h}, t);
  }else if(id === 'churrasco'){
    // churrasqueira de tijolo com fumacinha
    shadow(c, cx, cy + 4, 40, 12, .18);
    box(c, x + .1, y + .2, .6, .6, 22, '#E7A06B', '#C2410C', '#9A3412');
    box(c, x + .25, y + .3, .3, .3, 16, '#9CA3AF', '#B45309', '#92400E', 22);
    const [sx, sy] = P(x + .4, y + .45, 40); for(let i = 0; i < 3; i++){ const k = (t * .6 + i / 3) % 1; ell(c, sx + Math.sin(k * 6 + i) * 4, sy - k * 22, 3 + k * 5, 3 + k * 4, `rgba(226,232,240,${.7 * (1 - k)})`); }
    // mesa com guarda-sol
    const tx = x + 1.45, ty = y + .5, [mx, my] = P(tx, ty);
    box(c, tx - .3, ty - .3, .6, .6, 3, '#FDE68A', '#D6A15A', '#B07F45', 14);
    for(const [a, b] of [[-.25, -.25], [.25, -.25], [-.25, .25], [.25, .25]]){ const [lx, ly] = P(tx + a, ty + b); c.strokeStyle = OUT; c.lineWidth = 2; c.beginPath(); c.moveTo(lx, ly); c.lineTo(lx, ly - 14); c.stroke(); }
    c.strokeStyle = '#6B7280'; c.lineWidth = 2; c.beginPath(); c.moveTo(mx, my - 17); c.lineTo(mx, my - 46); c.stroke();
    for(let i = 0; i < 6; i++){ const a0 = i * Math.PI / 3, a1 = a0 + Math.PI / 3; c.fillStyle = i % 2 ? '#FFFFFF' : '#E8343F'; c.strokeStyle = OUT; c.lineWidth = 1.3; c.beginPath(); c.moveTo(mx, my - 54); c.lineTo(mx + Math.cos(a0) * 26, my - 44 + Math.sin(a0) * 11); c.lineTo(mx + Math.cos(a1) * 26, my - 44 + Math.sin(a1) * 11); c.closePath(); c.fill(); c.stroke(); }
  }else if(id === 'cama'){
    // cama elástica com uma bola pulando
    const R = 34, Ry = 17; shadow(c, cx, cy + 3, R + 4, Ry + 2, .2);
    for(let i = 0; i < 6; i++){ const a0 = i * Math.PI / 3 + .3, lx = cx + Math.cos(a0) * R * .9, ly = cy + Math.sin(a0) * Ry * .9; c.strokeStyle = OUT; c.lineWidth = 2.4; c.beginPath(); c.moveTo(lx, ly); c.lineTo(lx, ly - 12); c.stroke(); }
    ell(c, cx, cy - 12, R, Ry, '#2F7DE1', OUT, 2); ell(c, cx, cy - 12, R - 6, Ry - 3, '#1F2937');
    const k = Math.abs(Math.sin(t * 3.2)), [bx, by] = [cx + 4, cy - 18 - k * 34]; ell(c, cx + 4, cy - 12, 8 - k * 3, 3, 'rgba(0,0,0,.25)');
    ell(c, bx, by, 7, 7, '#FFD23F', OUT, 1.6); c.strokeStyle = '#E8343F'; c.lineWidth = 2; c.beginPath(); c.arc(bx, by, 7, -.6, 1.2); c.stroke();
  }else if(id === 'piscina'){
    box(c, x + .08, y + .08, w - .16, h - .16, 5, '#F1F5F9', '#E2E8F0', '#CBD5E1');
    poly(c, [P(x + .3, y + .3, 5), P(x + w - .3, y + .3, 5), P(x + w - .3, y + h - .3, 5), P(x + .3, y + h - .3, 5)], '#38BDF8', 'rgba(14,116,144,.7)', 1.5);
    poly(c, [P(x + .3, y + .3, 5), P(x + w - .3, y + .3, 5), P(x + w - .3, y + .5, 5), P(x + .5, y + .5, 5), P(x + .5, y + h - .3, 5), P(x + .3, y + h - .3, 5)], '#0EA5E9');
    for(let i = 0; i < 4; i++){ const k = (t * .18 + i / 4) % 1, [sx, sy] = P(x + .6 + k * (w - 1.1), y + .65 + (i % 2) * .6, 5); c.strokeStyle = `rgba(255,255,255,${.8 * Math.sin(k * Math.PI)})`; c.lineWidth = 2; c.beginPath(); c.moveTo(sx - 6, sy); c.quadraticCurveTo(sx, sy - 3, sx + 6, sy); c.stroke(); }
    const [bx, by] = P(x + w * .6 + Math.sin(t * .7) * .15, y + h * .55 + Math.cos(t * .5) * .1, 6); ell(c, bx, by, 10, 5, '#FB7185', OUT, 1.6); ell(c, bx, by, 4.5, 2.2, '#38BDF8');
    // escadinha
    const [lx, ly] = P(x + w - .3, y + .55, 5); c.strokeStyle = '#94A3B8'; c.lineWidth = 2; c.beginPath(); c.moveTo(lx - 4, ly); c.lineTo(lx - 4, ly - 12); c.quadraticCurveTo(lx - 4, ly - 16, lx, ly - 14); c.moveTo(lx + 4, ly + 2); c.lineTo(lx + 4, ly - 10); c.quadraticCurveTo(lx + 4, ly - 14, lx + 8, ly - 12); c.stroke();
  }
}
// ícone de um enfeite do jardim (o primeiro pedaço, centrado em x, y)
function gardenIcon(c, id, x, y, s){
  const it = MM.GARDEN.find(g => g.id === id); if(!it) return; const r = it.parts[0], [px, py] = P(r[0] + (r[2] || 1) / 2, r[1] + (r[3] || 1) / 2);
  c.save(); c.translate(x - px * s, y - py * s); c.scale(s, s); gardenItem(c, id, r, 0); c.restore();
}
// ícones para as lojas (desenho centrado num canvas pequeno)
function homeIcon(c, id, x, y){ c.save(); const [ox, oy] = P(1.5, 1.43); c.translate(x - ox * .5, y - oy * .5); c.scale(.5, .5); if(!pic(c, id.replace('_', '-'), P(3, 3)[0], P(3, 3)[1], .25)) houseAt(c, id, .35, .35, 2.3, 2.15, 0); c.restore(); }
function bigCar(c, id, x, y, s, t){ c.save(); const L = CAR_LOOK[id] || CAR_LOOK.carro_popular, [ox, oy] = P(L.len / 2, 0); c.translate(x - ox * s, y - oy * s); c.scale(s, s); if(!pic(c, id.replace('_', '-'), P(L.len / 2, .6)[0], P(L.len / 2, .6)[1], .2)) carAt(c, id, 0, 0, t); c.restore(); }
// letreiro do mercado (o nome que a criança escreveu)
function signboard(c, x, y, text){
  c.font = '800 13px Fredoka, Nunito, sans-serif';
  const w = Math.max(54, c.measureText(text).width + 22), h = 22, top = y - 44;
  shadow(c, x, y, w * .45, 6, .2);
  for(const k of [-1, 1]) rr(c, x + k * (w / 2 - 10) - 2.5, top + 8, 5, 38, 2, '#9C6B3C', OUT, 1.8);
  rr(c, x - w / 2, top, w, h, 6, '#FFE7A8', OUT, 2.5);
  rr(c, x - w / 2 + 3, top + 3, w - 6, h - 6, 4, null, '#E0B35A', 1.5);
  c.fillStyle = '#7C2D12'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, x, top + h / 2 + 1); c.textBaseline = 'alphabetic';
}
// placa de compra no chão
function pad(c, p, t, price, gems, afford, fill){
  const x0 = p.x + .08, y0 = p.y + .08, x1 = p.x + p.w - .08, y1 = p.y + p.h - .08;
  const pts = [P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1)];
  poly(c, pts, afford ? 'rgba(105,196,66,.32)' : 'rgba(255,255,255,.28)');
  if(fill > 0){
    const yy = y0 + (y1 - y0) * (1 - fill);
    poly(c, [P(x0, yy), P(x1, yy), P(x1, y1), P(x0, y1)], 'rgba(105,196,66,.65)');
  }
  brackets(c, x0, y0, x1, y1, t);
  c.setLineDash([9, 7]); c.lineDashOffset = -t * 20;
  poly(c, pts, null, '#fff', 3.5); c.setLineDash([]);
  const [cx, cy] = P(p.x + p.w / 2, p.y + p.h / 2);
  const bob = Math.sin(t * 3) * 2;
  const label = gems ? `${price}  💎${gems}` : `${price}`;
  c.font = '800 15px Nunito, sans-serif';
  const w = c.measureText(label).width + 34;
  rr(c, cx - w / 2, cy - 44 + bob, w, 28, 13, '#fff', OUT, 2.5);
  item(c, 'dinheiro', cx - w / 2 + 15, cy - 30 + bob, 20);
  c.fillStyle = afford ? '#15803D' : OUT; c.textAlign = 'left'; c.fillText(label, cx - w / 2 + 27, cy - 24 + bob);
}
// letra para pegar (flutuando)
const LCOL = ['#E8343F', '#2F7DE1', '#22A447', '#9225B8', '#F59E0B', '#0EA5E9', '#DB2777'];
function letter(c, L, t){
  const [x, y] = P(L.x, L.y);
  const bob = Math.sin(t * 3 + L.ph) * 4, pop = L.pop || 1;
  shadow(c, x, y, 13 * pop, 5 * pop, .25);
  c.save(); c.translate(x, y - 34 + bob); c.scale(pop, pop);
  const glow = .35 + Math.sin(t * 5 + L.ph) * .15;
  ell(c, 0, 0, 24, 24, `rgba(255,236,120,${glow})`);
  rr(c, -17, -17, 34, 34, 9, L.need ? '#FFD23F' : '#fff', OUT, 2.5);
  c.fillStyle = L.need ? OUT : LCOL[L.ch.charCodeAt(0) % LCOL.length]; c.font = '600 26px Fredoka, Nunito, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(L.ch, 0, 2); c.textBaseline = 'alphabetic';
  if(L.need){ c.font = '12px sans-serif'; c.fillText('⭐', 15, -15); }
  c.restore();
}
// seta verde que mostra o objetivo
function arrow(c, x, y, t){
  const b = Math.sin(t * 5) * 6;
  c.save(); c.translate(x, y - 20 + b);
  poly(c, [[-10, -34], [10, -34], [10, -16], [20, -16], [0, 4], [-20, -16], [-10, -16]], '#3DDC5F', '#0E6B2A', 3.5);
  c.restore();
}

// placa cinza "em breve": mostra o preço e o que precisa construir antes
function lockPad(c, p, price, gems, need){
  const x0 = p.x + .08, y0 = p.y + .08, x1 = p.x + p.w - .08, y1 = p.y + p.h - .08;
  const pts = [P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1)];
  poly(c, pts, 'rgba(120,120,130,.22)');
  c.setLineDash([6, 7]); poly(c, pts, null, 'rgba(255,255,255,.75)', 2.5); c.setLineDash([]);
  const [cx, cy] = P(p.x + p.w / 2, p.y + p.h / 2);
  const label = '🔒 ' + price + (gems ? '  💎' + gems : '');
  c.font = '800 13px Nunito, sans-serif';
  const w = c.measureText(label).width + 20;
  rr(c, cx - w / 2, cy - 40, w, 24, 11, '#E5E7EB', '#9CA3AF', 2);
  c.fillStyle = '#4B5563'; c.textAlign = 'center'; c.fillText(label, cx, cy - 23);
  c.font = '800 11px Nunito, sans-serif'; c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,.9)';
  const t2 = 'Antes: ' + need; c.strokeText(t2, cx, cy - 4); c.fillStyle = '#374151'; c.fillText(t2, cx, cy - 4);
}
// tapete do caixa (no chão): mostra onde ficar para cobrar; brilha quando o Chico está nele
function cashMat(c, tx, ty, on, t){
  const x0 = tx + .04, y0 = ty + .04, x1 = tx + .96, y1 = ty + .96;
  const pts = [P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1)];
  const glow = on ? .9 : .62 + Math.sin(t * 4) * .14;
  poly(c, pts, `rgba(22,163,74,${glow})`, on ? '#FFE45C' : '#fff', on ? 4.5 : 3.5);
  if(!on) brackets(c, x0, y0, x1, y1, t);
}
// plaquinha "CAIXA" em pé sobre o tapete (por cima de tudo, para não sumir atrás da cerca)
function cashSign(c, tx, ty, on, t){
  const [cx, cy0] = P(tx + .5, ty + .5, 44); const cy = cy0 + (on ? 0 : Math.sin(t * 3) * 3);
  c.font = '800 13px Nunito, sans-serif'; c.textAlign = 'center';
  const txt = on ? '🧾 CAIXA ✓' : '🧾 CAIXA', w = c.measureText(txt).width + 18;
  rr(c, cx - w / 2, cy - 12, w, 22, 11, on ? '#FFE45C' : '#16A34A', '#fff', 2.5);
  c.fillStyle = on ? '#14532D' : '#fff'; c.fillText(txt, cx, cy + 4);
}
// reloginho da plantação: quanto falta para nascer a próxima fruta
// barrinha de paciência do cliente no caixa (enche de verde a vermelho)
function patience(c, x, y, k, t){
  k = Math.max(0, Math.min(1, k));
  const col = k < .5 ? '#22C55E' : k < .8 ? '#F59E0B' : '#EF4444';
  const shake = k > .8 ? Math.sin(t * 30) * 1.2 : 0;
  rr(c, x - 7 + shake, y - 26, 14, 30, 7, '#fff', OUT, 2);
  c.save(); rr(c, x - 4 + shake, y - 23, 8, 24, 4, '#E5E7EB');
  const h = 24 * k; rr(c, x - 4 + shake, y + 1 - h, 8, h, 4, col); c.restore();
  c.font = '13px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('⏳', x + shake, y - 34); c.textBaseline = 'alphabetic';
}
// colchetes brancos nos cantos de um losango do chão: "fique aqui"
function brackets(c, x0, y0, x1, y1, t){
  const k = .26, g = .08 + Math.sin((t || 0) * 4) * .03;
  const corners = [[x0 - g, y0 - g, 1, 1], [x1 + g, y0 - g, -1, 1], [x1 + g, y1 + g, -1, -1], [x0 - g, y1 + g, 1, -1]];
  for(const lw of [7, 4]){
    c.strokeStyle = lw === 7 ? 'rgba(40,30,20,.45)' : '#fff'; c.lineWidth = lw; c.lineCap = 'round'; c.lineJoin = 'round';
    corners.forEach(([x, y, sx, sy]) => { const a = P(x + sx * k, y), b = P(x, y), d = P(x, y + sy * k); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(d[0], d[1]); c.stroke(); });
  }
  c.lineCap = 'butt';
}
// sujeirinha no chão (folhas e poeira) para o Chico limpar
function dirt(c, x, y, v, t){
  c.save(); c.translate(x, y);
  ell(c, 0, 0, 15, 7, 'rgba(120,85,45,.38)');
  ell(c, -6, -1, 6, 3, 'rgba(110,75,40,.45)'); ell(c, 7, 1, 5, 2.5, 'rgba(110,75,40,.4)');
  const leaf = (lx, ly, a, col) => { c.save(); c.translate(lx, ly); c.rotate(a); c.beginPath(); c.ellipse(0, 0, 6, 3, 0, 0, 7); c.fillStyle = col; c.fill(); c.strokeStyle = OUT; c.lineWidth = 1.2; c.stroke(); c.beginPath(); c.moveTo(-5, 0); c.lineTo(5, 0); c.strokeStyle = 'rgba(0,0,0,.25)'; c.stroke(); c.restore(); };
  leaf(-5, -4, .5 + v, '#E8A23A'); leaf(6, -3, -.7 + v, '#C9822A');
  if(v > 1) leaf(0, 2, 2.2, '#8DBB3E');
  const k = (t * .7 + v) % 1; ell(c, 10, -10 - k * 8, 1.5 + k * 2, 1.5 + k * 2, `rgba(200,180,150,${.6 - k * .6})`);
  c.restore();
}
function growRing(c, x, y, k){
  ell(c, x, y, 11, 11, 'rgba(255,255,255,.92)', OUT, 2);
  if(k > 0){ c.beginPath(); c.moveTo(x, y); c.arc(x, y, 8, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2); c.closePath(); c.fillStyle = '#22C55E'; c.fill(); }
}

return {home, homeCar, picket, gatePost, garage, parkedCar, gardenItem, gardenIcon, homeIcon, bigCar, building, landmark, shop, car, trafficLight, parkItem, LABEL, plate, signboard, bubbleWord, truck, CEN, loadScenery, floorTile, pic, face, bodyW, stackBase, P, HW, HH, OUT, wall, contactShadow, poly, ell, rr, tile, box, shade, shadow, icon, iconURL, item, monkey, critter, bubble, sprite, loadSprites, accessory, SPR, field, shelf, register, machine, depot, booth, trash, fence, deco, pad, letter, arrow, hat, cashMat, cashSign, growRing, patience, brackets, dirt, lockPad};
})();
