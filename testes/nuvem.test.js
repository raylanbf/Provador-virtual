import assert from 'node:assert/strict';
import { test } from 'node:test';
import { aplicarOperacoes, armarioVazio, operacoesValidas } from '../api/_operacoes.js';
import { planejarFusao } from '../js/fusao.js';

const ACERVO = [{ id: 'inicial-01', tipo: 'Bolsa', usos: 0 }, { id: 'inicial-02', tipo: 'Calça', usos: 0 }];
const aparelho = (mudancas = {}) => ({
  pecas: { 'inicial-01': { tipo: 'Bolsa', usos: 0 }, 'inicial-02': { tipo: 'Calça', usos: 0 } },
  looks: {},
  usos: {},
  ...mudancas,
});
const conectar = (nuvem, local) => {
  const operacoes = planejarFusao(local, nuvem, ACERVO);
  assert.ok(!operacoes.length || operacoesValidas(operacoes));
  return aplicarOperacoes(nuvem, operacoes);
};

test('as peças de cada aparelho se somam, em qualquer ordem', () => {
  const celular = aparelho({ pecas: { ...aparelho().pecas, p1: { tipo: 'Bolsa' } }, looks: { l1: { pecas: ['p1'] } } });
  for (const ordem of [[celular, aparelho()], [aparelho(), celular]]) {
    const nuvem = ordem.reduce(conectar, armarioVazio());
    assert.deepEqual(Object.keys(nuvem.pecas).sort(), ['inicial-01', 'inicial-02', 'p1']);
    assert.deepEqual(nuvem.looks, celular.looks);
  }
});

test('peça inicial apagada em um aparelho não volta', () => {
  const semBolsa = aparelho({ pecas: { 'inicial-02': { tipo: 'Calça', usos: 0 } } });
  for (const ordem of [[semBolsa, aparelho()], [aparelho(), semBolsa]]) {
    assert.deepEqual(Object.keys(ordem.reduce(conectar, armarioVazio()).pecas), ['inicial-02']);
  }
});

test('edições da mesma peça inicial em aparelhos diferentes são preservadas', () => {
  const a = aparelho({ pecas: { ...aparelho().pecas, 'inicial-01': { tipo: 'Bolsa', usos: 3 } } });
  const b = aparelho({ pecas: { 'inicial-01': { tipo: 'Cinto', usos: 0 } } });
  const nuvem = [a, b].reduce(conectar, armarioVazio());
  assert.deepEqual(nuvem.pecas['inicial-01'], { tipo: 'Cinto', usos: 3 });
  // Apagada em outro aparelho, mas editada na nuvem: fica.
  assert.ok(conectar(nuvem, aparelho({ pecas: {} })).pecas['inicial-01']);
});

test('reconectar não duplica nem traz de volta o que foi apagado', () => {
  const local = aparelho({ pecas: { ...aparelho().pecas, p1: { tipo: 'Bolsa' } } });
  const nuvem = conectar(armarioVazio(), local);
  assert.deepEqual(conectar(nuvem, local), nuvem);
  const semP1 = aplicarOperacoes(nuvem, [{ colecao: 'pecas', id: 'p1', acao: 'delete' }]);
  assert.equal(conectar(semP1, local).pecas.p1, undefined);
});

test('o histórico fica com o uso mais recente e a maior contagem', () => {
  const uso = (vezes, ultimoUso) => aparelho({ usos: { a_b: { chave: 'a|b', vezes, ultimoUso } } });
  const nuvem = [uso(5, 10), uso(2, 20)].reduce(conectar, armarioVazio());
  assert.deepEqual(nuvem.usos.a_b, { chave: 'a|b', vezes: 5, ultimoUso: 20 });
});

test('recusa pedidos malformados', () => {
  const valida = { colecao: 'pecas', id: 'p1', acao: 'set', valor: {} };
  assert.ok(operacoesValidas([valida]));
  for (const mudanca of [{ colecao: 'removidos' }, { id: '__proto__' }, { id: '' }, { acao: 'x' }, { valor: null }]) {
    assert.ok(!operacoesValidas([{ ...valida, ...mudanca }]), JSON.stringify(mudanca));
  }
  assert.ok(!operacoesValidas([]));
  assert.ok(!operacoesValidas(null));
});
