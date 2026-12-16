// Âncoras das camadas, portadas dos valores CSS de ../desfile-de-moda.html.
// Todas as medidas são frações do retângulo do personagem (imagem base):
//   cx = centro horizontal, top = topo da peça, w = largura da peça (altura segue a proporção da imagem).
// Antes elas estavam espalhadas em regras CSS; aqui ficam num só lugar, tipadas e testáveis.
import type { Genero, TipoCamada, PosAcessorio } from './catalog';

export interface Ancora { cx: number; top: number; w: number; z: number }
export type ChaveAncora = Exclude<TipoCamada, 'acc'> | `acc-${PosAcessorio}`;

/** proporção (largura/altura) de cada personagem, igual à imagem base */
export const PROPORCAO: Record<Genero, number> = { menina: 1050 / 2120, menino: 928 / 1985 };

const lado = { 'acc-side': { cx: 0.76, top: 0.39, w: 0.34, z: 2 }, 'acc-bag': { cx: 0.78, top: 0.46, w: 0.32, z: 5 } } as const;

export const ANCORAS: Record<Genero, Record<ChaveAncora, Ancora>> = {
  menina: {
    top: { cx: 0.5, top: 0.265, w: 0.70, z: 3 },
    pants: { cx: 0.5, top: 0.495, w: 0.47, z: 2 },
    skirt: { cx: 0.5, top: 0.495, w: 0.57, z: 2 },
    shorts: { cx: 0.5, top: 0.495, w: 0.51, z: 2 },
    dress: { cx: 0.5, top: 0.265, w: 0.75, z: 3 },
    shoes: { cx: 0.5, top: 0.86, w: 0.47, z: 4 },
    'acc-head': { cx: 0.5, top: -0.015, w: 0.40, z: 5 },
    'acc-eyes': { cx: 0.5, top: 0.155, w: 0.37, z: 5 },
    'acc-neck': { cx: 0.5, top: 0.25, w: 0.44, z: 5 },
    ...lado,
  },
  menino: {
    top: { cx: 0.5, top: 0.295, w: 0.76, z: 3 },
    pants: { cx: 0.5, top: 0.515, w: 0.54, z: 2 },
    skirt: { cx: 0.5, top: 0.515, w: 0.58, z: 2 },
    shorts: { cx: 0.5, top: 0.515, w: 0.58, z: 2 },
    dress: { cx: 0.5, top: 0.295, w: 0.76, z: 3 },
    shoes: { cx: 0.5, top: 0.86, w: 0.50, z: 4 },
    'acc-head': { cx: 0.5, top: 0.005, w: 0.56, z: 5 },
    'acc-eyes': { cx: 0.5, top: 0.15, w: 0.40, z: 5 },
    'acc-neck': { cx: 0.5, top: 0.28, w: 0.46, z: 5 },
    ...lado,
  },
};
