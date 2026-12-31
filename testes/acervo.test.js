import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { ACERVO_INICIAL } from '../js/acervo-inicial.js';
import { sugerirLook } from '../js/combinacao.js';
import { CLIMAS, OCASIOES, TIPOS } from '../js/constantes.js';

const raiz = new URL('../', import.meta.url);

test('cada peça do acervo tem id único, foto existente, tipo e ocasiões válidos', () => {
  assert.equal(new Set(ACERVO_INICIAL.map(p => p.id)).size, ACERVO_INICIAL.length);
  assert.equal(readdirSync(new URL('imagens/', raiz)).length, ACERVO_INICIAL.length);
  for (const peca of ACERVO_INICIAL) {
    assert.ok(existsSync(new URL(peca.foto, raiz)), peca.foto);
    assert.ok(TIPOS.includes(peca.tipo), peca.tipo);
    assert.ok(peca.para.length && peca.para.every(o => OCASIOES.includes(o)), peca.id);
  }
});

test('o acervo monta look para todas as ocasiões e climas', () => {
  for (const ocasiao of OCASIOES) {
    for (const clima of CLIMAS) {
      const contexto = { itens: ACERVO_INICIAL, ocasioes: [ocasiao], clima, soCapsula: false, travadas: [] };
      assert.equal(sugerirLook(contexto, {}).erro, undefined, `${ocasiao} / ${clima}`);
    }
  }
});
