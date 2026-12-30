import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TIPO } from '../js/constantes.js';
import { lerSilhueta, medirPeca, posicionarPeca } from '../js/proporcao.js';

/** Desenha uma silhueta simétrica: larguraEm(y de 0 a 1) devolve a fração preenchida. */
function silhueta(largura, altura, larguraEm) {
  const data = new Uint8ClampedArray(largura * altura * 4);
  for (let y = 0; y < altura; y++) {
    const cheio = Math.round(largura * larguraEm(y / altura));
    const inicio = Math.floor((largura - cheio) / 2);
    for (let x = inicio; x < inicio + cheio; x++) data[(y * largura + x) * 4 + 3] = 255;
  }
  return lerSilhueta({ data, width: largura, height: altura });
}
const peca = (tipo, nome = '') => ({ tipo, nome });
const numero = texto => Number.parseFloat(texto);

const calca = silhueta(100, 245, y => (y < 0.1 ? 0.77 : 1));
const saiaRodada = silhueta(200, 236, y => 0.38 + 0.6 * y);
const camiseta = silhueta(200, 148, y => (y < 0.5 ? 1 : 0.53));
const regata = silhueta(100, 149, () => 0.95);

test('a cintura tem o mesmo tamanho em calça e saia rodada', () => {
  const cinturaDaCalca = medirPeca(peca(TIPO.BAIXO), calca).largura * calca.vao(0.05);
  const cinturaDaSaia = medirPeca(peca(TIPO.BAIXO), saiaRodada).largura * saiaRodada.vao(0.05);
  assert.ok(Math.abs(cinturaDaCalca - cinturaDaSaia) < 3);
});

test('mangas não encolhem o tronco da blusa', () => {
  const tronco = medirPeca(peca(TIPO.CIMA), camiseta).largura * camiseta.trecho(0.75);
  assert.ok(Math.abs(tronco - 35) < 1);
});

test('mantém a proporção da foto', () => {
  const { largura, altura } = medirPeca(peca(TIPO.UNICA), silhueta(100, 360, () => 0.8));
  assert.ok(Math.abs(altura / largura - 3.6) < 0.01);
  assert.ok(altura <= 145);
});

test('a barra da blusa alcança o cós sem deixar vão', () => {
  for (const foto of [camiseta, regata]) {
    const cima = posicionarPeca(peca(TIPO.CIMA), foto, false);
    const baixo = posicionarPeca(peca(TIPO.BAIXO), calca, false);
    assert.ok(numero(cima.top) + numero(cima.height) > numero(baixo.top));
  }
});
