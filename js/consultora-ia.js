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

function montarPedido(pecas, { ocasiao, clima }, lookAtual, indiceDaAncora) {
  const lista = pecas
    .map((p, i) => `${i}: ${p.tipo}, ${nomeDaPeca(p)}, ${p.desc || ''}, usada ${p.usos || 0}x`)
    .join('\n');
  const exigencia = indiceDaAncora < 0 ? '' : ` Inclua obrigatoriamente a peça ${indiceDaAncora}.`;
  const evitar = lookAtual.map(peca => pecas.indexOf(peca));
  return `Você é consultora de moda. Monte um look para ${ocasiao}, clima de ${clima}, só com estas peças. `
    + 'Use uma peça única, ou uma parte de cima com uma de baixo; calçado, bolsa e sobreposição '
    + `(blazer, casaco, por cima da roupa) se fizer sentido.${exigencia} Varie em relação a: ${evitar}. `
    + `Responda só JSON {"pecas":[números],"porque":"uma frase curta"}.\n${lista}`;
}

function montarCombinacao(indices, pecas, ancora) {
  const combinacao = {};
  for (const indice of indices) {
    const peca = pecas[indice];
    if (peca) combinacao[peca.tipo] = peca.id;
  }
  if (ancora) combinacao[ancora.tipo] = ancora.id;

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
  const indiceDaAncora = pecas.findIndex(peca => peca.id === contexto.ancora);
  const pedido = montarPedido(pecas, contexto, lookAtual, indiceDaAncora);
  const resposta = await ia.json(pedido, { cache: false });
  return {
    look: montarCombinacao(resposta.pecas, pecas, pecas[indiceDaAncora]),
    motivo: String(resposta.porque),
  };
}
