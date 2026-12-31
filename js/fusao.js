// Decide o que um aparelho leva para o armário compartilhado ao se conectar.
const iguais = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const semId = ({ id, ...valor }) => valor;

/** Campos do acervo inicial que só este aparelho alterou. */
function mudancasLocais(original, local, nuvem) {
  const campos = Object.keys(local).filter(campo =>
    !iguais(local[campo], original[campo]) && iguais(nuvem[campo], original[campo]));
  return Object.fromEntries(campos.map(campo => [campo, local[campo]]));
}

function operacoesDasPecas(local, nuvem, originais) {
  const operacoes = [];
  for (const [id, valor] of Object.entries(local)) {
    if (!nuvem[id]) {
      operacoes.push({ colecao: 'pecas', id, acao: 'criar', valor });
    } else if (originais[id]) {
      const mudancas = mudancasLocais(originais[id], valor, nuvem[id]);
      if (Object.keys(mudancas).length) operacoes.push({ colecao: 'pecas', id, acao: 'update', valor: mudancas });
    }
  }
  // Peça inicial apagada aqui sai de lá também, a menos que outro aparelho a tenha editado.
  for (const [id, original] of Object.entries(originais)) {
    const intocada = !nuvem[id] || !Object.keys(mudancasLocais(original, nuvem[id], original)).length;
    if (!local[id] && intocada) operacoes.push({ colecao: 'pecas', id, acao: 'delete' });
  }
  return operacoes;
}

function operacoesDosUsos(local, nuvem) {
  return Object.entries(local)
    .filter(([id, uso]) => !nuvem[id] || uso.ultimoUso > nuvem[id].ultimoUso)
    .map(([id, uso]) => ({
      colecao: 'usos', id, acao: 'set', valor: { ...uso, vezes: Math.max(uso.vezes, nuvem[id]?.vezes ?? 0) },
    }));
}

const criarOsQueFaltam = (colecao, local = {}, nuvem = {}) => Object.entries(local)
  .filter(([id]) => !nuvem[id])
  .map(([id, valor]) => ({ colecao, id, acao: 'criar', valor }));

/** `local` e `nuvem` têm o formato { pecas, looks, usos, ajustes }, cada um com documentos por id. */
export function planejarFusao(local, nuvem, acervo) {
  const originais = Object.fromEntries(acervo.map(peca => [peca.id, semId(peca)]));
  return [
    ...operacoesDasPecas(local.pecas, nuvem.pecas, originais),
    ...criarOsQueFaltam('looks', local.looks, nuvem.looks),
    ...criarOsQueFaltam('ajustes', local.ajustes, nuvem.ajustes),
    ...operacoesDosUsos(local.usos, nuvem.usos),
  ].filter(({ id, acao }) => acao === 'delete' || !nuvem.removidos?.[id]);
}
