import { FILTRO_CAPSULA, FILTRO_TODOS, FILTROS, TIPOS } from '../constantes.js';
import { $, criar, criarBotao, criarNome, desenharOpcoes } from '../dom.js';
import { alternarPeca, atualizarTela, estado } from '../estado.js';
import { ehBasic, legendaOriginal, nomeDaPeca } from '../pecas.js';
import { abrirDetalhes } from './detalhes.js';
import { criarMiniatura } from './lightbox.js';

const paraBusca = texto => texto.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const passaNaBusca = peca =>
  paraBusca(`${nomeDaPeca(peca)} ${legendaOriginal(peca)}`).includes(paraBusca(estado.busca.trim()));

function passaNoFiltro(peca) {
  if (estado.filtro === FILTRO_TODOS) return true;
  if (estado.filtro === FILTRO_CAPSULA) return ehBasic(peca);
  return peca.tipo === estado.filtro;
}

function criarCartao(peca) {
  const noLook = estado.selecao[peca.tipo] === peca.id;
  const usar = criarBotao(noLook ? 'Tirar' : 'Usar', () => alternarPeca(peca), noLook);
  usar.setAttribute('aria-label', `${noLook ? 'Tirar do look' : 'Usar no look'}: ${nomeDaPeca(peca)}`);

  const cartao = criar('figure', {}, criarMiniatura(peca, noLook ? 'sel' : ''), criarNome(peca),
    criar('div', { className: 'botoes' }, usar, criarBotao('Detalhes', () => abrirDetalhes(peca))));
  if (ehBasic(peca)) cartao.append(criar('span', { className: 'b', textContent: 'BASIC' }));
  return cartao;
}

function criarSecao(tipo) {
  const pecas = estado.itens.filter(peca => peca.tipo === tipo && passaNoFiltro(peca) && passaNaBusca(peca));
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
  const secoes = TIPOS.flatMap(criarSecao);
  $('lista').replaceChildren(...secoes);
  if (estado.itens.length && !secoes.length) {
    $('lista').append(criar('p', { textContent: 'Nenhuma peça encontrada.' }));
  }
  if (!estado.itens.length) {
    $('lista').append(criar('p', { textContent: 'Armário vazio. Cadastre a primeira peça em Adicionar.' }));
  }
}

export function mostrarBusca(visivel) {
  $('busca').hidden = !visivel;
  if (visivel) {
    $('busca').focus();
  } else if (estado.busca) {
    $('busca').value = '';
    estado.busca = '';
    atualizarTela();
  }
}

export function iniciarTelaArmario() {
  $('busca').oninput = () => {
    estado.busca = $('busca').value;
    atualizarTela();
  };
}
