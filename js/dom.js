// Utilitários de interface compartilhados pelas telas.
import { OCASIOES } from './constantes.js';
import { nomeDaPeca, urlDaFoto } from './pecas.js';

export const $ = id => document.getElementById(id);

export function criar(tag, propriedades = {}, ...filhos) {
  const elemento = Object.assign(document.createElement(tag), propriedades);
  elemento.append(...filhos);
  return elemento;
}

export const criarBotao = (texto, aoClicar, destacado = false) => criar('button', {
  type: 'button',
  textContent: texto,
  onclick: aoClicar,
  className: destacado ? 'p' : '',
});

// "loading" vem antes de "src" para só baixar as fotos que aparecem na tela.
export const criarFoto = peca => criar('img', {
  loading: 'lazy',
  src: urlDaFoto(peca),
  alt: nomeDaPeca(peca),
});
export const criarNome = peca => criar('div', { className: 'n', textContent: nomeDaPeca(peca) });

/** Ícone do conjunto declarado no index.html. */
export function criarIcone(nome) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const uso = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  uso.setAttribute('href', `#i-${nome}`);
  svg.setAttribute('aria-hidden', 'true');
  svg.append(uso);
  return svg;
}

export function criarBotaoDeIcone(icone, rotulo, aoClicar, classe = '') {
  const botao = criar('button', { type: 'button', title: rotulo, onclick: aoClicar, className: classe },
    criarIcone(icone));
  botao.setAttribute('aria-label', rotulo);
  return botao;
}

export function criarPilula(texto, ativa, aoEscolher) {
  const pilula = criarBotao(texto, () => aoEscolher(texto), ativa);
  pilula.setAttribute('aria-pressed', ativa);
  return pilula;
}

export function mostrarMensagem(texto) {
  $('msg').textContent = texto;
}
export const avisarFalhaAoSalvar = () => mostrarMensagem('Não consegui salvar. Tente de novo.');

export function desenharOpcoes(id, opcoes, atual, aoEscolher) {
  $(id).replaceChildren(...opcoes.map(opcao =>
    criarBotao(opcao, () => aoEscolher(opcao), opcao === atual)));
}

export function preencherSelect(select, opcoes, valor) {
  opcoes.forEach(opcao => select.add(new Option(opcao)));
  select.value = valor;
}

export function desenharOcasioes(container, marcadas) {
  container.replaceChildren(
    criar('div', { textContent: 'Para que serve' }),
    ...OCASIOES.map(ocasiao => criar('label', { className: 'c' },
      criar('input', { type: 'checkbox', value: ocasiao, checked: marcadas.includes(ocasiao) }),
      ocasiao)),
  );
}

export const ocasioesMarcadas = container =>
  [...container.querySelectorAll('input:checked')].map(caixa => caixa.value);
