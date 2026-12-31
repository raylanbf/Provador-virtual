// Ponto de entrada: liga as telas ao estado e carrega os dados.
import { abrirAba } from './abas.js';
import { SO_NESTE_NAVEGADOR, conectar } from './armazenamento.js';
import { $ } from './dom.js';
import { aoAtualizar, atualizarTela, estado } from './estado.js';
import { desenharTelaArmario, iniciarTelaArmario, mostrarBusca } from './telas/armario.js';
import { iniciarTelaCadastro, liberarCadastro } from './telas/cadastro.js';
import { desenharTelaProvador, iniciarTelaProvador } from './telas/provador.js';
import { desenharTelaSalvos } from './telas/salvos.js';

function iniciarTopo() {
  $('abrirConfig').onclick = () => $('config').showModal();
  $('fecharConfig').onclick = () => $('config').close();
  $('abrirBusca').onclick = () => {
    const abrir = $('busca').hidden;
    abrirAba('armario');
    mostrarBusca(abrir);
  };
  $('abrirCadastro').onclick = () => abrirAba('novo');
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

aoAtualizar(desenharTelaProvador);
aoAtualizar(desenharTelaArmario);
aoAtualizar(desenharTelaSalvos);
iniciarTopo();
iniciarTelaProvador();
iniciarTelaArmario();
iniciarTelaCadastro();
abrirAba('ver');
atualizarTela();
carregarArmario();
