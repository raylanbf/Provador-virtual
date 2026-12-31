// Ponto de entrada: liga as telas ao estado e carrega os dados.
import { abrirAba } from './abas.js';
import { FORA_DO_CLAUDE, NA_NUVEM, conectar } from './armazenamento.js';
import { $ } from './dom.js';
import { aoAtualizar, atualizarTela, estado } from './estado.js';
import { desenharTelaArmario, iniciarTelaArmario, mostrarBusca } from './telas/armario.js';
import { desenharBarraDaSemana, iniciarBarraDaSemana } from './telas/barra-da-semana.js';
import { iniciarTelaCadastro, liberarCadastro } from './telas/cadastro.js';
import { iniciarConfig } from './telas/config.js';
import { iniciarLightbox } from './telas/lightbox.js';
import { desenharTelaProvador, iniciarTelaProvador } from './telas/provador.js';
import { desenharTelaSalvos } from './telas/salvos.js';
import { desenharTelaTrabalho, iniciarTelaTrabalho } from './telas/trabalho.js';

function iniciarTopo() {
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

function descreverLocal() {
  if (NA_NUVEM) return ', iguais em todos os seus aparelhos.';
  return FORA_DO_CLAUDE ? ', guardadas só neste aparelho.' : '.';
}

function descreverFalha({ status } = {}) {
  if (!NA_NUVEM) return 'Não consegui carregar o armário.';
  return status === 401
    ? 'O código deste aparelho não vale mais. Desconecte e digite o novo em Configurações.'
    : 'Sem conexão com o armário compartilhado. Vou tentar de novo em instantes.';
}

async function carregarArmario() {
  try {
    await conectar({
      aoMudarPecas(itens) {
        estado.itens = itens;
        mostrarSituacao(`${itens.length} peça(s) no armário${descreverLocal()}`);
        liberarCadastro();
        atualizarTela();
      },
      aoMudarLooks(looks) {
        estado.looks = looks;
        atualizarTela();
      },
      aoMudarHistorico(historico) { estado.historico = historico; },
      aoMudarAjustesDeTrabalho(ajustes) {
        estado.ajustesDeTrabalho = ajustes;
        atualizarTela();
      },
      aoFalhar: erro => mostrarSituacao(descreverFalha(erro)),
    });
  } catch {
    mostrarSituacao(FORA_DO_CLAUDE
      ? 'Este navegador não permitiu guardar dados. Saia do modo anônimo e tente de novo.'
      : 'Entre na sua conta do Claude para salvar peças.');
  }
}

aoAtualizar(desenharBarraDaSemana);
aoAtualizar(desenharTelaProvador);
aoAtualizar(desenharTelaArmario);
aoAtualizar(desenharTelaSalvos);
aoAtualizar(desenharTelaTrabalho);
iniciarTopo();
iniciarConfig();
iniciarTelaProvador();
iniciarTelaArmario();
iniciarTelaCadastro();
iniciarTelaTrabalho();
iniciarLightbox();
iniciarBarraDaSemana();
abrirAba('ver');
atualizarTela();
carregarArmario();
