import { abrirAba } from '../abas.js';
import { removerLook } from '../armazenamento.js';
import { $, avisarFalhaAoSalvar, criar, criarBotao } from '../dom.js';
import { definirLook, estado } from '../estado.js';
import { criarMiniatura } from './lightbox.js';

function abrirLook(pecas) {
  definirLook(Object.fromEntries(pecas.map(peca => [peca.tipo, peca.id])), {});
  abrirAba('ver');
}

function criarBotaoApagar(look) {
  let confirmando = false;
  const botao = criarBotao('Apagar', () => {
    if (confirmando) {
      removerLook(look.id).catch(avisarFalhaAoSalvar);
      return;
    }
    confirmando = true;
    botao.textContent = 'Confirmar?';
  });
  return botao;
}

export function desenharTelaSalvos() {
  $('looks').replaceChildren(...estado.looks.map(look => {
    const pecas = (look.pecas || [])
      .map(id => estado.itens.find(peca => peca.id === id))
      .filter(Boolean);
    return criar('div', { className: 'salvo' },
      criar('div', { className: 'mini' }, ...pecas.map(peca => criarMiniatura(peca))),
      criar('div', { className: 'row' },
        criarBotao('Abrir', () => abrirLook(pecas), true), criarBotaoApagar(look)));
  }));
  if (!estado.looks.length) {
    $('looks').append(criar('p', { textContent: 'Nenhum look salvo ainda.' }));
  }
}
