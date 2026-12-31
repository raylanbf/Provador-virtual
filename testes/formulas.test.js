import assert from 'node:assert/strict';
import { test } from 'node:test';
import { classificar, pontuar } from '../js/combinacao.js';
import { FACULDADE, TIPO } from '../js/constantes.js';
import { avaliarHistorico, nomearLook } from '../js/formulas.js';

const DIA = 24 * 60 * 60 * 1000;
const peca = (id, tipo, nome) => ({ id, tipo, nome, para: [FACULDADE] });
const nomear = (pecas, ocasiao = FACULDADE) => nomearLook(pecas, pecas.map(classificar), [ocasiao]);
const preta = peca('a', TIPO.CIMA, 'blusa preta');
const calcaPreta = peca('b', TIPO.BAIXO, 'calça preta');

test('reconhece as fórmulas pelo padrão de cores', () => {
  assert.equal(nomear([preta, calcaPreta]), 'Preto total');
  assert.equal(nomear([peca('c', TIPO.CIMA, 'blusa bege'), calcaPreta]), 'Elegância discreta');
  assert.equal(nomear([peca('c', TIPO.CIMA, 'blusa bege'), calcaPreta], 'Passeio'), 'Neutro descomplicado');
  assert.equal(nomear([preta, peca('d', TIPO.BAIXO, 'calça rosa')]), 'Destaque em rosa');
  assert.equal(nomear([preta, peca('e', TIPO.BAIXO, 'saia florida')]), '');
  assert.equal(nomear([preta, peca('f', TIPO.BAIXO, 'saia')]), '');
});

test('penaliza look recente e favorece fórmula consagrada', () => {
  const agora = 100 * DIA;
  const uso = (vezes, dias) => [{ chave: 'a|b', vezes, ultimoUso: agora - dias * DIA }];
  assert.ok(avaliarHistorico('a|b', uso(5, 3), agora).pontos < 0);
  assert.ok(avaliarHistorico('a|b', uso(3, 40), agora).pontos > 0);
  assert.equal(avaliarHistorico('a|b', uso(1, 40), agora), null);
  assert.equal(avaliarHistorico('outro', uso(3, 40), agora), null);
});

test('a pontuação do look considera o histórico', () => {
  const contexto = { itens: [preta, calcaPreta], ocasioes: [FACULDADE], clima: 'Calor' };
  const look = { [TIPO.CIMA]: 'a', [TIPO.BAIXO]: 'b' };
  const historico = [{ chave: 'a|b', vezes: 1, ultimoUso: Date.now() }];
  assert.ok(pontuar(look, { ...contexto, historico }).pontos < pontuar(look, contexto).pontos);
});
