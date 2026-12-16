// Layout responsivo: divide a tela em cabeçalho, palco e painel. Retrato e paisagem.
import type { Retangulo } from './placement';

export interface Layout { modo: 'retrato' | 'paisagem'; cabecalho: Retangulo; palco: Retangulo; painel: Retangulo }

export function calcularLayout(largura: number, altura: number): Layout {
  const cab = Math.round(Math.min(96, Math.max(64, altura * 0.07)));
  if (largura / altura > 1.05) {
    // paisagem (computador/tablet deitado): palco à esquerda, painel à direita
    const painelW = Math.round(Math.min(Math.max(largura * 0.42, 420), 760));
    return {
      modo: 'paisagem',
      cabecalho: { x: 0, y: 0, w: largura, h: cab },
      palco: { x: 0, y: cab, w: largura - painelW, h: altura - cab },
      painel: { x: largura - painelW, y: cab, w: painelW, h: altura - cab },
    };
  }
  const painelH = Math.round(Math.min(Math.max(altura * 0.48, 300), 520));
  return {
    modo: 'retrato',
    cabecalho: { x: 0, y: 0, w: largura, h: cab },
    palco: { x: 0, y: cab, w: largura, h: altura - cab - painelH },   // o fundo do palco continua por baixo do painel arredondado
    painel: { x: 0, y: altura - painelH, w: largura, h: painelH },
  };
}
