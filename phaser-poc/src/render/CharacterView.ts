import Phaser from 'phaser';
import type { Categoria, Item, Look } from '../data/catalog';
import { tex, texCinza } from '../data/assets';
import { pecasVisiveis } from '../systems/outfit';
import { retanguloCamada, retanguloPersonagem, type Retangulo } from '../systems/placement';
import type { Estampa } from './palette';

export interface Pintura { cor: number | null; estampa: Estampa }
export interface CamadaInfo { id: string; c: Categoria | 'base'; rect: Retangulo; z: number; textura: string }

/**
 * Personagem montado em camadas (Container). Cada peça:
 *  - usa a âncora da sua categoria (systems/placement) — nada de números mágicos aqui;
 *  - pode ser pintada (tint MULTIPLY sobre a textura em cinza);
 *  - pode receber estampa: TileSprite recortado pela própria forma da peça (filtro Mask, WebGL).
 */
export class CharacterView extends Phaser.GameObjects.Container {
  camadas: CamadaInfo[] = [];
  private debugG?: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene) {
    super(scene, 0, 0);
    scene.add.existing(this);
  }

  montar(look: Look, palco: Retangulo, pinturas: Record<string, Pintura>, mostrarDebug = false) {
    this.removeAll(true);
    this.camadas = [];
    const pers = retanguloPersonagem(look.genero, palco);
    // trabalha em coordenadas locais com origem no pé do personagem: facilita animar (pulo, giro)
    this.setPosition(pers.x + pers.w / 2, pers.y + pers.h);
    const local = (r: Retangulo): Retangulo => ({ x: r.x - this.x, y: r.y - this.y, w: r.w, h: r.h });

    const base = this.scene.add.image(0, 0, tex(look.genero)).setOrigin(0.5, 1).setDisplaySize(pers.w, pers.h);
    this.add(base);
    this.camadas.push({ id: look.genero, c: 'base', rect: pers, z: 1, textura: look.genero });

    const pecas = pecasVisiveis(look).map(({ c, item }) => ({ c, item, r: this.rect(look, item, pers) }));
    pecas.sort((a, b) => a.r.z - b.r.z);          // ordem de profundidade vem da âncora (z)
    for (const { c, item, r } of pecas) {
      const p = pinturas[item.id] ?? { cor: null, estampa: 'nenhuma' };
      // pintura (tint) só funciona em WebGL: no Canvas do Phaser 4 a peça ficaria cinza, então usa a cor original
      const webgl = this.scene.renderer.type === Phaser.WEBGL;
      const pintar = webgl && p.cor !== null && this.scene.textures.exists(texCinza(item.id));
      const chave = pintar ? texCinza(item.id) : tex(item.id);
      const l = local(r);
      const img = this.scene.add.image(l.x, l.y, chave).setOrigin(0, 0).setDisplaySize(l.w, l.h);
      if (pintar) img.setTint(p.cor!).setTintMode(Phaser.TintModes.MULTIPLY);
      this.add(img);
      // estampa precisa do filtro Mask (só WebGL); no modo Canvas a peça aparece lisa, sem vazar
      if (p.estampa !== 'nenhuma' && webgl) this.add(this.estampa(item, p.estampa, l));
      this.camadas.push({ id: item.id, c, rect: r, z: r.z, textura: chave });
    }
    if (mostrarDebug) this.desenharDebug(local);
    return pers;
  }

  private rect(look: Look, item: Item, pers: Retangulo) {
    const src = this.scene.textures.get(tex(item.id)).getSourceImage() as HTMLImageElement;
    return retanguloCamada(look.genero, item, pers, src.width, src.height);
  }

  /** estampa recortada exatamente no formato (alfa) da peça */
  private estampa(item: Item, estampa: Estampa, l: Retangulo) {
    const src = this.scene.textures.get(tex(item.id)).getSourceImage() as HTMLImageElement;
    // TileSprite com o MESMO tamanho em pixels da textura da peça; a escala é a mesma da peça
    const ts = this.scene.add.tileSprite(l.x, l.y, src.width, src.height, `estampa-${estampa}`)
      .setOrigin(0, 0).setScale(l.w / src.width, l.h / src.height).setAlpha(0.5);
    ts.setTileScale(src.width / 340, src.width / 340);   // estampa com tamanho parecido em todas as peças
    ts.enableFilters();
    // máscara interna com a textura da peça: é esticada sobre o TileSprite, que tem o mesmo tamanho -> encaixe exato
    ts.filters!.internal.addMask(tex(item.id));
    return ts;
  }

  private desenharDebug(local: (r: Retangulo) => Retangulo) {
    this.debugG?.destroy();
    const g = this.scene.add.graphics();
    for (const cm of this.camadas) {
      const r = local(cm.rect);
      g.lineStyle(2, cm.c === 'base' ? 0x00e5ff : 0xff3d7f, 1).strokeRect(r.x, r.y, r.w, r.h);
      g.fillStyle(0xffff00, 1).fillCircle(r.x + r.w / 2, r.y, 5);      // âncora: centro-topo da peça
    }
    this.add(g);
    this.debugG = g;
  }
}
