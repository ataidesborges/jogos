import Phaser from 'phaser';
import { ASSETS, BASE_URL, tex, texCinza } from '../data/assets';
import { ESTAMPAS } from '../render/palette';
import { debug } from '../systems/debug';

/** Carrega todas as imagens do manifesto com barra de progresso e registra falhas. */
export class BootScene extends Phaser.Scene {
  constructor() { super('Boot'); }

  preload() {
    const { width, height } = this.scale;
    const barraW = width * 0.6;
    const fundo = this.add.rectangle(width / 2, height / 2, barraW, 18, 0xffffff, 0.15);
    const barra = this.add.rectangle(width / 2 - barraW / 2, height / 2, 1, 18, 0xffb703).setOrigin(0, 0.5);
    this.add.text(width / 2, height / 2 - 40, 'Carregando o desfile...', { fontFamily: 'system-ui, sans-serif', fontSize: Math.round(width / 26) + 'px', color: '#ffffff' }).setOrigin(0.5);
    this.load.on(Phaser.Loader.Events.PROGRESS, (p: number) => { barra.width = Math.max(1, barraW * p); });
    this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, (file: Phaser.Loader.File) => { debug.errosDeCarga.push(file.key); });
    void fundo;

    this.load.setPath(BASE_URL);
    for (const a of ASSETS) {
      this.load.image(tex(a.key), a.arquivo);
      if (a.cinza) this.load.image(texCinza(a.key), a.cinza);
    }
  }

  create() {
    this.gerarEstampas();
    // confere se toda textura do manifesto chegou com o tamanho esperado
    for (const a of ASSETS) {
      if (!this.textures.exists(a.key)) continue;
      const src = this.textures.get(a.key).getSourceImage() as HTMLImageElement;
      if (src.width !== a.largura || src.height !== a.altura) debug.errosDeCarga.push(`${a.key}: tamanho ${src.width}x${src.height}`);
    }
    this.scene.start('Dress');
  }

  /** estampas desenhadas por código (tile 64x64), aplicadas com máscara dentro da peça */
  private gerarEstampas() {
    for (const e of ESTAMPAS) {
      if (e === 'nenhuma') continue;
      const g = this.make.graphics();
      g.fillStyle(0xffffff, 1);
      if (e === 'bolinhas') { g.fillCircle(16, 16, 7); g.fillCircle(48, 48, 7); }
      if (e === 'listras') { g.fillRect(0, 0, 64, 14); g.fillRect(0, 32, 64, 14); }
      if (e === 'estrelas') {
        const estrela = (cx: number, cy: number, r: number) => {
          const pts: Phaser.Math.Vector2[] = [];
          for (let i = 0; i < 10; i++) { const ang = -Math.PI / 2 + (i * Math.PI) / 5; const rr = i % 2 ? r * 0.45 : r; pts.push(new Phaser.Math.Vector2(cx + Math.cos(ang) * rr, cy + Math.sin(ang) * rr)); }
          g.fillPoints(pts, true);
        };
        estrela(16, 18, 11); estrela(48, 50, 11);
      }
      g.generateTexture(`estampa-${e}`, 64, 64);
      g.destroy();
    }
  }
}
