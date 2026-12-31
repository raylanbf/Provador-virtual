import assert from 'node:assert/strict';
import { test } from 'node:test';
import { classificar, serveParaOcasiao, sugerirLook, temConflito } from '../js/combinacao.js';
import { CALOR, FRIO, TIPO, TRABALHO_E_FACULDADE } from '../js/constantes.js';
import { padronizarLegenda } from '../js/pecas.js';

const peca = (id, tipo, nome, extras = {}) =>
  ({ id, tipo, nome, foto: 'data:', para: [TRABALHO_E_FACULDADE], ...extras });
const contexto = (itens, extras = {}) =>
  ({ itens, ocasioes: [TRABALHO_E_FACULDADE], clima: CALOR, soCapsula: false, travadas: [], ...extras });

const blusa = peca('blusa', TIPO.CIMA, 'blusa preta');
const calca = peca('calca', TIPO.BAIXO, 'calça jeans');
const casaco = peca('casaco', TIPO.SOBREPOSICAO, 'casaco de lã cinza');

test('padroniza a legenda com objeto, cor e categoria', () => {
  assert.equal(padronizarLegenda('calça basic preta', TIPO.BAIXO, '', []), 'Calça preta • Basic');
  assert.equal(padronizarLegenda('', TIPO.CIMA, '', []), 'Parte de cima • Dia a dia');
});

test('manga longa não conta como volume amplo', () => {
  const classe = classificar(peca('x', TIPO.CIMA, 'blusa manga longa azul'));
  assert.equal(classe.volume, 'reto');
  assert.equal(classe.mangaLonga, true);
  assert.equal(classe.cor, 'azul');
});

test('bloqueia duas estampas e casaco pesado no calor', () => {
  const florida = classificar(peca('f', TIPO.CIMA, 'blusa florida'));
  assert.equal(temConflito([florida, florida], FRIO), true);
  assert.equal(temConflito([classificar(casaco)], CALOR), true);
  assert.equal(temConflito([classificar(casaco)], FRIO), false);
});

test('roupa esportiva não serve para trabalho, mas calçado esportivo serve', () => {
  const esportivo = { estilo: 'Esportivo' };
  assert.equal(serveParaOcasiao(peca('l', TIPO.BAIXO, 'legging', esportivo), contexto([])), false);
  assert.equal(serveParaOcasiao(peca('t', TIPO.CALCADO, 'tênis', esportivo), contexto([])), true);
});

test('sugere look, avisa repetição e informa o motivo da falha', () => {
  const itens = [blusa, calca];
  const primeiro = sugerirLook(contexto(itens), {});
  assert.deepEqual(primeiro.look, { [TIPO.CIMA]: 'blusa', [TIPO.BAIXO]: 'calca' });
  assert.equal(primeiro.repetido, false);
  assert.equal(sugerirLook(contexto(itens), primeiro.look).repetido, true);
  assert.equal(sugerirLook(contexto([blusa]), {}).erro, 'faltam-pecas');

  const estampadas = [peca('a', TIPO.CIMA, 'blusa florida'), peca('b', TIPO.BAIXO, 'saia xadrez')];
  assert.equal(sugerirLook(contexto(estampadas), {}).erro, 'conflito');
});

test('a peça travada sempre entra no look', () => {
  const itens = [blusa, calca, casaco, peca('blusa2', TIPO.CIMA, 'camisa branca')];
  for (let i = 0; i < 20; i++) {
    const { look } = sugerirLook(contexto(itens, { clima: FRIO, travadas: ['blusa2'] }), {});
    assert.equal(look[TIPO.CIMA], 'blusa2');
  }
});

test('mantém várias peças travadas e só troca o resto', () => {
  const itens = [blusa, calca, casaco, peca('blusa2', TIPO.CIMA, 'camisa branca'),
    peca('calca2', TIPO.BAIXO, 'calça preta'), peca('vestido', TIPO.UNICA, 'vestido preto')];
  const vistas = new Set();
  for (let i = 0; i < 40; i++) {
    const { look } = sugerirLook(contexto(itens, { clima: FRIO, travadas: ['blusa', 'casaco'] }), {});
    assert.equal(look[TIPO.CIMA], 'blusa');
    assert.equal(look[TIPO.SOBREPOSICAO], 'casaco');
    vistas.add(look[TIPO.BAIXO]);
  }
  assert.deepEqual([...vistas].sort(), ['calca', 'calca2']);
});

test('um filtro com duas ocasiões aceita peças de qualquer uma delas', () => {
  const fimDeSemana = { ocasioes: ['Passeio', 'Festa'], soCapsula: false };
  assert.equal(serveParaOcasiao({ ...blusa, para: ['Festa'] }, fimDeSemana), true);
  assert.equal(serveParaOcasiao({ ...blusa, para: ['Academia'] }, fimDeSemana), false);
});
