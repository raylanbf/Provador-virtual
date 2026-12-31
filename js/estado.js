// Estado único da aplicação. Depois de alterá-lo, chame atualizarTela().
import { FILTRO_TODOS, FORMATOS, PAR, TIPO } from './constantes.js';
import { pecasDaCombinacao } from './combinacao.js';

export const estado = {
  itens: [],
  looks: [],
  historico: [],
  selecao: {},
  alternativa: {},
  travadas: [],
  ocasiao: 'Trabalho',
  formato: PAR,
  filtro: FILTRO_TODOS,
  busca: '',
  // Escolhas do momento na tela de trabalho; `cor` nula usa as cores do dia.
  trabalho: { dia: 1, cor: null, pecaId: null, indiceDaBase: 0, usaVestido: false },
  // Gravados: { cores, bases, remotos }. Nulo enquanto não carregam.
  ajustesDeTrabalho: null,
};

const observadores = [];
export const aoAtualizar = desenhar => observadores.push(desenhar);
export const atualizarTela = () => observadores.forEach(desenhar => desenhar());

export const pecasSelecionadas = () => pecasDaCombinacao(estado.itens, estado.selecao);

/** Troca o look e solta o cadeado das peças que saíram dele. */
export function definirLook(selecao, alternativa = estado.alternativa) {
  const ids = Object.values(selecao);
  const formato = Object.keys(FORMATOS).find(nome => FORMATOS[nome].some(tipo => selecao[tipo]));
  if (formato) estado.formato = formato;
  estado.selecao = selecao;
  estado.alternativa = alternativa;
  estado.travadas = estado.travadas.filter(id => ids.includes(id));
  atualizarTela();
}

/** Peça única substitui o par cima/baixo, e vice-versa. */
export function colocarNoLook(peca) {
  const selecao = { ...estado.selecao, [peca.tipo]: peca.id };
  if (peca.tipo === TIPO.UNICA) {
    delete selecao[TIPO.CIMA];
    delete selecao[TIPO.BAIXO];
  } else if ([TIPO.CIMA, TIPO.BAIXO].includes(peca.tipo)) {
    delete selecao[TIPO.UNICA];
  }
  definirLook(selecao);
}

export function tirarDoLook(tipo) {
  const { [tipo]: _, ...restante } = estado.selecao;
  definirLook(restante);
}

export function alternarPeca(peca) {
  if (estado.selecao[peca.tipo] === peca.id) tirarDoLook(peca.tipo);
  else colocarNoLook(peca);
}

export function alternarTrava(id) {
  estado.travadas = estado.travadas.includes(id)
    ? estado.travadas.filter(travada => travada !== id)
    : [...estado.travadas, id];
  atualizarTela();
}
