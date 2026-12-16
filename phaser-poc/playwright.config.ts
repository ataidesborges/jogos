import { defineConfig, devices } from '@playwright/test';

// Pré-requisito: npm run build (os testes rodam no build de produção, como o jogo publicado).
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60_000,
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: { baseURL: 'http://localhost:4173/', trace: 'off' },
  webServer: [
    { command: 'npm run preview', url: 'http://localhost:4173/', reuseExistingServer: true },
    { command: 'node tests/e2e/servidor-estatico.mjs 4174', url: 'http://localhost:4174/desfile-de-moda.html', reuseExistingServer: true },
  ],
  projects: [
    { name: 'celular', use: { ...devices['Pixel 7'] } },
    { name: 'computador', use: { viewport: { width: 1366, height: 768 } } },
  ],
});
