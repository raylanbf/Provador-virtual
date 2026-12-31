import assert from 'node:assert/strict';
import { test } from 'node:test';
import { criarAutossalvar } from '../js/autossalvar.js';

const esperar = ms => new Promise(resolve => setTimeout(resolve, ms));

test('grava uma vez só depois da digitação e ignora texto igual', async () => {
  const gravados = [];
  const auto = criarAutossalvar({ inicial: '', salvar: async v => gravados.push(v), avisar() {}, espera: 10 });
  ['a', 'ab', 'abc'].forEach(auto.agendar);
  await esperar(40);
  await auto.concluir();
  assert.deepEqual(gravados, ['abc']);
});

test('depois de uma falha, tenta de novo o mesmo texto', async () => {
  const avisos = [];
  let falhar = true;
  const salvar = async () => { if (falhar) throw new Error('sem rede'); };
  const auto = criarAutossalvar({ inicial: '', salvar, avisar: a => avisos.push(a), espera: 1000 });
  auto.agendar('nota');
  await auto.concluir();
  falhar = false;
  await auto.concluir();
  assert.deepEqual(avisos, ['salvando', 'erro', 'salvando', 'salvo']);
});
