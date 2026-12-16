// Catálogo portado sem mudanças de conteúdo de ../desfile-de-moda.html (const THEMES, CATALOG, DEFAULTS).
export type Genero = 'menina' | 'menino';
export type Tema = 'livre' | 'urbano' | 'praia' | 'escola' | 'festa' | 'esporte' | 'inverno';
export type Categoria = 'blusa' | 'baixo' | 'vestido' | 'sapato' | 'acessorio';
/** tipo de camada: decide a âncora usada para posicionar a peça no corpo */
export type TipoCamada = 'top' | 'pants' | 'skirt' | 'shorts' | 'dress' | 'shoes' | 'acc';
export type PosAcessorio = 'head' | 'eyes' | 'neck' | 'side' | 'bag';

export interface Item {
  id: string;
  nome: string;
  t: TipoCamada;
  temas: Tema[];
  pos?: PosAcessorio;
}
export interface GrupoCategoria { label: string; items: Item[] }

export const THEMES: Record<Tema, { nome: string }> = {
  livre: { nome: 'Livre ✨' }, urbano: { nome: 'Urbano 🌆' }, praia: { nome: 'Praia 🏖️' },
  escola: { nome: 'Escola 🎒' }, festa: { nome: 'Festa 🎉' }, esporte: { nome: 'Esporte ⚽' }, inverno: { nome: 'Inverno ❄️' },
};
export const TEMAS_DE_DESAFIO = (Object.keys(THEMES) as Tema[]).filter((t) => t !== 'livre');

const I = (id: string, nome: string, t: TipoCamada, temas: Tema[] = [], pos?: PosAcessorio): Item => ({ id, nome, t, temas, pos });

const SAPATOS: Item[] = [
  I('tenis-vermelho', 'Tênis vermelho', 'shoes', ['urbano', 'escola', 'esporte']),
  I('tenis-azul', 'Tênis azul', 'shoes', ['urbano', 'escola', 'esporte']),
  I('sapatilha', 'Sapatilha', 'shoes', ['festa', 'escola']),
  I('galocha', 'Galocha', 'shoes', ['inverno']),
  I('bota-marrom', 'Botinha', 'shoes', ['inverno', 'urbano', 'festa']),
  I('sandalia-azul', 'Sandália', 'shoes', ['praia', 'esporte']),
];

export const CATALOG: Record<Genero, Partial<Record<Categoria, GrupoCategoria>>> = {
  menina: {
    blusa: { label: '👕 Blusas', items: [
      I('camiseta-rosa', 'Camiseta rosa', 'top', ['urbano', 'escola', 'praia']),
      I('moletom-lilas', 'Moletom lilás', 'top', ['urbano', 'inverno', 'escola']),
      I('sueter-creme', 'Suéter creme', 'top', ['inverno', 'urbano']),
      I('regata-amarela', 'Regata verão', 'top', ['praia', 'esporte']),
      I('camisa-xadrez', 'Camisa xadrez', 'top', ['escola', 'urbano', 'inverno']),
      I('camisa-time', 'Camisa do time', 'top', ['esporte']),
      I('blusa-brilho', 'Blusa de brilho', 'top', ['festa']),
    ] },
    baixo: { label: '👖 Calças e saias', items: [
      I('jeans', 'Calça jeans', 'pants', ['urbano', 'escola', 'inverno']),
      I('jeans-claro', 'Jeans claro', 'pants', ['urbano', 'escola']),
      I('saia-jeans', 'Saia jeans', 'skirt', ['urbano', 'praia', 'escola']),
      I('saia-rodada', 'Saia rodada', 'skirt', ['festa', 'praia']),
      I('shorts-laranja', 'Shorts laranja', 'shorts', ['praia', 'esporte', 'urbano']),
      I('calca-rosa', 'Calça rosa', 'pants', ['escola', 'festa', 'urbano']),
      I('legging', 'Legging preta', 'pants', ['esporte', 'urbano', 'inverno']),
    ] },
    vestido: { label: '👗 Vestidos', items: [
      I('vestido-floral', 'Vestido floral', 'dress', ['praia', 'festa']),
      I('vestido-festa', 'Vestido de festa', 'dress', ['festa']),
      I('vestido-azul', 'Vestido azul', 'dress', ['festa', 'escola']),
      I('vestido-amarelo', 'Vestido amarelo', 'dress', ['praia', 'escola']),
      I('vestido-verde', 'Vestido verde', 'dress', ['praia', 'urbano']),
      I('vestido-vermelho', 'Vestido vermelho', 'dress', ['festa']),
    ] },
    sapato: { label: '👟 Sapatos', items: SAPATOS },
    acessorio: { label: '🎀 Acessórios', items: [
      I('nenhum', 'Nenhum', 'acc', []),
      I('laco', 'Laço grande', 'acc', ['festa', 'escola'], 'head'),
      I('bone-azul', 'Boné azul', 'acc', ['urbano', 'esporte', 'praia'], 'head'),
      I('oculos', 'Óculos de sol', 'acc', ['praia', 'urbano'], 'eyes'),
      I('cachecol', 'Cachecol', 'acc', ['inverno'], 'neck'),
      I('mochila-vermelha', 'Mochila', 'acc', ['escola'], 'side'),
      I('bolsa-lilas', 'Bolsinha', 'acc', ['festa', 'urbano'], 'bag'),
    ] },
  },
  menino: {
    blusa: { label: '👕 Camisetas', items: [
      I('b-camiseta-azul', 'Camiseta estrela', 'top', ['urbano', 'escola', 'praia']),
      I('b-camisa-time', 'Camisa do time', 'top', ['esporte']),
      I('b-moletom-vermelho', 'Moletom vermelho', 'top', ['urbano', 'inverno', 'escola']),
      I('b-camisa-xadrez', 'Camisa xadrez', 'top', ['escola', 'urbano', 'inverno', 'festa']),
      I('b-sueter-verde', 'Suéter verde', 'top', ['inverno', 'urbano']),
      I('b-regata-laranja', 'Regata verão', 'top', ['praia', 'esporte']),
    ] },
    baixo: { label: '👖 Calças e bermudas', items: [
      I('jeans', 'Calça jeans', 'pants', ['urbano', 'escola', 'inverno']),
      I('jeans-claro', 'Jeans claro', 'pants', ['urbano', 'escola']),
      I('b-bermuda', 'Bermuda cáqui', 'shorts', ['praia', 'urbano', 'escola']),
      I('b-shorts-esporte', 'Shorts de esporte', 'shorts', ['esporte', 'praia']),
      I('legging', 'Calça preta', 'pants', ['esporte', 'urbano', 'inverno', 'festa']),
    ] },
    sapato: { label: '👟 Sapatos', items: SAPATOS },
    acessorio: { label: '🧢 Acessórios', items: [
      I('nenhum', 'Nenhum', 'acc', []),
      I('bone-verde', 'Boné verde', 'acc', ['urbano', 'esporte', 'praia'], 'head'),
      I('bone-azul', 'Boné azul', 'acc', ['urbano', 'esporte'], 'head'),
      I('oculos', 'Óculos de sol', 'acc', ['praia', 'urbano'], 'eyes'),
      I('cachecol', 'Cachecol', 'acc', ['inverno'], 'neck'),
      I('mochila-azul', 'Mochila azul', 'acc', ['escola'], 'side'),
      I('mochila-vermelha', 'Mochila vermelha', 'acc', ['escola'], 'side'),
    ] },
  },
};

export interface Look {
  genero: Genero;
  blusa: string;
  baixo: string;
  vestido: string | null;
  sapato: string;
  acessorio: string;
  cenario: Exclude<Tema, 'livre'>;
  desafio: Tema;
}
export const DEFAULTS: Record<Genero, Pick<Look, 'blusa' | 'baixo' | 'vestido' | 'sapato' | 'acessorio'>> = {
  menina: { blusa: 'sueter-creme', baixo: 'saia-jeans', vestido: null, sapato: 'tenis-vermelho', acessorio: 'bolsa-lilas' },
  menino: { blusa: 'b-camiseta-azul', baixo: 'b-bermuda', vestido: null, sapato: 'tenis-azul', acessorio: 'bone-verde' },
};
