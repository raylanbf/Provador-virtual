// Tela "Trabalho": abre no dia real do aparelho e sugere, na cor do dia, um vestido ou um par com calça base.
import { abrirAba } from '../abas.js';
import { salvarAjustesDeTrabalho } from '../armazenamento.js';
import { TIPO } from '../constantes.js';
import {
  $, avisarFalhaAoSalvar, criar, criarBotaoDeIcone, criarNome, criarPilula, mostrarMensagem,
} from '../dom.js';
import { atualizarTela, definirLook, estado } from '../estado.js';
import { nomeDaPeca } from '../pecas.js';
import {
  CORES_DE_TRABALHO, DIAS, alternarRemoto, basesDaSemana, coresDaData, descreverDia, diaDeTrabalho,
  ehRemoto, escolherCorDaData, opcoesDeTrabalho,
} from '../trabalho.js';
import { abrirEditorDeCores } from './cores-da-semana.js';
import { criarMiniatura } from './lightbox.js';
import { criarPilulaDeCor, rotuloDaCor } from './pilula-de-cor.js';

let dataMostrada;

/** Lê a data do aparelho; se o dia virou, volta para a sugestão de hoje. */
function acompanharData() {
  const hoje = new Date();
  if (dataMostrada === hoje.toDateString()) return;
  dataMostrada = hoje.toDateString();
  Object.assign(estado.trabalho, { dia: diaDeTrabalho(hoje), pecaId: null });
}

/** Tudo o que a tela mostra, calculado a partir do estado. */
function sugestaoAtual() {
  const { dia, pecaId, indiceDaBase, usaVestido } = estado.trabalho;
  const bases = basesDaSemana(estado.itens, estado.ajustesDeTrabalho);
  const base = usaVestido ? undefined : bases[indiceDaBase] ?? bases[0];
  const { cores } = coresDaData(estado.ajustesDeTrabalho, dia, new Date());
  const opcoes = opcoesDeTrabalho({
    itens: estado.itens,
    soCapsula: $('capsula').checked,
    tipo: usaVestido ? TIPO.UNICA : TIPO.CIMA,
  }, cores, base);
  const indice = Math.max(0, opcoes.findIndex(peca => peca.id === pecaId));
  return { bases, base, cores, opcoes, indice, peca: opcoes[indice] };
}

function mudar(mudancas) {
  mostrarMensagem('');
  Object.assign(estado.trabalho, mudancas);
  atualizarTela();
}

export const mostrarDia = dia => mudar({ dia, pecaId: null });

/** Mostra a mudança na hora e desfaz se a gravação falhar. */
async function mudarAjustes(mudancas) {
  const anteriores = estado.ajustesDeTrabalho;
  if (!anteriores) throw new Error('Ajustes ainda não carregados');
  estado.ajustesDeTrabalho = { ...anteriores, ...mudancas };
  atualizarTela();
  try {
    await salvarAjustesDeTrabalho(estado.ajustesDeTrabalho);
  } catch (erro) {
    estado.ajustesDeTrabalho = anteriores;
    atualizarTela();
    throw erro;
  }
}

function desenharDias(hoje) {
  $('diasDeTrabalho').replaceChildren(...Object.entries(DIAS).map(([chave, nome]) => {
    const dia = Number(chave);
    const pilula = criarPilula(nome.slice(0, 3), dia === estado.trabalho.dia,
      () => mostrarDia(dia));
    pilula.setAttribute('aria-label', nome);
    return pilula;
  }));
  const { dia } = estado.trabalho;
  const { cores, escolhida } = coresDaData(estado.ajustesDeTrabalho, dia, hoje);
  $('resumoDoDia').textContent = `${descreverDia(dia, hoje)}. ${escolhida ? 'Cor escolhida' : 'Cores do dia'}: ${
    cores.map(rotuloDaCor).join(', ')}.`;
}

/** Botões para trocar a cor só naquela data, sem mexer nas cores padrão do dia. */
export function criarPilulasDaData(dia, hoje, aoEscolher = () => {}) {
  const { escolhida } = coresDaData(estado.ajustesDeTrabalho, dia, hoje);
  const escolher = cor => {
    aoEscolher();
    mostrarMensagem('');
    estado.trabalho.pecaId = null;
    mudarAjustes({ coresPorData: escolherCorDaData(estado.ajustesDeTrabalho, dia, hoje, cor) })
      .catch(avisarFalhaAoSalvar);
  };
  return [
    criarPilula('Cor do dia', !escolhida, () => escolher(null)),
    ...CORES_DE_TRABALHO.map(cor => criarPilulaDeCor(cor, cor === escolhida, escolher)),
  ];
}

function criarSeta(passo, { opcoes, indice }) {
  const rotulo = passo < 0 ? 'Peça de trabalho anterior' : 'Próxima peça de trabalho';
  const seta = criarBotaoDeIcone(passo < 0 ? 'esquerda' : 'direita', rotulo, () => {
    mudar({ pecaId: opcoes[(indice + passo + opcoes.length) % opcoes.length].id });
    // O cartão foi redesenhado: devolve o foco para quem usa teclado.
    document.querySelector(`[aria-label="${rotulo}"]`)?.focus();
  }, 'seta');
  seta.disabled = opcoes.length < 2;
  return seta;
}

function criarCartao(titulo, peca, textoVazio, setas = []) {
  const foto = peca ? criarMiniatura(peca) : criar('span', { className: 'vazio', textContent: textoVazio });
  const cartao = criar('section', { className: 'cartao' },
    criar('h2', { textContent: titulo }),
    criar('div', { className: 'vitrine' }, ...(setas.length ? [setas[0], foto, setas[1]] : [foto])));
  if (peca) cartao.append(criarNome(peca));
  return cartao;
}

/** As 2 calças base e a opção de ir de vestido, sem calça. */
function desenharBases({ bases, base, peca }) {
  const { usaVestido } = estado.trabalho;
  const calcas = bases.map((opcao, i) => {
    // Guarda a peça atual: trocar a calça não pode trocar a parte de cima.
    const pilula = criarPilula(`Calça ${i + 1}`, opcao === base,
      () => mudar({ indiceDaBase: i, usaVestido: false, pecaId: peca?.id ?? null }));
    pilula.setAttribute('aria-label', `Calça ${i + 1}: ${nomeDaPeca(opcao)}`);
    return pilula;
  });
  $('basesDaSemana').replaceChildren(...calcas,
    criarPilula('Vestido', usaVestido, () => mudar({ usaVestido: !usaVestido, pecaId: null })));
}

function desenharSugestao(sugestao) {
  const { base, cores, opcoes, indice, peca } = sugestao;
  const posicao = opcoes.length ? ` (${indice + 1} de ${opcoes.length})` : '';
  const { usaVestido } = estado.trabalho;
  const nomesDasCores = cores.map(rotuloDaCor).join(', ');
  const setas = [criarSeta(-1, sugestao), criarSeta(1, sugestao)];
  $('lookDeTrabalho').className = usaVestido ? 'com-unica' : '';
  $('lookDeTrabalho').replaceChildren(...(usaVestido
    ? [criarCartao(`${TIPO.UNICA}${posicao}`, peca,
      `Nenhum vestido de trabalho em ${nomesDasCores}. Toque em "livre" para ver todos.`, setas)]
    : [
      criarCartao(`${TIPO.CIMA}${posicao}`, peca, `Nenhuma peça de trabalho em ${nomesDasCores}`, setas),
      criarCartao('Calça base', base, 'Cadastre uma parte de baixo'),
    ]));
  desenharBases(sugestao);
  $('trocarPecaDeTrabalho').disabled = opcoes.length < 2;
  $('usarNoProvador').disabled = !peca || !(base || usaVestido);
}

export function desenharTelaTrabalho() {
  acompanharData();
  const hoje = new Date();
  const remoto = ehRemoto(estado.ajustesDeTrabalho, estado.trabalho.dia, hoje);
  desenharDias(hoje);
  $('remoto').checked = remoto;
  $('diaRemoto').hidden = !remoto;
  $('diaPresencial').hidden = remoto;
  if (remoto) return;
  $('coresDeAgora').replaceChildren(...criarPilulasDaData(estado.trabalho.dia, hoje));
  desenharSugestao(sugestaoAtual());
}

function aoTrocarPeca() {
  const { opcoes, indice } = sugestaoAtual();
  mudar({ pecaId: opcoes[(indice + 1) % opcoes.length].id });
}

function aoUsarNoProvador() {
  const { peca, base } = sugestaoAtual();
  estado.ocasiao = 'Trabalho';
  definirLook({ [peca.tipo]: peca.id, ...(base && { [TIPO.BAIXO]: base.id }) }, {});
  abrirAba('ver');
}

export function iniciarTelaTrabalho() {
  acompanharData();
  $('remoto').onchange = () => {
    const remotos = alternarRemoto(estado.ajustesDeTrabalho, estado.trabalho.dia, new Date());
    mudarAjustes({ remotos }).catch(() => {
      atualizarTela();
      avisarFalhaAoSalvar();
    });
  };
  $('trocarPecaDeTrabalho').onclick = aoTrocarPeca;
  $('usarNoProvador').onclick = aoUsarNoProvador;
  $('editarCores').onclick = () => abrirEditorDeCores(mudarAjustes);
  // O app pode ficar aberto de um dia para o outro.
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && dataMostrada !== new Date().toDateString()) atualizarTela();
  });
}
