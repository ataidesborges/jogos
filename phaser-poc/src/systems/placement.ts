// Matemática de posicionamento: retângulo do personagem e de cada camada. Sem Phaser, testável.
import { ANCORAS, PROPORCAO, type ChaveAncora } from '../data/anchors';
import type { Genero, Item } from '../data/catalog';

export interface Retangulo { x: number; y: number; w: number; h: number }

export function chaveAncora(item: Item): ChaveAncora {
  if (item.t === 'acc') {
    if (!item.pos) throw new Error(`acessório sem posição: ${item.id}`);
    return `acc-${item.pos}`;
  }
  return item.t;
}

/** retângulo do personagem dentro do palco: 96% da altura, encostado embaixo (como no original) */
export function retanguloPersonagem(genero: Genero, palco: Retangulo, margemBaixo = 0.015, alturaRel = 0.95): Retangulo {
  let h = palco.h * alturaRel;
  let w = h * PROPORCAO[genero];
  if (w > palco.w * 0.9) { w = palco.w * 0.9; h = w / PROPORCAO[genero]; }   // palco muito estreito
  return { x: palco.x + (palco.w - w) / 2, y: palco.y + palco.h * (1 - margemBaixo) - h, w, h };
}

/** retângulo de uma peça: largura = fração do personagem, altura pela proporção da imagem da peça */
export function retanguloCamada(genero: Genero, item: Item, personagem: Retangulo, larguraImg: number, alturaImg: number) {
  const a = ANCORAS[genero][chaveAncora(item)];
  const w = personagem.w * a.w;
  const h = w * (alturaImg / larguraImg);
  return { x: personagem.x + personagem.w * a.cx - w / 2, y: personagem.y + personagem.h * a.top, w, h, z: a.z };
}
