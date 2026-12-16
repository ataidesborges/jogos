import { describe, expect, it } from 'vitest';
import { avaliar } from '../../src/systems/scoring';
import { novoLook } from '../../src/systems/outfit';
import type { Look } from '../../src/data/catalog';

const look = (p: Partial<Look>): Look => ({ ...novoLook(), ...p });

describe('pontuação de desafio', () => {
  it('modo livre não dá estrelas', () => {
    expect(avaliar(look({ desafio: 'livre' }), 0)).toMatchObject({ estrelas: 0, ganho: 0 });
  });
  it('conta peças que combinam, até 3', () => {
    const l = look({ desafio: 'inverno', blusa: 'moletom-lilas', baixo: 'jeans', sapato: 'galocha', acessorio: 'cachecol' });
    expect(avaliar(l, 0)).toMatchObject({ estrelas: 3, ganho: 3, dica: '' });
  });
  it('nunca dá estrelas de novo pela mesma nota (sem farm)', () => {
    const l = look({ desafio: 'inverno', blusa: 'moletom-lilas', baixo: 'saia-rodada', sapato: 'tenis-azul', acessorio: 'nenhum' });
    const a = avaliar(l, 0);
    expect(a).toMatchObject({ estrelas: 1, ganho: 1 });
    expect(avaliar(l, a.melhor).ganho).toBe(0);
  });
  it('pode dar zero e sugere uma peça', () => {
    const a = avaliar(look({ desafio: 'inverno', blusa: 'regata-amarela', baixo: 'shorts-laranja', sapato: 'sandalia-azul', acessorio: 'oculos' }), 0);
    expect(a.estrelas).toBe(0);
    expect(a.dica).toMatch(/^Experimente: /);
  });
  it('vestido no inverno sugere trocar por blusa + calça', () => {
    expect(avaliar(look({ desafio: 'inverno', vestido: 'vestido-festa' }), 0).dica).toMatch(/blusa \+ calça/);
  });
  it('menino consegue 3 estrelas em todos os temas', () => {
    const melhores: Record<string, Partial<Look>> = {
      festa: { blusa: 'b-camisa-xadrez', baixo: 'legging', sapato: 'sapatilha' },
      esporte: { blusa: 'b-camisa-time', baixo: 'b-shorts-esporte', sapato: 'tenis-azul' },
      inverno: { blusa: 'b-moletom-vermelho', baixo: 'jeans', sapato: 'galocha' },
      praia: { blusa: 'b-camiseta-azul', baixo: 'b-bermuda', sapato: 'sandalia-azul' },
      escola: { blusa: 'b-camiseta-azul', baixo: 'jeans', sapato: 'tenis-azul' },
      urbano: { blusa: 'b-camiseta-azul', baixo: 'jeans', sapato: 'tenis-azul' },
    };
    for (const [tema, p] of Object.entries(melhores))
      expect(avaliar(look({ genero: 'menino', acessorio: 'nenhum', ...p, desafio: tema as Look['desafio'] }), 0).estrelas, tema).toBe(3);
  });
});
