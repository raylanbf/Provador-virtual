import { FILTRO_CAPSULA, FILTRO_TODOS, FILTROS, TIPOS } from '../constantes.js';
import { $, criar, criarBotao, criarFoto, criarNome, desenharOpcoes } from '../dom.js';
import { alternarPeca, atualizarTela, estado } from '../estado.js';
import { ehBasic } from '../pecas.js';
import { abrirDetalhes } from './detalhes.js';

function passaNoFiltro(peca) {
  if (estado.filtro === FILTRO_TODOS) return true;
  if (estado.filtro === FILTRO_CAPSULA) return ehBasic(peca);
  return peca.tipo === estado.filtro;
}

function criarCartao(peca) {
  const foto = criarFoto(peca);
  foto.className = estado.selecao[peca.tipo] === peca.id ? 'sel' : '';
  foto.onclick = () => alternarPeca(peca);

  const cartao = criar('figure', {}, foto, criarNome(peca),
    criarBotao('Detalhes', () => abrirDetalhes(peca)));
  if (ehBasic(peca)) cartao.append(criar('span', { className: 'b', textContent: 'BASIC' }));
  return cartao;
}

function criarSecao(tipo) {
  const pecas = estado.itens.filter(peca => peca.tipo === tipo && passaNoFiltro(peca));
  if (!pecas.length) return [];
  return [
    criar('h2', { textContent: `${tipo} (${pecas.length})` }),
    criar('div', { className: 'g' }, ...pecas.map(criarCartao)),
  ];
}

export function desenharTelaArmario() {
  desenharOpcoes('filtros', FILTROS, estado.filtro, filtro => {
    estado.filtro = filtro;
    atualizarTela();
  });
  $('lista').replaceChildren(...TIPOS.flatMap(criarSecao));
  if (!estado.itens.length) {
    $('lista').append(criar('p', { textContent: 'Armário vazio. Cadastre a primeira peça em Adicionar.' }));
  }
}
