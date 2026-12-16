// Pontuação dos desafios, portada da versão atual do jogo (com anti-farm: máx. 3 estrelas por desafio).
import { CATALOG, THEMES, type Categoria, type Item, type Look, type Tema } from '../data/catalog';

export const combina = (p: Item | undefined, tema: Tema) => !!p && p.id !== 'nenhum' && p.temas.includes(tema);

/** lista avaliada: inclui o acessório "nenhum" como peça que não combina */
export function pecasAvaliadas(look: Look): { c: Categoria; item: Item | undefined }[] {
  const g = look.genero;
  const ids: [Categoria, string | null][] = look.vestido
    ? [['vestido', look.vestido], ['sapato', look.sapato], ['acessorio', look.acessorio]]
    : [['blusa', look.blusa], ['baixo', look.baixo], ['sapato', look.sapato], ['acessorio', look.acessorio]];
  return ids.map(([c, id]) => ({ c, item: CATALOG[g][c]?.items.find((i) => i.id === id) }));
}

export interface Avaliacao { estrelas: number; ganho: number; melhor: number; dica: string }

export function avaliar(look: Look, melhorAnterior: number): Avaliacao {
  const tema = look.desafio;
  if (tema === 'livre') return { estrelas: 0, ganho: 0, melhor: melhorAnterior, dica: '' };
  const pecas = pecasAvaliadas(look);
  const estrelas = Math.min(3, pecas.filter((p) => combina(p.item, tema)).length);
  const ganho = Math.max(0, estrelas - melhorAnterior);
  return { estrelas, ganho, melhor: Math.max(melhorAnterior, estrelas), dica: estrelas < 3 ? dica(look, tema) : '' };
}

export function dica(look: Look, tema: Tema): string {
  for (const { c, item } of pecasAvaliadas(look)) {
    if (combina(item, tema)) continue;
    const opcoes = (CATALOG[look.genero][c]?.items ?? []).filter((i) => combina(i, tema));
    if (opcoes.length) return `Experimente: ${opcoes[0].nome}`;
    if (c === 'vestido') return `Nenhum vestido combina com ${THEMES[tema].nome}. Troque por blusa + calça.`;
  }
  return '';
}
