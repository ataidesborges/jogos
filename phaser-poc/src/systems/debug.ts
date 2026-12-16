// Estado de diagnóstico exposto em window.__poc (usado pelos testes Playwright e pela ferramenta de inspeção).
export const debug = {
  errosDeCarga: [] as string[],
  pronto: false,
  prontoEm: 0,
  ativo: new URLSearchParams(location.search).has('debug'),
};
