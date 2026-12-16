import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { DressScene } from './scenes/DressScene';

// Tamanho interno do jogo ~ resolução real da tela (v4 não tem "resolution"): fica nítido em telas 2x/3x.
// ?dpr=1 força resolução menor (usado nas medições para isolar o custo de pixels)
const dprParam = Number(new URLSearchParams(location.search).get('dpr'));
const dpr = dprParam > 0 ? dprParam : Math.min(window.devicePixelRatio || 1, 2.5);
const base = Math.round(Math.min(Math.max(Math.min(innerWidth, innerHeight) * dpr, 640), 1600));

export const game = new Phaser.Game({
  type: new URLSearchParams(location.search).has('canvas') ? Phaser.CANVAS : Phaser.AUTO,   // ?canvas testa aparelhos sem WebGL
  parent: 'jogo',
  backgroundColor: '#1b1035',
  scale: { mode: Phaser.Scale.EXPAND, autoCenter: Phaser.Scale.CENTER_BOTH, width: base, height: base },
  render: { antialias: true, roundPixels: false },
  loader: { maxRetries: 2 },
  scene: [BootScene, DressScene],
});
