import Phaser from 'phaser';
import { CATALOG, THEMES, TEMAS_DE_DESAFIO, type Categoria, type Genero, type Look, type Tema } from '../data/catalog';
import { tex, texCenario } from '../data/assets';
import { CharacterView, type Pintura } from '../render/CharacterView';
import { CORES, ESTAMPAS, type Estampa } from '../render/palette';
import { calcularLayout, type Layout } from '../systems/layout';
import { acharItem, categorias, estaVestido, itensDe, lookSurpresa, novoLook, recomecar, trocarGenero, vestir } from '../systems/outfit';
import { avaliar } from '../systems/scoring';
import { debug } from '../systems/debug';
import { botao, cartao, COR, FONTE } from '../ui/widgets';
import type { Retangulo } from '../systems/placement';

type Aba = 'personagem' | Categoria | 'cenario';
const ROTULO_ABA: Record<Aba, [string, string]> = {
  personagem: ['🧑', 'Quem'], blusa: ['👕', 'Blusas'], baixo: ['👖', 'Baixo'], vestido: ['👗', 'Vestidos'],
  sapato: ['👟', 'Sapatos'], acessorio: ['🎀', 'Extras'], cenario: ['🖼️', 'Cenário'],
};
const NOME_ESTAMPA: Record<Estampa, string> = { nenhuma: 'Lisa', bolinhas: 'Bolinhas', estrelas: 'Estrelas', listras: 'Listras' };
const LS = { estrelas: 'poc-moda-estrelas', moedas: 'poc-moda-moedas', looks: 'poc-moda-looks' };  // chaves separadas: não mexe no progresso do jogo original

export class DressScene extends Phaser.Scene {
  look: Look = novoLook();
  aba: Aba = 'blusa';
  pagina = 0;
  pinturas: Record<string, Pintura> = {};
  estrelas = Number(localStorage.getItem(LS.estrelas) || 0);
  moedas = Number(localStorage.getItem(LS.moedas) || 0);
  melhor = 0;
  mostrarDebug = debug.ativo;

  private fundo!: Phaser.GameObjects.Image;
  private personagem!: CharacterView;
  private ui!: Phaser.GameObjects.Container;
  private aviso?: Phaser.GameObjects.Container;
  private fpsTexto?: Phaser.GameObjects.Text;
  L!: Layout;

  constructor() { super('Dress'); }

  /** pixels do jogo por pixel CSS: todas as medidas de interface são pensadas em CSS e convertidas */
  get k() { return this.scale.width / this.scale.displaySize.width; }

  create() {
    this.fundo = this.add.image(0, 0, texCenario(this.look.cenario)).setDepth(0);
    this.personagem = new CharacterView(this);
    this.personagem.setDepth(1);
    this.ui = this.add.container(0, 0).setDepth(10);
    this.scale.on(Phaser.Scale.Events.RESIZE, this.redesenhar, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.scale.off(Phaser.Scale.Events.RESIZE, this.redesenhar, this));
    this.input.keyboard?.on('keydown-D', () => { this.mostrarDebug = !this.mostrarDebug; this.redesenhar(); });
    this.redesenhar();
    this.expor();
    debug.prontoEm = performance.now();
    debug.pronto = true;
  }

  update() {
    if (this.fpsTexto) this.fpsTexto.setText(`${Math.round(this.game.loop.actualFps)} fps · camadas: ${this.personagem.camadas.length}`);
  }

  // ------------------------------------------------------------------ desenho
  redesenhar() {
    const k = this.k;
    const css = calcularLayout(this.scale.displaySize.width, this.scale.displaySize.height);
    const m = (r: Retangulo): Retangulo => ({ x: r.x * k, y: r.y * k, w: r.w * k, h: r.h * k });
    this.L = { modo: css.modo, cabecalho: m(css.cabecalho), palco: m(css.palco), painel: m(css.painel) };
    this.desenharPalco();
    this.desenharUI();
  }

  private desenharPalco() {
    const { palco, painel, modo } = this.L;
    // o fundo cobre o palco (e continua por baixo do painel arredondado no modo retrato)
    const area = { ...palco, h: modo === 'retrato' ? painel.y - palco.y + 30 * this.k : palco.h };
    this.fundo.setTexture(texCenario(this.look.cenario));
    const s = Math.max(area.w / this.fundo.width, area.h / this.fundo.height) * 1.05;  // 1.05 corta a borda branca das imagens
    this.fundo.setScale(s).setPosition(area.x + area.w / 2, area.y + area.h / 2);
    this.fundo.setCrop();
    // recorte para o fundo não invadir o painel lateral no modo paisagem
    const cx = (area.x - (this.fundo.x - this.fundo.displayWidth / 2)) / s;
    const cy = (area.y - (this.fundo.y - this.fundo.displayHeight / 2)) / s;
    this.fundo.setCrop(cx, cy, area.w / s, area.h / s);
    const palcoPersonagem = { ...palco, y: palco.y + 8 * this.k, h: palco.h - 8 * this.k };
    this.personagem.setScale(1);
    this.personagem.montar(this.look, palcoPersonagem, this.pinturas, this.mostrarDebug);
  }

  private desenharUI() {
    this.ui.removeAll(true);
    const k = this.k, { cabecalho: cab, palco, painel } = this.L;
    const add = <T extends Phaser.GameObjects.GameObject>(o: T) => { this.ui.add(o); return o; };
    const texto = (x: number, y: number, t: string, px: number, cor = '#ffffff', negrito = true) =>
      add(this.add.text(x, y, t, { fontFamily: FONTE, fontSize: `${Math.round(px * k)}px`, color: cor, fontStyle: negrito ? 'bold' : 'normal' }));

    // cabeçalho
    add(this.add.rectangle(cab.x, cab.y, this.scale.width, cab.h, 0x1b1035).setOrigin(0));
    add(botao(this, cab.x + 62 * k, cab.y + cab.h / 2, 108 * k, 34 * k, '← Original', () => { location.href = '../desfile-de-moda.html'; }, { fundo: 0x3b2a63, corTexto: '#ffffff', fonte: 14 * k }));
    texto(cab.x + 126 * k, cab.y + cab.h / 2, '👗 Desfile · Phaser 4', 17).setOrigin(0, 0.5);
    const pill = (x: number, t: string) => add(botao(this, x, cab.y + cab.h / 2, 78 * k, 32 * k, t, () => {}, { fundo: 0x3b2a63, corTexto: '#ffffff', fonte: 14 * k }));
    if (this.scale.displaySize.width > 470) { pill(this.scale.width - 140 * k, `⭐ ${this.estrelas}`); pill(this.scale.width - 52 * k, `🪙 ${this.moedas}`); }
    else pill(this.scale.width - 52 * k, `⭐ ${this.estrelas}`);

    // palco: tema e ações
    const tema = this.look.desafio;
    const prog = tema === 'livre' ? '' : `\n${'⭐'.repeat(this.melhor)}${'☆'.repeat(3 - this.melhor)}`;
    const caixa = texto(palco.x + 12 * k, palco.y + 12 * k, `Desafio\n${THEMES[tema].nome}${prog}`, 15);
    caixa.setBackgroundColor('rgba(10,5,30,0.72)').setPadding(10 * k, 8 * k, 12 * k, 8 * k).setLineSpacing(2 * k);
    const ax = palco.x + palco.w - 70 * k;
    add(botao(this, ax, palco.y + 30 * k, 124 * k, 38 * k, '🎲 Surpresa', () => this.acao(lookSurpresa(this.look), '🎲 Look surpresa!'), { fonte: 14 * k }));
    add(botao(this, ax, palco.y + 76 * k, 124 * k, 38 * k, '↺ Recomeçar', () => this.acao(recomecar(this.look)), { fonte: 14 * k }));
    add(botao(this, ax, palco.y + 122 * k, 124 * k, 38 * k, '💾 Salvar', () => this.salvar(), { fonte: 14 * k }));
    if (this.mostrarDebug) this.fpsTexto = texto(palco.x + 12 * k, palco.y + palco.h - 30 * k, '', 13, '#ffff00');
    else this.fpsTexto = undefined;

    // painel
    const g = add(this.add.graphics());
    const raio = 22 * k;
    g.fillStyle(COR.painel, 1);
    if (this.L.modo === 'retrato') g.fillRoundedRect(painel.x, painel.y - 14 * k, painel.w, painel.h + 14 * k, { tl: raio, tr: raio, bl: 0, br: 0 });
    else g.fillRect(painel.x, painel.y, painel.w, painel.h);
    const pad = 10 * k;
    let y = painel.y + (this.L.modo === 'retrato' ? 0 : pad);
    y = this.desenharAbas(painel.x + pad, y, painel.w - 2 * pad);
    const rodapeH = 50 * k;
    const coresH = this.temPintura() ? 82 * k : 0;
    const gradeH = painel.y + painel.h - y - rodapeH - coresH - pad * 2;
    this.desenharGrade(painel.x + pad, y + pad * 0.5, painel.w - 2 * pad, gradeH);
    if (coresH) this.desenharCores(painel.x + pad, y + gradeH + pad, painel.w - 2 * pad);
    const by = painel.y + painel.h - rodapeH / 2 - pad;
    const bw = (painel.w - 3 * pad) / 2;
    add(botao(this, painel.x + pad + bw / 2, by, bw, 44 * k, '🏆 Novo desafio', () => this.novoDesafio(), { fundo: COR.verde, corTexto: '#04382a', fonte: 15 * k }));
    add(botao(this, painel.x + 2 * pad + bw * 1.5, by, bw, 44 * k, '✨ Avaliar', () => this.julgar(), { fundo: COR.amarelo, corTexto: '#4a2c00', fonte: 15 * k }));
  }

  private abas(): Aba[] { return ['personagem', ...categorias(this.look.genero), 'cenario']; }

  private desenharAbas(x: number, y: number, w: number) {
    const k = this.k, abas = this.abas(), gap = 5 * k, h = 50 * k;
    const bw = (w - gap * (abas.length - 1)) / abas.length;
    abas.forEach((a, i) => {
      const [ic, nome] = ROTULO_ABA[a];
      const on = a === this.aba;
      const b = botao(this, x + bw / 2 + i * (bw + gap), y + h / 2, bw, h, bw > 64 * k ? `${ic}\n${nome}` : ic,
        () => { this.aba = a; this.pagina = 0; this.desenharUI(); },
        { fundo: on ? COR.roxo : COR.lilas, corTexto: on ? '#ffffff' : '#3b1470', raio: 14 * k, fonte: bw > 64 * k ? Math.min(13 * k, bw * 0.2) : Math.min(24 * k, bw * 0.42) });
      this.ui.add(b);
    });
    return y + h;
  }

  private entradasGrade(): { textura: string | null; nome: string; ativo: boolean; tocar: () => void }[] {
    if (this.aba === 'personagem') {
      return (['menina', 'menino'] as Genero[]).map((g) => ({
        textura: tex(g), nome: g === 'menina' ? 'Menina 👧' : 'Menino 👦', ativo: this.look.genero === g,
        tocar: () => { this.look = trocarGenero(this.look, g); if (!this.abas().includes(this.aba)) this.aba = 'blusa'; this.redesenhar(); },
      }));
    }
    if (this.aba === 'cenario') {
      return TEMAS_DE_DESAFIO.map((t) => ({
        textura: texCenario(t), nome: THEMES[t].nome, ativo: this.look.cenario === t,
        tocar: () => { this.look = { ...this.look, cenario: t as Look['cenario'] }; this.redesenhar(); },
      }));
    }
    const c = this.aba;
    return itensDe(this.look.genero, c).map((p) => ({
      textura: p.id === 'nenhum' ? null : tex(p.id), nome: p.nome, ativo: estaVestido(this.look, c, p.id),
      tocar: () => this.acao(vestir(this.look, c, p.id)),
    }));
  }

  private desenharGrade(x: number, y: number, w: number, h: number) {
    const k = this.k, cols = 4, gap = 8 * k;
    const cw = (w - gap * (cols - 1)) / cols;
    const setaH = 30 * k;
    const entradas = this.entradasGrade();
    // escolhe quantas linhas cabem: o cartão pode encolher até 78px CSS antes de perder uma linha
    const caber = (altura: number) => {
      for (let n = 4; n >= 1; n--) {
        const alt = Math.min(cw * 1.08, 118 * k, (altura - (n - 1) * gap) / n);
        if (alt >= 78 * k || n === 1) return { linhas: n, ch: alt };
      }
      return { linhas: 1, ch: altura };
    };
    let { linhas, ch } = caber(h);
    if (entradas.length > cols * linhas) ({ linhas, ch } = caber(h - setaH));
    const porPagina = cols * linhas;
    const paginas = Math.max(1, Math.ceil(entradas.length / porPagina));
    this.pagina = Math.min(this.pagina, paginas - 1);
    entradas.slice(this.pagina * porPagina, (this.pagina + 1) * porPagina).forEach((e, i) => {
      const cx = x + cw / 2 + (i % cols) * (cw + gap), cy = y + ch / 2 + Math.floor(i / cols) * (ch + gap);
      this.ui.add(cartao(this, cx, cy, cw, ch, e.textura, e.nome, e.ativo, e.tocar));
    });
    if (paginas > 1) {
      const sy = y + linhas * (ch + gap) + setaH / 2 - gap / 2;
      this.ui.add(botao(this, x + w / 2 - 70 * k, sy, 56 * k, setaH, '◀', () => { this.pagina = (this.pagina + paginas - 1) % paginas; this.desenharUI(); }, { fundo: COR.lilas, fonte: 14 * k }));
      this.ui.add(this.add.text(x + w / 2, sy, `${this.pagina + 1}/${paginas}`, { fontFamily: FONTE, fontSize: `${Math.round(14 * k)}px`, color: '#3b1470', fontStyle: 'bold' }).setOrigin(0.5));
      this.ui.add(botao(this, x + w / 2 + 70 * k, sy, 56 * k, setaH, '▶', () => { this.pagina = (this.pagina + 1) % paginas; this.desenharUI(); }, { fundo: COR.lilas, fonte: 14 * k }));
    }
  }

  /** peça vestida na aba atual, se ela puder ser pintada */
  private pecaDaAba() {
    if (this.aba === 'personagem' || this.aba === 'cenario') return undefined;
    const id = this.aba === 'vestido' ? this.look.vestido : this.look[this.aba];
    const item = acharItem(this.look.genero, this.aba, id);
    return item && item.id !== 'nenhum' ? item : undefined;
  }
  private temPintura() { return !!this.pecaDaAba(); }

  private desenharCores(x: number, y: number, w: number) {
    const k = this.k, item = this.pecaDaAba()!;
    const p = this.pinturas[item.id] ?? { cor: null, estampa: 'nenhuma' as Estampa };
    const r = Math.min(15 * k, (w - 40 * k) / CORES.length / 2 - 3 * k);
    this.ui.add(this.add.text(x, y + 18 * k, '🎨', { fontFamily: FONTE, fontSize: `${Math.round(18 * k)}px` }).setOrigin(0, 0.5));
    CORES.forEach((cor, i) => {
      const cx = x + 40 * k + r + i * (2 * r + 6 * k), cy = y + 18 * k;
      const g = this.add.graphics();
      g.fillStyle(0xffffff, 1).fillCircle(0, 0, r + 3 * k);
      if (cor === null) {   // "cor original": círculo dividido
        g.fillStyle(0xff6b8b, 1).slice(0, 0, r, Math.PI / 2, Math.PI * 1.5, false).fillPath();
        g.fillStyle(0x3a86ff, 1).slice(0, 0, r, -Math.PI / 2, Math.PI / 2, false).fillPath();
      } else g.fillStyle(cor, 1).fillCircle(0, 0, r);
      if (p.cor === cor) g.lineStyle(3 * k, COR.roxo, 1).strokeCircle(0, 0, r + 4 * k);
      const c = this.add.container(cx, cy, [g]).setSize(2 * r + 6 * k, 2 * r + 6 * k).setInteractive({ useHandCursor: true });
      c.setData('rotulo', cor === null ? 'cor:original' : `cor:${cor.toString(16).padStart(6, '0')}`);
      c.on('pointerup', () => this.pintar(item.id, { ...p, cor }));
      this.ui.add(c);
    });
    if (item.t === 'acc' || item.t === 'shoes') return;   // estampa só em roupas
    const ew = (w - 40 * k - 3 * 6 * k) / ESTAMPAS.length;
    ESTAMPAS.forEach((e, i) => {
      const on = p.estampa === e;
      this.ui.add(botao(this, x + 40 * k + ew / 2 + i * (ew + 6 * k), y + 58 * k, ew, 30 * k, NOME_ESTAMPA[e], () => this.pintar(item.id, { ...p, estampa: e }),
        { fundo: on ? COR.roxo : COR.lilas, corTexto: on ? '#ffffff' : '#3b1470', fonte: 12.5 * k, raio: 10 * k }));
    });
  }

  // ------------------------------------------------------------------ ações
  private acao(novo: Look, msg?: string) {
    this.look = novo;
    this.redesenhar();
    // animação de "vestiu": achata e volta (pivô no pé do personagem)
    this.tweens.killTweensOf(this.personagem);
    this.personagem.setScale(1.04, 0.96);
    this.tweens.add({ targets: this.personagem, scaleX: 1, scaleY: 1, duration: 260, ease: 'Back.easeOut' });
    if (msg) this.mostrarAviso(msg);
  }

  pintar(id: string, p: Pintura) {
    this.pinturas = { ...this.pinturas, [id]: p };
    this.redesenhar();
  }

  private salvar() {
    const salvos = JSON.parse(localStorage.getItem(LS.looks) || '[]');
    salvos.push({ look: this.look, pinturas: this.pinturas });
    localStorage.setItem(LS.looks, JSON.stringify(salvos));
    this.mostrarAviso(`💾 Look salvo! (${salvos.length})`);
  }

  private novoDesafio() {
    const temas = TEMAS_DE_DESAFIO.filter((t) => t !== this.look.desafio);
    const t = temas[Math.floor(Math.random() * temas.length)] as Exclude<Tema, 'livre'>;
    this.look = { ...this.look, desafio: t, cenario: t };
    this.melhor = 0;
    this.redesenhar();
    this.mostrarAviso(`🏆 Desafio: ${THEMES[t].nome}`);
  }

  private julgar() {
    if (this.look.desafio === 'livre') { this.mostrarAviso('Peça um 🏆 desafio para ganhar estrelas!'); return; }
    const r = avaliar(this.look, this.melhor);
    this.melhor = r.melhor;
    if (r.ganho) {
      this.estrelas += r.ganho; this.moedas += r.ganho * 10;
      localStorage.setItem(LS.estrelas, String(this.estrelas)); localStorage.setItem(LS.moedas, String(this.moedas));
    }
    this.redesenhar();
    this.mostrarAviso(`${'⭐'.repeat(r.estrelas)}${'☆'.repeat(3 - r.estrelas)}\n${r.estrelas === 3 ? 'Perfeito! 👑' : r.dica}${r.ganho ? `\n+${r.ganho} ⭐` : ''}`);
  }

  private mostrarAviso(msg: string) {
    const k = this.k, { palco } = this.L;
    this.aviso?.destroy();
    const t = this.add.text(0, 0, msg, { fontFamily: FONTE, fontSize: `${Math.round(16 * k)}px`, color: '#3b1470', fontStyle: 'bold', align: 'center', wordWrap: { width: palco.w * 0.8 } }).setOrigin(0.5);
    const bg = this.add.graphics().fillStyle(0xffffff, 1).fillRoundedRect(-t.width / 2 - 16 * k, -t.height / 2 - 10 * k, t.width + 32 * k, t.height + 20 * k, 16 * k);
    const c = this.add.container(palco.x + palco.w / 2, palco.y + palco.h * 0.5, [bg, t]).setDepth(20).setAlpha(0);
    this.aviso = c;
    this.tweens.add({ targets: c, alpha: 1, y: c.y - 10 * k, duration: 200 });
    this.tweens.add({ targets: c, alpha: 0, delay: 2600, duration: 300, onComplete: () => c.destroy() });
  }

  // ------------------------------------------------------------------ para testes e inspeção
  private expor() {
    (window as unknown as { __poc: unknown }).__poc = {
      debug,
      cena: this,
      estado: () => ({ look: this.look, pinturas: this.pinturas, aba: this.aba, k: this.k, layout: this.L, renderer: this.renderer.type === Phaser.WEBGL ? 'webgl' : 'canvas' }),
      camadas: () => this.personagem.camadas,
      definirLook: (parcial: Partial<Look>) => { this.look = { ...this.look, ...parcial }; this.redesenhar(); },
      pintar: (id: string, cor: number | null, estampa: Estampa = 'nenhuma') => this.pintar(id, { cor, estampa }),
      abrirAba: (a: Aba) => { this.aba = a; this.pagina = 0; this.desenharUI(); },
      fps: () => this.game.loop.actualFps,
      /** áreas tocáveis em pixels CSS relativos ao canvas: os testes clicam nelas com eventos reais */
      alvos: () => this.ui.list.flatMap((o) => {
        const c = o as Phaser.GameObjects.Container;
        if (!c.input || !c.getData('rotulo')) return [];
        const k = this.k;
        return [{ rotulo: c.getData('rotulo') as string, ativo: !!c.getData('ativo'), x: (c.x - c.width / 2) / k, y: (c.y - c.height / 2) / k, w: c.width / k, h: c.height / k }];
      }),
      catalogo: CATALOG,
    };
  }
}
