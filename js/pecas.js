// Leitura e descrição de uma peça. Aceita também os campos de cadastros antigos (nome, uso).
import { OCASIOES } from './constantes.js';

const OBJETOS = [
  'calça', 'saia', 'short', 'vestido', 'macacão', 'blusa', 'camiseta', 'camisa', 'regata', 'cropped',
  'top', 'body', 'legging', 'jaqueta', 'blazer', 'casaco', 'moletom', 'cardigã', 'suéter', 'tênis',
  'sandália', 'bota', 'sapatilha', 'sapato', 'salto', 'chinelo', 'mochila', 'bolsa',
];
const CORES = [
  'preto', 'preta', 'branco', 'branca', 'azul', 'jeans', 'bege', 'marrom', 'caramelo', 'nude', 'cinza',
  'verde', 'vermelho', 'vermelha', 'vinho', 'rosa', 'roxo', 'roxa', 'lilás', 'amarelo', 'amarela',
  'laranja', 'dourado', 'dourada', 'prata', 'off-white', 'estampado', 'estampada',
];

export const mencionaBasic = texto => /\bbasic\b/i.test(texto);
export const legendaOriginal = peca => peca.rawCaption ?? peca.nome ?? '';
export const ehBasic = peca => peca.capsula ?? mencionaBasic(legendaOriginal(peca));

export const observacaoDaPeca = peca => peca.obs?.trim() ?? '';

export function ocasioesDaPeca(peca) {
  if (peca.para?.length) return peca.para;
  if (peca.uso === 'Qualquer ocasião') return OCASIOES;
  return peca.uso ? [peca.uso] : [];
}

function primeiraPalavraConhecida(texto, conhecidas) {
  const palavras = texto.toLowerCase().split(/[\s,.;/]+/);
  return conhecidas.find(palavra => palavras.includes(palavra));
}

const comInicialMaiuscula = texto => texto.charAt(0).toUpperCase() + texto.slice(1);

/** Ex.: "calça basic preta" vira "Calça preta • Basic". */
export function padronizarLegenda(legenda, tipo, estilo, ocasioes) {
  const objeto = primeiraPalavraConhecida(legenda, OBJETOS) || tipo.toLowerCase();
  const cor = primeiraPalavraConhecida(legenda, CORES);
  const categoria = mencionaBasic(legenda) ? 'Basic' : estilo || ocasioes[0] || 'Dia a dia';
  return `${comInicialMaiuscula(objeto)}${cor ? ` ${cor}` : ''} • ${categoria}`;
}

export const nomeDaPeca = peca => peca.standardizedCaption
  || padronizarLegenda(legendaOriginal(peca), peca.tipo, peca.estilo, ocasioesDaPeca(peca));

// A foto pode ser uma data URL, um arquivo do acervo inicial, um envio à nuvem ou, no Claude, um id.
export function urlDaFoto({ foto }) {
  if (/^(data:|imagens\/)/.test(foto)) return foto;
  if (foto.startsWith('nuvem/')) return `/api/foto?id=${foto.slice('nuvem/'.length)}`;
  return `/_blob/${foto}`;
}
