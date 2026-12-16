// Gerenciamento centralizado de imagens: todo acesso a textura passa por aqui.
import manifesto from './asset-manifest.json';

export interface AssetInfo {
  key: string; arquivo: string; tipo: 'personagem' | 'cenario' | 'peca';
  largura: number; altura: number; alfa: boolean; bytes: number; sha256: string; cinza?: string;
}
export const ASSETS = manifesto.assets as AssetInfo[];
export const BASE_URL = 'assets/desfile/';

const porKey = new Map(ASSETS.map((a) => [a.key, a]));
export function info(key: string): AssetInfo {
  const a = porKey.get(key);
  if (!a) throw new Error(`asset desconhecido: ${key}`);
  return a;
}
/** chave da textura original e da versão em cinza (para pintar) */
export const tex = (key: string) => key;
export const texCinza = (key: string) => `${key}@cinza`;
export const texCenario = (tema: string) => `bg-${tema}`;
