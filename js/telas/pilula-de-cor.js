// Botão de cor com amostra, usado na tela de trabalho e no editor de cores.
import { criar, criarPilula } from '../dom.js';
import { LIVRE } from '../trabalho.js';

const AMOSTRAS = {
  [LIVRE]: 'conic-gradient(#d94f4f, #e8c33f, #4f9e5a, #3f74c9, #8a55b5, #d94f4f)',
  estampado: 'repeating-linear-gradient(45deg, #161616 0 3px, #fff 3px 6px)',
  'off-white': '#f6f1e4',
  preto: '#161616',
  branco: '#fff',
  'bege/nude': '#dcc3a1',
  cinza: '#9a9a9a',
  marinho: '#1f2f52',
  marrom: '#7a4e2d',
  verde: '#4d6b3c',
  azul: '#4c86cf',
  rosa: '#e58bab',
  'vinho/vermelho': '#8c1f33',
  amarelo: '#d9a520',
  laranja: '#e07b2e',
  roxo: '#7d55a8',
  jeans: '#5b7a9d',
};
const ROTULOS = { amarelo: 'amarelo/mostarda' };

export const rotuloDaCor = cor => ROTULOS[cor] ?? cor;

export function criarAmostra(cor) {
  const amostra = criar('span', { className: 'amostra' });
  amostra.style.background = AMOSTRAS[cor];
  return amostra;
}

export function criarPilulaDeCor(cor, ativa, aoEscolher) {
  const pilula = criarPilula(rotuloDaCor(cor), ativa, () => aoEscolher(cor));
  pilula.prepend(criarAmostra(cor));
  return pilula;
}
