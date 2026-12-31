// Salvamento automático de um campo de texto, com espera entre a digitação e a gravação.
const ESPERA = 900;

/** `avisar` recebe 'salvando', 'salvo' ou 'erro'. `concluir` grava na hora o que estiver pendente. */
export function criarAutossalvar({ inicial, salvar, avisar, espera = ESPERA }) {
  let salvo = inicial;
  let atual = inicial;
  let relogio;

  async function concluir() {
    clearTimeout(relogio);
    if (atual === salvo) return;
    const valor = atual;
    const anterior = salvo;
    salvo = valor;
    avisar('salvando');
    try {
      await salvar(valor);
      if (valor === atual) avisar('salvo');
    } catch {
      if (salvo === valor) salvo = anterior; // permite tentar de novo
      avisar('erro');
    }
  }

  function agendar(valor) {
    atual = valor;
    clearTimeout(relogio);
    relogio = setTimeout(concluir, espera);
  }

  return { agendar, concluir };
}
