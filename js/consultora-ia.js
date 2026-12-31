// Sugestão de look com a IA do Claude.
import { atualizarPeca } from './armazenamento.js';
import { TIPO } from './constantes.js';
import { criarFoto } from './dom.js';
import { converterParaIA } from './imagem.js';
import { nomeDaPeca } from './pecas.js';

const PEDIDO_DE_DESCRICAO = 'Descreva esta peça de roupa em até 12 palavras: cor, modelo, estampa e estilo. Só a descrição.';

async function descreverPecas(ia, pecas) {
  if (!(await ia.limits()).images) return;
  for (const peca of pecas.filter(p => !p.desc)) {
    const foto = await converterParaIA(criarFoto(peca));
    const resposta = await ia(PEDIDO_DE_DESCRICAO, { images: [foto] });
    peca.desc = resposta.text.trim();
    await atualizarPeca(peca.id, { desc: peca.desc });
  }
}

function montarPedido(pecas, { ocasioes, clima }, lookAtual, travadas) {
  const lista = pecas
    .map((p, i) => `${i}: ${p.tipo}, ${nomeDaPeca(p)}, ${p.desc || ''}, usada ${p.usos || 0}x`)
    .join('\n');
  const fixas = travadas.map(peca => pecas.indexOf(peca)).join(', ');
  const exigencia = fixas ? ` Inclua obrigatoriamente: ${fixas}.` : '';
  const evitar = lookAtual.map(peca => pecas.indexOf(peca));
  return `Você é consultora de moda. Monte um look para ${ocasioes.join(' ou ')}, clima de ${clima}, só com estas peças. `
    + 'Use uma peça única, ou uma parte de cima com uma de baixo; calçado, bolsa e sobreposição '
    + `(blazer, casaco, por cima da roupa) se fizer sentido.${exigencia} Varie em relação a: ${evitar}. `
    + `Responda só JSON {"pecas":[números],"porque":"uma frase curta"}.\n${lista}`;
}

function montarCombinacao(indices, pecas, travadas) {
  const combinacao = {};
  for (const indice of indices) {
    const peca = pecas[indice];
    if (peca) combinacao[peca.tipo] = peca.id;
  }
  // As travadas prevalecem, inclusive na escolha entre peça única e par.
  const travouPar = travadas.some(peca => [TIPO.CIMA, TIPO.BAIXO].includes(peca.tipo));
  if (travouPar) delete combinacao[TIPO.UNICA];
  travadas.forEach(peca => { combinacao[peca.tipo] = peca.id; });

  if (combinacao[TIPO.UNICA]) {
    delete combinacao[TIPO.CIMA];
    delete combinacao[TIPO.BAIXO];
  } else if (!combinacao[TIPO.CIMA] || !combinacao[TIPO.BAIXO]) {
    throw new Error('A IA devolveu um look incompleto');
  }
  return combinacao;
}

export async function sugerirComIA(ia, pecas, contexto, lookAtual) {
  await descreverPecas(ia, pecas);
  const travadas = pecas.filter(peca => contexto.travadas.includes(peca.id));
  const pedido = montarPedido(pecas, contexto, lookAtual, travadas);
  const resposta = await ia.json(pedido, { cache: false });
  return {
    look: montarCombinacao(resposta.pecas, pecas, travadas),
    motivo: String(resposta.porque),
  };
}
