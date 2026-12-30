// Ponto de entrada: liga as telas ao estado e carrega os dados.
import { SO_NESTE_NAVEGADOR, conectar } from './armazenamento.js';
import { $, criarBotao, mostrarMensagem } from './dom.js';
import { aoAtualizar, atualizarTela, estado } from './estado.js';
import { desenharTelaArmario } from './telas/armario.js';
import { iniciarTelaCadastro, liberarCadastro } from './telas/cadastro.js';
import { desenharTelaLook, iniciarTelaLook } from './telas/look.js';

const ABAS = { ver: 'Look', armario: 'Armário', novo: 'Adicionar' };

function abrirAba(ativa) {
  mostrarMensagem('');
  Object.keys(ABAS).forEach(id => { $(id).hidden = id !== ativa; });
  $('nav').replaceChildren(...Object.entries(ABAS).map(([id, titulo]) =>
    criarBotao(titulo, () => abrirAba(id), id === ativa)));
}

function mostrarSituacao(texto) {
  $('st').textContent = texto;
}

async function carregarArmario() {
  try {
    await conectar({
      aoMudarPecas(itens) {
        estado.itens = itens;
        mostrarSituacao(`${itens.length} peça(s) no armário${SO_NESTE_NAVEGADOR ? ', guardadas só neste navegador.' : '.'}`);
        liberarCadastro();
        atualizarTela();
      },
      aoMudarLooks(looks) {
        estado.looks = looks;
        atualizarTela();
      },
      aoMudarHistorico(historico) { estado.historico = historico; },
      aoFalhar: () => mostrarSituacao('Não consegui carregar o armário.'),
    });
  } catch {
    mostrarSituacao(SO_NESTE_NAVEGADOR
      ? 'Este navegador não permitiu guardar dados. Saia do modo anônimo e tente de novo.'
      : 'Entre na sua conta do Claude para salvar peças.');
  }
}

aoAtualizar(desenharTelaLook);
aoAtualizar(desenharTelaArmario);
iniciarTelaLook();
iniciarTelaCadastro();
abrirAba('ver');
atualizarTela();
carregarArmario();
