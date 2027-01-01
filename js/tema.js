// Tema claro, escuro ou automático. Script comum (não módulo) no <head>:
// precisa rodar antes da primeira pintura para a tela não piscar clara.
(() => {
  const CHAVE = 'tema';
  const OPCOES = ['claro', 'escuro', 'automatico'];
  const COR_DO_NAVEGADOR = { claro: '#fbfaf7', escuro: '#151412' };
  const sistemaEscuro = matchMedia('(prefers-color-scheme: dark)');

  function lerPreferencia() {
    try {
      const salva = localStorage.getItem(CHAVE);
      return OPCOES.includes(salva) ? salva : 'claro';
    } catch {
      return 'claro'; // armazenamento bloqueado
    }
  }

  let preferencia = lerPreferencia();

  function aplicar() {
    const automatico = sistemaEscuro.matches ? 'escuro' : 'claro';
    const tema = preferencia === 'automatico' ? automatico : preferencia;
    document.documentElement.dataset.tema = tema;
    document.querySelector('meta[name="theme-color"]').content = COR_DO_NAVEGADOR[tema];
  }

  window.tema = {
    atual: () => preferencia,
    escolher(nova) {
      preferencia = nova;
      aplicar();
      try {
        localStorage.setItem(CHAVE, nova);
      } catch { /* vale só para esta visita */ }
    },
  };
  sistemaEscuro.addEventListener('change', aplicar);
  aplicar();
})();
