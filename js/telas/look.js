import {
  SO_NESTE_NAVEGADOR, atualizarPeca, criarLook, looksDisponiveis, obterIA, registrarUsoDoLook, removerLook,
} from '../armazenamento.js';
import {
  chaveDaCombinacao, pecasDaCombinacao, serveParaOcasiao, sugerirAjuste, sugerirAlternativa, sugerirLook,
} from '../combinacao.js';
import { CLIMAS, OCASIOES, TIPO } from '../constantes.js';
import { sugerirComIA } from '../consultora-ia.js';
import {
  $, avisarFalhaAoSalvar, criar, criarBotao, criarFoto, desenharOpcoes, mostrarMensagem,
} from '../dom.js';
import { atualizarTela, estado, pecasSelecionadas } from '../estado.js';
import { lerPixels } from '../imagem.js';
import { nomeDaPeca } from '../pecas.js';
import { lerSilhueta, posicionarPeca, posicionarVaga, proporcaoDoPalco } from '../proporcao.js';

const PREFERENCIA_IA = 'ia';
const MENSAGENS_DE_ERRO = {
  conflito: 'As regras de combinação bloquearam todas as opções. Cadastre uma peça neutra e lisa.',
  'faltam-pecas': 'Faltam peças para essa ocasião.',
};
// Classe CSS que define a camada de cada tipo.
const CAMADAS = {
  [TIPO.SOBREPOSICAO]: 'sobreposicao',
  [TIPO.CIMA]: 'cima',
  [TIPO.UNICA]: 'unica',
  [TIPO.BAIXO]: 'baixo',
  [TIPO.CALCADO]: 'calcado',
  [TIPO.BOLSA]: 'bolsa',
};
const TIPOS_COM_VAGA = [TIPO.BOLSA, TIPO.CALCADO];
const silhuetas = new Map(); // por foto, para não medir a mesma imagem de novo
let ia;

const contextoAtual = () => ({ ...estado, soCapsula: $('capsula').checked });

function mudarEstado(mudancas) {
  Object.assign(estado, mudancas);
  atualizarTela();
}

function criarVaga(tipo, comSobreposicao) {
  const vaga = criar('div', { className: `vaga ${CAMADAS[tipo]}`, textContent: tipo });
  Object.assign(vaga.style, posicionarVaga(tipo, comSobreposicao));
  return vaga;
}

/** A peça só aparece depois de medida, para não surgir no tamanho errado. */
function criarPecaNoPalco(peca, comSobreposicao) {
  const foto = criarFoto(peca);
  const figura = criar('figure', { className: CAMADAS[peca.tipo], hidden: true }, foto);
  const posicionar = () => {
    if (!silhuetas.has(peca.foto)) silhuetas.set(peca.foto, lerSilhueta(lerPixels(foto)));
    Object.assign(figura.style, posicionarPeca(peca, silhuetas.get(peca.foto), comSobreposicao));
    figura.hidden = false;
  };
  if (silhuetas.has(peca.foto)) posicionar();
  else foto.onload = posicionar;
  foto.loading = 'eager'; // escondida, uma imagem lazy não carregaria
  return figura;
}

function criarItemDoLook(peca) {
  const travada = estado.ancora === peca.id;
  return criar('div', { className: 'item' },
    criar('span', { textContent: nomeDaPeca(peca) }),
    criarBotao(travada ? 'Âncora travada' : 'Travar âncora',
      () => mudarEstado({ ancora: travada ? null : peca.id }), travada));
}

function desenharSelecao() {
  const pecas = pecasSelecionadas();
  const comSobreposicao = pecas.some(peca => peca.tipo === TIPO.SOBREPOSICAO);
  const vagas = pecas.length
    ? TIPOS_COM_VAGA.filter(tipo => !pecas.some(peca => peca.tipo === tipo))
    : [];
  $('tela').replaceChildren(
    ...pecas.map(peca => criarPecaNoPalco(peca, comSobreposicao)),
    ...vagas.map(tipo => criarVaga(tipo, comSobreposicao)),
  );
  $('tela').style.aspectRatio = pecas.length ? proporcaoDoPalco(comSobreposicao) : '';
  $('pecas').replaceChildren(...pecas.map(criarItemDoLook));
}

function desenharAlternativa() {
  const pecas = pecasDaCombinacao(estado.itens, estado.alternativa);
  $('altBox').hidden = !pecas.length;
  $('alt').replaceChildren(
    ...pecas.map(criarFoto),
    criarBotao('Usar esta', () => mudarEstado({ selecao: estado.alternativa, alternativa: estado.selecao })),
  );
}

function abrirLook(pecas) {
  mudarEstado({
    selecao: Object.fromEntries(pecas.map(peca => [peca.tipo, peca.id])),
    alternativa: {},
  });
  scrollTo(0, 0);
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

function desenharLooksSalvos() {
  $('looks').replaceChildren(...estado.looks.map(look => {
    const pecas = (look.pecas || [])
      .map(id => estado.itens.find(peca => peca.id === id))
      .filter(Boolean);
    return criar('div', { className: 'mini' }, ...pecas.map(criarFoto),
      criarBotao('Abrir', () => abrirLook(pecas)), criarBotaoApagar(look));
  }));
}

export function desenharTelaLook() {
  desenharOpcoes('ocs', OCASIOES, estado.ocasiao, ocasiao => mudarEstado({ ocasiao }));
  desenharOpcoes('climas', CLIMAS, estado.clima, clima => mudarEstado({ clima }));
  desenharSelecao();
  desenharAlternativa();
  desenharLooksSalvos();
}

function sugerirPorRegras() {
  const contexto = contextoAtual();
  const { look = {}, alternativa = {}, nome, motivos, repetido, erro } = sugerirLook(contexto, estado.selecao);
  mudarEstado({ selecao: look, alternativa });
  if (erro) {
    mostrarMensagem(MENSAGENS_DE_ERRO[erro]);
    return;
  }
  const aviso = repetido ? 'Não achei outra combinação. ' : '';
  const titulo = nome ? `${nome}: ` : '';
  mostrarMensagem(`${aviso}${titulo}${motivos.join('; ')}.${sugerirAjuste(contexto, look)}`);
}

async function sugerirPelaIA(pecas) {
  $('go').disabled = true;
  mostrarMensagem('Pensando no look…');
  try {
    const { look, motivo } = await sugerirComIA(ia, pecas, contextoAtual(), pecasSelecionadas());
    const contexto = contextoAtual();
    mudarEstado({ selecao: look, alternativa: sugerirAlternativa(contexto, look) });
    mostrarMensagem(motivo + sugerirAjuste(contexto, look));
  } catch {
    sugerirPorRegras();
    $('msg').textContent += ' (A IA não respondeu, então foi sorteio.)';
  }
  $('go').disabled = false;
}

function aoPedirSugestao() {
  const contexto = contextoAtual();
  const pecas = estado.itens.filter(p => serveParaOcasiao(p, contexto) || p.id === estado.ancora);
  if ($('usarIA').checked && ia && pecas.length) return sugerirPelaIA(pecas);
  return sugerirPorRegras();
}

async function aoSalvarLook() {
  const ids = pecasSelecionadas().map(peca => peca.id);
  if (!looksDisponiveis() || !ids.length) {
    mostrarMensagem('Monte um look primeiro.');
    return;
  }
  try {
    await criarLook(ids);
    mostrarMensagem('Look salvo.');
  } catch {
    avisarFalhaAoSalvar();
  }
}

async function aoRegistrarUso() {
  const pecas = pecasSelecionadas();
  if (!pecas.length) {
    mostrarMensagem('Monte um look primeiro.');
    return;
  }
  $('usei').disabled = true;
  try {
    for (const peca of pecas) await atualizarPeca(peca.id, { usos: (peca.usos || 0) + 1 });
    const chave = chaveDaCombinacao(estado.itens, estado.selecao);
    const usoAnterior = estado.historico.find(uso => uso.chave === chave);
    await registrarUsoDoLook(chave, (usoAnterior?.vezes || 0) + 1);
    mostrarMensagem('Uso registrado.');
  } catch {
    avisarFalhaAoSalvar();
  }
  $('usei').disabled = false;
}

// O localStorage pode estar bloqueado; nesse caso a preferência só não é lembrada.
function lembrarPreferenciaDeIA() {
  try {
    $('usarIA').checked = localStorage.getItem(PREFERENCIA_IA) === 'sim';
  } catch { /* segue desmarcado */ }
  $('usarIA').onchange = () => {
    try {
      localStorage.setItem(PREFERENCIA_IA, $('usarIA').checked ? 'sim' : 'nao');
    } catch { /* vale só para esta visita */ }
  };
}

export function iniciarTelaLook() {
  $('go').onclick = aoPedirSugestao;
  $('salvar').onclick = aoSalvarLook;
  $('usei').onclick = aoRegistrarUso;
  $('capsula').onchange = atualizarTela;
  $('usarIA').parentElement.hidden = SO_NESTE_NAVEGADOR;
  lembrarPreferenciaDeIA();
  obterIA().then(recurso => { ia = recurso; }).catch(() => {});
}
