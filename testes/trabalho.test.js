import assert from 'node:assert/strict';
import { test } from 'node:test';
import { aplicarOperacoes, armarioVazio } from '../api/_operacoes.js';
import { ACERVO_INICIAL } from '../js/acervo-inicial.js';
import { TIPO } from '../js/constantes.js';
import { planejarFusao } from '../js/fusao.js';
import {
  CORES_DE_TRABALHO, CORES_PADRAO, DIAS, LIVRE, alternarRemoto, basesDaSemana, coresDaData, coresDoDia, dataDoDia,
  descreverDia, diaDeTrabalho, ehRemoto, escolherCorDaData, opcoesDeTrabalho,
} from '../js/trabalho.js';

const quarta = new Date(2026, 11, 30);
const sabado = new Date(2027, 0, 2);
const domingo = new Date(2027, 0, 3);
const opcoes = (cores, base, itens = ACERVO_INICIAL) =>
  opcoesDeTrabalho({ itens, soCapsula: false }, cores, base).map(peca => peca.id);

test('usa o dia real e, no fim de semana, a segunda seguinte', () => {
  assert.equal(diaDeTrabalho(quarta), 3);
  assert.equal(dataDoDia(3, quarta), '2026-12-30');
  assert.equal(dataDoDia(5, quarta), '2027-01-01');
  for (const data of [sabado, domingo]) {
    assert.equal(diaDeTrabalho(data), 1);
    assert.equal(dataDoDia(1, data), '2027-01-04');
  }
});

test('as cores padrão existem e o acervo tem peça para todos os dias', () => {
  for (const dia of Object.keys(DIAS)) {
    assert.ok(CORES_PADRAO[dia].every(cor => CORES_DE_TRABALHO.includes(cor)), dia);
    assert.ok(opcoes(CORES_PADRAO[dia]).length, DIAS[dia]);
  }
});

test('filtra pela cor, inclusive a segunda cor da peça, e só sugere roupa de trabalho', () => {
  assert.deepEqual(opcoes(['azul']), ['inicial-24']);
  assert.deepEqual(opcoes(['verde']), ['inicial-41']);
  assert.deepEqual(opcoes(['laranja']), []);
});

test('na sexta tudo vale, com as estampadas primeiro', () => {
  const livres = opcoes(CORES_PADRAO[5]);
  assert.deepEqual(livres.slice(0, 2).sort(), ['inicial-16', 'inicial-36']);
  assert.equal(livres.length, opcoes([LIVRE]).length);
});

test('sugere primeiro o que não briga com a calça', () => {
  const calcaRosa = ACERVO_INICIAL.find(peca => peca.id === 'inicial-05');
  assert.deepEqual(opcoes(['verde', 'branco'], calcaRosa).at(-1), 'inicial-41');
});

test('as calças base usam a escolha e completam o que falta', () => {
  const ids = ajustes => basesDaSemana(ACERVO_INICIAL, ajustes).map(peca => peca.id);
  assert.deepEqual(ids(null), ['inicial-05', 'inicial-38']);
  assert.deepEqual(ids({ bases: ['inicial-10', 'inicial-38'] }), ['inicial-10', 'inicial-38']);
  assert.deepEqual(ids({ bases: ['removida', 'inicial-38'] }), ['inicial-38', 'inicial-05']);
  assert.ok(basesDaSemana(ACERVO_INICIAL, null).every(peca => peca.tipo === TIPO.BAIXO));
});

test('de vestido, sugere só peça única de trabalho na cor pedida', () => {
  const vestidos = cores => opcoesDeTrabalho(
    { itens: ACERVO_INICIAL, soCapsula: false, tipo: TIPO.UNICA }, cores,
  ).map(peca => peca.id);
  assert.deepEqual(vestidos(CORES_PADRAO[1]), ['inicial-29', 'inicial-31']);
  assert.deepEqual(vestidos(['azul']), []);
});

test('remoto vale só para a data marcada', () => {
  const ajustes = { remotos: alternarRemoto({ remotos: ['2026-12-01'] }, 3, quarta) };
  assert.deepEqual(ajustes.remotos, ['2026-12-30']);
  assert.equal(ehRemoto(ajustes, 3, quarta), true);
  assert.equal(ehRemoto(ajustes, 3, new Date(2027, 0, 6)), false);
  assert.deepEqual(alternarRemoto(ajustes, 3, quarta), []);
});

test('cor editada substitui a padrão só naquele dia', () => {
  const ajustes = { cores: { 1: ['rosa'] } };
  assert.deepEqual(coresDoDia(ajustes, 1), ['rosa']);
  assert.deepEqual(coresDoDia(ajustes, 2), CORES_PADRAO[2]);
});

test('a cor escolhida vale só para a data e não muda a padrão', () => {
  const ajustes = { coresPorData: escolherCorDaData({ coresPorData: { '2026-12-01': 'azul' } }, 3, quarta, 'rosa') };
  assert.deepEqual(ajustes.coresPorData, { '2026-12-30': 'rosa' });
  assert.deepEqual(coresDaData(ajustes, 3, quarta).cores, ['rosa']);
  assert.deepEqual(coresDaData(ajustes, 3, new Date(2027, 0, 6)).cores, CORES_PADRAO[3]);
  assert.deepEqual(escolherCorDaData(ajustes, 3, quarta, null), {});
});

test('descreve o dia de hoje, outro dia e o fim de semana', () => {
  assert.equal(descreverDia(3, quarta), 'Hoje é quarta');
  assert.equal(descreverDia(4, quarta), 'Quinta');
  assert.equal(descreverDia(1, sabado), 'Sem trabalho hoje. Próxima segunda');
});

test('os ajustes chegam a um armário compartilhado antigo, sem apagar os de lá', () => {
  const { ajustes: _, ...antigo } = armarioVazio();
  const local = bases => ({ pecas: {}, looks: {}, usos: {}, ajustes: { trabalho: { bases } } });
  const conectar = (nuvem, aparelho) => aplicarOperacoes(nuvem, planejarFusao(aparelho, nuvem, []));
  const nuvem = conectar(antigo, local(['a']));
  assert.deepEqual(nuvem.ajustes.trabalho, { bases: ['a'] });
  assert.deepEqual(conectar(nuvem, local(['b'])).ajustes.trabalho, { bases: ['a'] });
});
