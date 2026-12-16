import { describe, expect, it } from 'vitest';
import { CATALOG, DEFAULTS } from '../../src/data/catalog';
import { lookSurpresa, novoLook, pecasVisiveis, recomecar, trocarGenero, vestir } from '../../src/systems/outfit';

describe('regras do look', () => {
  it('começa com o look padrão da menina', () => {
    const l = novoLook();
    expect(l).toMatchObject({ genero: 'menina', ...DEFAULTS.menina, desafio: 'livre' });
  });
  it('vestido substitui blusa e calça; tocar de novo tira o vestido', () => {
    let l = vestir(novoLook(), 'vestido', 'vestido-festa');
    expect(pecasVisiveis(l).map((p) => p.c)).toEqual(['vestido', 'sapato', 'acessorio']);
    l = vestir(l, 'vestido', 'vestido-festa');
    expect(l.vestido).toBeNull();
  });
  it('escolher blusa ou calça tira o vestido', () => {
    const l = vestir(vestir(novoLook(), 'vestido', 'vestido-azul'), 'blusa', 'camiseta-rosa');
    expect(l.vestido).toBeNull();
    expect(l.blusa).toBe('camiseta-rosa');
  });
  it('acessório "nenhum" não vira camada', () => {
    const l = vestir(novoLook(), 'acessorio', 'nenhum');
    expect(pecasVisiveis(l).some((p) => p.c === 'acessorio')).toBe(false);
  });
  it('trocar de personagem aplica o padrão do menino e mantém o desafio', () => {
    const l = trocarGenero({ ...novoLook(), desafio: 'praia' }, 'menino');
    expect(l).toMatchObject({ genero: 'menino', ...DEFAULTS.menino, desafio: 'praia' });
  });
  it('look surpresa só usa peças do catálogo do personagem', () => {
    let seed = 1;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 200; i++) {
      const l = lookSurpresa(novoLook(i % 2 ? 'menino' : 'menina'), rnd);
      for (const { c, item } of pecasVisiveis(l)) expect(CATALOG[l.genero][c]!.items).toContain(item);
    }
  });
  it('recomeçar volta ao padrão', () => {
    expect(recomecar(vestir(novoLook(), 'blusa', 'blusa-brilho')).blusa).toBe(DEFAULTS.menina.blusa);
  });
});
