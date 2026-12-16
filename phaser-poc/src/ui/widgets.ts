import Phaser from 'phaser';

export const FONTE = 'system-ui, -apple-system, "Segoe UI", Roboto, "Noto Color Emoji", sans-serif';
export const COR = { roxo: 0x8b3dff, roxoEsc: 0x3b1470, lilas: 0xe4dcff, painel: 0xf4f0ff, branco: 0xffffff, amarelo: 0xffb703, verde: 0x06d6a0 };

export interface OpcoesBotao { fundo?: number; corTexto?: string; borda?: number; raio?: number; fonte?: number; negrito?: boolean }

/** Botão com fundo arredondado, texto e efeito de toque. Tamanhos em pixels do jogo. */
export function botao(scene: Phaser.Scene, x: number, y: number, w: number, h: number, rotulo: string, aoTocar: () => void, o: OpcoesBotao = {}) {
  const c = scene.add.container(x, y);
  const g = scene.add.graphics();
  const raio = o.raio ?? h / 2;
  const desenhar = (fundo: number) => {
    g.clear();
    g.fillStyle(0x000000, 0.18).fillRoundedRect(-w / 2, -h / 2 + 3, w, h, raio);
    g.fillStyle(fundo, 1).fillRoundedRect(-w / 2, -h / 2, w, h, raio);
    if (o.borda !== undefined) g.lineStyle(Math.max(2, h * 0.06), o.borda, 1).strokeRoundedRect(-w / 2, -h / 2, w, h, raio);
  };
  desenhar(o.fundo ?? COR.branco);
  const t = scene.add.text(0, 0, rotulo, {
    fontFamily: FONTE, fontSize: `${Math.round(o.fonte ?? h * 0.4)}px`, color: o.corTexto ?? '#3b1470',
    fontStyle: o.negrito === false ? 'normal' : 'bold', align: 'center', wordWrap: { width: w * 0.92 },
  }).setOrigin(0.5);
  c.add([g, t]);
  c.setSize(w, h).setData('rotulo', rotulo);
  c.setInteractive({ useHandCursor: true });
  c.on('pointerdown', () => c.setScale(0.95));
  c.on('pointerout', () => c.setScale(1));
  c.on('pointerup', () => { c.setScale(1); aoTocar(); });
  return c;
}

/** Cartão de item: imagem ajustada dentro do cartão + nome. */
export function cartao(scene: Phaser.Scene, x: number, y: number, w: number, h: number, textura: string | null, nome: string, ativo: boolean, aoTocar: () => void) {
  const c = scene.add.container(x, y);
  const g = scene.add.graphics();
  g.fillStyle(0x3c1478, 0.12).fillRoundedRect(-w / 2, -h / 2 + 3, w, h, w * 0.14);
  g.fillStyle(ativo ? 0xefe7ff : COR.branco, 1).fillRoundedRect(-w / 2, -h / 2, w, h, w * 0.14);
  if (ativo) g.lineStyle(Math.max(3, w * 0.035), COR.roxo, 1).strokeRoundedRect(-w / 2, -h / 2, w, h, w * 0.14);
  c.add(g);
  const areaH = h * 0.62;
  if (textura) {
    const img = scene.add.image(0, -h / 2 + h * 0.06 + areaH / 2, textura);
    const s = Math.min((w * 0.86) / img.width, areaH / img.height);
    img.setScale(s);
    c.add(img);
  } else {
    c.add(scene.add.text(0, -h / 2 + h * 0.06 + areaH / 2, '🚫', { fontFamily: FONTE, fontSize: `${Math.round(areaH * 0.6)}px` }).setOrigin(0.5));
  }
  c.add(scene.add.text(0, h / 2 - h * 0.16, nome, {
    fontFamily: FONTE, fontSize: `${Math.round(Math.min(h * 0.11, w * 0.14))}px`, color: '#2c1458', fontStyle: 'bold', align: 'center',
    wordWrap: { width: w * 0.94 },
  }).setOrigin(0.5));
  c.setSize(w, h).setData('rotulo', nome).setData('ativo', ativo).setInteractive({ useHandCursor: true });
  c.on('pointerdown', () => c.setScale(0.96));
  c.on('pointerout', () => c.setScale(1));
  c.on('pointerup', () => { c.setScale(1); aoTocar(); });
  return c;
}
