// Regras de alteração do armário compartilhado, sem acesso à rede.
export const COLECOES = ['pecas', 'looks', 'usos', 'ajustes'];
const ID = /^[a-z0-9][\w.-]{0,299}$/i;
const LIMITE_DE_OPERACOES = 2000;

export const armarioVazio = () => ({ pecas: {}, looks: {}, usos: {}, ajustes: {}, removidos: {} });

const ehObjeto = valor => typeof valor === 'object' && valor !== null && !Array.isArray(valor);

export const operacoesValidas = operacoes => Array.isArray(operacoes)
  && operacoes.length > 0
  && operacoes.length <= LIMITE_DE_OPERACOES
  && operacoes.every(op => ehObjeto(op)
    && COLECOES.includes(op.colecao)
    && typeof op.id === 'string' && ID.test(op.id)
    && (op.acao === 'delete' || (['criar', 'set', 'update'].includes(op.acao) && ehObjeto(op.valor))));

function aplicar(armario, { colecao, id, acao, valor }) {
  armario[colecao] ??= {}; // armários antigos não têm todas as coleções
  const documentos = armario[colecao];
  const existe = Object.hasOwn(documentos, id);
  if (acao === 'delete') {
    delete documentos[id];
    armario.removidos[id] = true; // um aparelho que se conectar depois não traz de volta
  } else if (acao === 'set') {
    documentos[id] = valor;
    delete armario.removidos[id];
  } else if (acao === 'update') {
    if (existe) documentos[id] = { ...documentos[id], ...valor };
  } else if (!existe && !Object.hasOwn(armario.removidos, id)) {
    documentos[id] = valor;
  }
}

export function aplicarOperacoes(armario, operacoes) {
  const novo = structuredClone(armario);
  operacoes.forEach(operacao => aplicar(novo, operacao));
  return novo;
}
