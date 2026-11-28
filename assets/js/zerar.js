// ============================================================
// "Trocar de turma": apaga tudo o que o site guardou neste aparelho
// (moedas, roupas da loja, personagem, pontos, estrelas, figurinhas,
// progresso da Tabuada Aventura...). Ficam só as preferências de som e voz.
// Para uma criança não apertar sem querer, pede uma conta de adulto antes.
// Uso: qualquer botão com data-zerar-tudo abre a confirmação.
// ============================================================
(function(){
const KEEP = ['fp-som', 'fp-voz', 'fp-musica', 'fp-dica-ios'];
function wipe(){
  const del = [];
  for(let i = 0; i < localStorage.length; i++){
    const k = localStorage.key(i);
    if(k && k.indexOf('fp-') === 0 && KEEP.indexOf(k) < 0) del.push(k);
  }
  del.forEach(k => localStorage.removeItem(k));
  return del.length;
}
function open(){
  // conta de adulto: multiplicação e adição juntas (ex.: 7 × 8 + 26)
  const a = 6 + Math.floor(Math.random() * 4), b = 6 + Math.floor(Math.random() * 4), c = 11 + Math.floor(Math.random() * 38);
  const m = document.createElement('div');
  m.className = 'zerar-modal';
  m.innerHTML = `<div class="zerar-box" role="alertdialog" aria-modal="true" aria-labelledby="zerarT">
    <div class="zerar-ico">🔄</div>
    <h2 id="zerarT">Trocar de turma?</h2>
    <p>Isso apaga <b>tudo</b> deste aparelho: moedas, roupas e cores compradas, personagem escolhido, pontos, estrelas, figurinhas e o progresso da Tabuada Aventura. <b>Não dá para desfazer.</b></p>
    <label class="zerar-q"><span>Para confirmar (só para adultos): quanto é <b>${a} × ${b} + ${c}</b>?</span>
      <input type="number" inputmode="numeric" autocomplete="off" id="zerarIn"></label>
    <div class="zerar-err" id="zerarErr" aria-live="polite"></div>
    <div class="zerar-btns">
      <button type="button" class="zerar-cancel">Cancelar</button>
      <button type="button" class="zerar-ok">Zerar tudo</button>
    </div>
  </div>`;
  document.body.appendChild(m);
  const inp = m.querySelector('#zerarIn');
  setTimeout(() => inp.focus(), 50);
  const close = () => m.remove();
  m.querySelector('.zerar-cancel').addEventListener('click', close);
  m.addEventListener('click', e => { if(e.target === m) close(); });
  const go = () => {
    if(+inp.value !== a * b + c){ m.querySelector('#zerarErr').textContent = 'Resposta errada. Nada foi apagado.'; inp.select(); return; }
    wipe();
    m.querySelector('.zerar-box').innerHTML = '<div class="zerar-ico">✅</div><h2>Tudo zerado!</h2><p>Pronto para a nova turma. Cada criança começa do zero: escolhe o personagem e junta moedas de novo.</p><div class="zerar-btns"><button type="button" class="zerar-ok">OK</button></div>';
    m.querySelector('.zerar-ok').addEventListener('click', () => location.reload());
  };
  m.querySelector('.zerar-ok').addEventListener('click', go);
  inp.addEventListener('keydown', e => { if(e.key === 'Enter') go(); if(e.key === 'Escape') close(); });
}
document.addEventListener('click', e => { const b = e.target.closest('[data-zerar-tudo]'); if(b){ e.preventDefault(); open(); } });
})();
