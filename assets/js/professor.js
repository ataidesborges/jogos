// ============================================================
// "Modo Professor": com a senha, libera todas as fases do mapa da
// Tabuada Aventura e fichas sem fim, para mostrar o jogo à turma.
// Nada do que é jogado assim fica salvo (fases, fichas, moedas), então o
// progresso das crianças continua igual. Vale só nesta aba: sai no botão
// "Sair" ou fechando a aba.
// A senha não fica escrita aqui, só o resumo dela (SHA-256). É uma trava
// para crianças, não uma segurança de verdade.
// Uso: qualquer botão com data-professor abre o pedido de senha.
// ============================================================
(function(){
const KEY = 'tt-professor';
const HASH = '1cddf8a6b2175d7ddc3511f0a2d4a943e2ae2ef37b3044c779068cf4d8cff436';
const MAP_URL = 'tabuada-aventura.html?mapa=1';
let on = false;
try{ on = sessionStorage.getItem(KEY) === '1'; }catch(e){}
window.isProf = () => on;

const css = document.createElement('style');
css.textContent = `
.prof-modal{position:fixed; inset:0; z-index:10060; display:grid; place-items:center; padding:16px; background:rgba(26,18,56,.65);}
.prof-box{width:min(380px, 100%); background:#fff; border-radius:24px; padding:22px 20px 18px; text-align:center; color:#1A1238; box-shadow:0 30px 60px -20px rgba(0,0,0,.6); font-family:Nunito, sans-serif;}
.prof-box h2{margin:0 0 6px; font-family:Fredoka, Nunito, sans-serif; font-weight:600; font-size:24px;}
.prof-box p{margin:0 0 12px; font-weight:700; font-size:14px; line-height:1.4; color:#5B5675;}
.prof-box input{width:100%; box-sizing:border-box; padding:11px; border-radius:14px; border:2px solid #E2E8F0; font:inherit; font-size:20px; text-align:center;}
.prof-err{min-height:1.3em; margin:6px 0; color:#DC2626; font-weight:800; font-size:13px;}
.prof-btns{display:flex; justify-content:center; gap:10px;}
.prof-btns button{padding:11px 20px; border-radius:999px; border:0; cursor:pointer; font:inherit; font-weight:800;}
.prof-ok{background:linear-gradient(135deg, #4F46E5, #0EA5E9); color:#fff;}
.prof-no{background:#EEF2F7; color:#1A1238;}
.prof-tag{position:fixed; left:8px; bottom:8px; z-index:9000; display:flex; align-items:center; gap:8px; padding:6px 8px 6px 12px; border-radius:999px; background:#312E81; color:#fff; font:800 13px Nunito, sans-serif; box-shadow:0 10px 20px -10px #000;}
.prof-tag button{border:0; border-radius:999px; padding:6px 12px; cursor:pointer; font:inherit; background:#FDE047; color:#1A1238;}
.prof-link{align-self:center; border:0; background:none; cursor:pointer; font:inherit; font-weight:800; font-size:13px; color:#4338CA; text-decoration:underline;}
`;
document.head.appendChild(css);

async function sha(text){
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}
function setOn(v){
  try{ v ? sessionStorage.setItem(KEY, '1') : sessionStorage.removeItem(KEY); }catch(e){ return false; }
  return true;
}
function open(){
  if(on){ location.href = MAP_URL; return; }
  const m = document.createElement('div');
  m.className = 'prof-modal';
  m.innerHTML = `<form class="prof-box" role="dialog" aria-modal="true" aria-labelledby="profT">
    <h2 id="profT">🔑 Modo Professor</h2>
    <p>Libera todas as fases e fichas sem fim. O que for jogado assim não fica salvo.</p>
    <input type="password" autocomplete="off" autocapitalize="none" aria-label="Senha do professor" placeholder="Senha">
    <div class="prof-err" aria-live="polite"></div>
    <div class="prof-btns"><button type="button" class="prof-no">Cancelar</button><button type="submit" class="prof-ok">Entrar</button></div>
  </form>`;
  // em tela cheia o pedido precisa ficar dentro do jogo
  (typeof overlayRoot === 'function' ? overlayRoot() : document.body).appendChild(m);
  const inp = m.querySelector('input');
  setTimeout(() => inp.focus(), 50);
  m.querySelector('.prof-no').addEventListener('click', () => m.remove());
  m.addEventListener('click', e => { if(e.target === m) m.remove(); });
  // as teclas digitadas aqui não vão para o jogo
  m.addEventListener('keydown', e => { e.stopPropagation(); if(e.key === 'Escape') m.remove(); });
  m.querySelector('form').addEventListener('submit', async e => {
    e.preventDefault();
    const err = m.querySelector('.prof-err');
    if(await sha(inp.value.trim().toLowerCase()) !== HASH){ err.textContent = 'Senha errada.'; inp.select(); return; }
    if(!setOn(true)){ err.textContent = 'Este navegador não deixou ligar o modo.'; return; }
    location.href = MAP_URL;
  });
}
document.addEventListener('click', e => { if(e.target.closest('[data-professor]')){ e.preventDefault(); open(); } });

if(on){
  const tag = document.createElement('div');
  tag.className = 'prof-tag';
  tag.innerHTML = '<span>🔑 Modo Professor</span><button type="button">Sair</button>';
  tag.querySelector('button').addEventListener('click', () => { setOn(false); location.reload(); });
  document.body.appendChild(tag);
}
})();
