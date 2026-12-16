// Regras do look, sem nenhuma dependência de renderização (testável com Vitest).
import { CATALOG, DEFAULTS, type Categoria, type Genero, type Item, type Look } from '../data/catalog';

export function novoLook(genero: Genero = 'menina'): Look {
  return { genero, ...DEFAULTS[genero], cenario: 'urbano', desafio: 'livre' };
}
export function categorias(genero: Genero): Categoria[] {
  return Object.keys(CATALOG[genero]) as Categoria[];
}
export function itensDe(genero: Genero, c: Categoria): Item[] {
  return CATALOG[genero][c]?.items ?? [];
}
export function acharItem(genero: Genero, c: Categoria, id: string | null): Item | undefined {
  return id ? itensDe(genero, c).find((i) => i.id === id) : undefined;
}
export function trocarGenero(look: Look, genero: Genero): Look {
  return look.genero === genero ? look : { ...look, genero, ...DEFAULTS[genero] };
}
/** veste uma peça: vestido substitui blusa+baixo; tocar no vestido vestido de novo tira ele */
export function vestir(look: Look, c: Categoria, id: string): Look {
  if (c === 'vestido') return { ...look, vestido: look.vestido === id ? null : id };
  const novo = { ...look, [c]: id };
  if (c === 'blusa' || c === 'baixo') novo.vestido = null;
  return novo;
}
export function estaVestido(look: Look, c: Categoria, id: string): boolean {
  return c === 'vestido' ? look.vestido === id : look[c] === id;
}
/** peças visíveis, na ordem em que o original as desenha */
export function pecasVisiveis(look: Look): { c: Categoria; item: Item }[] {
  const g = look.genero;
  const ordem: [Categoria, string | null][] = look.vestido
    ? [['vestido', look.vestido], ['sapato', look.sapato], ['acessorio', look.acessorio]]
    : [['baixo', look.baixo], ['blusa', look.blusa], ['sapato', look.sapato], ['acessorio', look.acessorio]];
  return ordem.flatMap(([c, id]) => {
    const item = acharItem(g, c, id);
    return item && item.id !== 'nenhum' ? [{ c, item }] : [];
  });
}
export function lookSurpresa(look: Look, rnd: () => number = Math.random): Look {
  const pick = <T>(a: T[]) => a[Math.floor(rnd() * a.length)];
  const g = look.genero;
  const novo = { ...look };
  const vestidos = itensDe(g, 'vestido');
  if (vestidos.length && rnd() < 0.4) novo.vestido = pick(vestidos).id;
  else { novo.vestido = null; novo.blusa = pick(itensDe(g, 'blusa')).id; novo.baixo = pick(itensDe(g, 'baixo')).id; }
  novo.sapato = pick(itensDe(g, 'sapato')).id;
  novo.acessorio = pick(itensDe(g, 'acessorio')).id;
  return novo;
}
export function recomecar(look: Look): Look {
  return { ...look, ...DEFAULTS[look.genero] };
}
