// Estado único da aplicação. Depois de alterá-lo, chame atualizarTela().
import { CALOR, FILTRO_TODOS, TIPO, TRABALHO_E_FACULDADE } from './constantes.js';
import { pecasDaCombinacao } from './combinacao.js';

export const estado = {
  itens: [],
  looks: [],
  historico: [],
  selecao: {},
  alternativa: {},
  ancora: null,
  ocasiao: TRABALHO_E_FACULDADE,
  clima: CALOR,
  filtro: FILTRO_TODOS,
};

const observadores = [];
export const aoAtualizar = desenhar => observadores.push(desenhar);
export const atualizarTela = () => observadores.forEach(desenhar => desenhar());

export const pecasSelecionadas = () => pecasDaCombinacao(estado.itens, estado.selecao);

/** Peça única substitui o par cima/baixo, e vice-versa. */
export function alternarPeca(peca) {
  const { selecao } = estado;
  if (selecao[peca.tipo] === peca.id) {
    delete selecao[peca.tipo];
  } else {
    selecao[peca.tipo] = peca.id;
    if (peca.tipo === TIPO.UNICA) {
      delete selecao[TIPO.CIMA];
      delete selecao[TIPO.BAIXO];
    } else if ([TIPO.CIMA, TIPO.BAIXO].includes(peca.tipo)) {
      delete selecao[TIPO.UNICA];
    }
  }
  atualizarTela();
}
