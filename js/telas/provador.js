import {
  SO_NESTE_NAVEGADOR, atualizarPeca, criarLook, looksDisponiveis, obterIA, registrarUsoDoLook,
} from '../armazenamento.js';
import {
  chaveDaCombinacao, pecasDaCombinacao, serveParaOcasiao, sugerirAjuste, sugerirAlternativa, sugerirLook,
} from '../combinacao.js';
import {
  CLIMAS, FILTROS_DE_OCASIAO, FILTROS_DE_PECA_UNICA, FORMATOS, PAR, PECA_UNICA, TIPO, TIPOS,
} from '../constantes.js';
import { sugerirComIA } from '../consultora-ia.js';
import {
  $, avisarFalhaAoSalvar, criar, criarBotao, criarBotaoDeIcone, criarFoto, criarIcone, criarNome,
  mostrarMensagem,
} from '../dom.js';
import {
  alternarPeca, alternarTrava, atualizarTela, colocarNoLook, definirLook, estado, pecasSelecionadas,
  tirarDoLook,
} from '../estado.js';

const PREFERENCIA_IA = 'ia';
const MENSAGENS_DE_ERRO = {
  conflito: 'As regras de combinação bloquearam todas as opções. Cadastre uma peça neutra e lisa.',
  'faltam-pecas': 'Faltam peças para essa ocasião.',
};
const OPCIONAIS = [TIPO.SOBREPOSICAO, TIPO.CALCADO, TIPO.BOLSA];
let ia;

const contextoAtual = () => ({
  ...estado,
  ocasioes: FILTROS_DE_OCASIAO[estado.ocasiao],
  soCapsula: $('capsula').checked,
});

const outroFormato = formato => (formato === PAR ? PECA_UNICA : PAR);

/** Peças que podem entrar em um look do formato: as do outro formato ficam de fora. */
const pecasDoFormato = (itens, formato) =>
  itens.filter(peca => !FORMATOS[outroFormato(formato)].includes(peca.tipo));

const temPecaParaFormato = (formato, contexto) => FORMATOS[formato].every(tipo =>
  contexto.itens.some(peca => peca.tipo === tipo && serveParaOcasiao(peca, contexto)));

const formatoTravado = () => pecasSelecionadas().some(peca =>
  estado.travadas.includes(peca.id) && FORMATOS[estado.formato].includes(peca.tipo));

/** Monta um look no formato pedido e deixa o anterior à mão em "Alternativa rápida". */
function mudarFormato(formato) {
  if (formato === estado.formato) return;
  if (formatoTravado()) {
    mostrarMensagem('Destrave a roupa atual para mudar o formato do look.');
    return;
  }
  if (!temPecaParaFormato(formato, contextoAtual())) {
    mostrarMensagem(`Faltam peças para "${formato}" neste filtro.`);
    return;
  }
  const anterior = estado.selecao;
  estado.formato = formato;
  sugerirPorRegras();
  if (Object.keys(anterior).length) definirLook(estado.selecao, anterior);
}

function escolherOcasiao(ocasiao) {
  const mudou = ocasiao !== estado.ocasiao;
  estado.ocasiao = ocasiao;
  atualizarTela();
  if (!mudou || formatoTravado()) return;
  const formato = FILTROS_DE_PECA_UNICA.includes(ocasiao) ? PECA_UNICA : PAR;
  if (temPecaParaFormato(formato, contextoAtual())) mudarFormato(formato);
}

function escolherClima(clima) {
  estado.clima = clima;
  atualizarTela();
}

function criarPilula(texto, ativa, aoEscolher) {
  const pilula = criarBotao(texto, () => aoEscolher(texto), ativa);
  pilula.setAttribute('aria-pressed', ativa);
  return pilula;
}

const criarPilulaDeOcasiao = nome => criarPilula(nome, nome === estado.ocasiao, escolherOcasiao);

function desenharFiltros() {
  const [trabalho, casual, noite, fimDeSemana, ...outras] = Object.keys(FILTROS_DE_OCASIAO);
  $('filtrosDoLook').replaceChildren(
    ...[trabalho, casual, noite, fimDeSemana].map(criarPilulaDeOcasiao),
    ...CLIMAS.map(nome => criarPilula(nome, nome === estado.clima, escolherClima)),
    ...outras.map(criarPilulaDeOcasiao),
  );
  $('formatos').replaceChildren(...Object.keys(FORMATOS).map(nome =>
    criarPilula(nome, nome === estado.formato, mudarFormato)));
}

/** Passa para a peça anterior ou seguinte do tipo; os opcionais incluem a posição "sem peça". */
function trocarPeca(tipo, passo) {
  const contexto = contextoAtual();
  const atual = estado.itens.find(peca => peca.id === estado.selecao[tipo]);
  const opcoes = estado.itens.filter(peca =>
    peca.tipo === tipo && (peca === atual || serveParaOcasiao(peca, contexto)));
  if (!opcoes.length) {
    mostrarMensagem(`Nenhuma peça em "${tipo}" para este filtro.`);
    return;
  }
  mostrarMensagem('');
  if (OPCIONAIS.includes(tipo)) opcoes.unshift(undefined);

  const indice = opcoes.indexOf(atual);
  const inicio = indice < 0 && passo < 0 ? 0 : indice;
  const proxima = opcoes[(inicio + passo + opcoes.length) % opcoes.length];
  if (proxima) colocarNoLook(proxima);
  else tirarDoLook(tipo);
}

function criarSeta(tipo, passo, travada) {
  const rotulo = `${passo < 0 ? 'Anterior' : 'Próxima'}: ${tipo}`;
  const seta = criarBotaoDeIcone(passo < 0 ? 'esquerda' : 'direita', rotulo, () => {
    trocarPeca(tipo, passo);
    // O cartão foi redesenhado: devolve o foco para quem usa teclado.
    document.querySelector(`[aria-label="${rotulo}"]`)?.focus();
  }, 'seta');
  seta.disabled = travada;
  return seta;
}

function criarCadeado(peca, travada) {
  const cadeado = criarBotaoDeIcone(travada ? 'cadeado' : 'aberto',
    `${travada ? 'Destravar' : 'Travar'}: ${peca.tipo}`, () => alternarTrava(peca.id), 'cadeado');
  cadeado.setAttribute('aria-pressed', travada);
  return cadeado;
}

function criarCartao(tipo, classe, textoVazio) {
  const peca = pecasSelecionadas().find(item => item.tipo === tipo);
  const travada = Boolean(peca) && estado.travadas.includes(peca.id);
  const cartao = criar('section', { className: `cartao ${classe}` },
    criar('h2', { textContent: tipo }),
    criar('div', { className: 'vitrine' },
      criarSeta(tipo, -1, travada),
      peca ? criarFoto(peca) : criar('span', { className: 'vazio', textContent: textoVazio }),
      criarSeta(tipo, 1, travada)),
  );
  if (peca) cartao.append(criarNome(peca), criarCadeado(peca, travada));
  return cartao;
}

function desenharLook() {
  const usaPecaUnica = estado.formato === PECA_UNICA;
  const roupas = usaPecaUnica
    ? [criarCartao(TIPO.UNICA, 'unica', 'Use as setas')]
    : [criarCartao(TIPO.CIMA, 'cima', 'Use as setas'), criarCartao(TIPO.BAIXO, 'baixo', 'Use as setas')];
  $('tela').className = usaPecaUnica ? 'com-unica' : '';
  $('tela').replaceChildren(
    ...roupas,
    criarCartao(TIPO.SOBREPOSICAO, 'sobreposicao', 'Sem peça'),
    criar('section', { className: 'cartao acessorios' },
      criar('h2', { textContent: 'Calçado e bolsa' }),
      criar('div', { className: 'par' },
        criarCartao(TIPO.CALCADO, 'acessorio', 'Sem peça'),
        criarCartao(TIPO.BOLSA, 'acessorio', 'Sem peça'))),
  );
}

const tudoTravado = () => {
  const pecas = pecasSelecionadas();
  return pecas.length > 0 && pecas.every(peca => estado.travadas.includes(peca.id));
};

function desenharBotaoTravarLook() {
  const travado = tudoTravado();
  $('travar').setAttribute('aria-pressed', travado);
  $('travar').querySelector('.circulo').replaceChildren(criarIcone(travado ? 'cadeado' : 'aberto'));
  $('travar').lastElementChild.textContent = travado ? 'Destravar Look' : 'Travar Look';
}

function desenharAlternativa() {
  const pecas = pecasDaCombinacao(estado.itens, estado.alternativa);
  $('altBox').hidden = !pecas.length;
  $('alt').replaceChildren(
    ...pecas.map(criarFoto),
    criarBotao('Usar esta', () => definirLook(estado.alternativa, estado.selecao)),
  );
}

function desenharDisponiveis() {
  const contexto = contextoAtual();
  const pecas = TIPOS.flatMap(tipo =>
    estado.itens.filter(peca => peca.tipo === tipo && serveParaOcasiao(peca, contexto)));
  $('disponiveis').replaceChildren(...pecas.map(peca => {
    const escolhida = estado.selecao[peca.tipo] === peca.id;
    const botao = criar('button', { type: 'button', onclick: () => alternarPeca(peca) }, criarFoto(peca));
    botao.setAttribute('aria-pressed', escolhida);
    return botao;
  }));
  if (!pecas.length) {
    $('disponiveis').append(criar('p', { textContent: 'Nenhuma peça para este filtro.' }));
  }
}

export function desenharTelaProvador() {
  desenharFiltros();
  desenharLook();
  desenharBotaoTravarLook();
  desenharAlternativa();
  desenharDisponiveis();
}

function sugerirPorRegras() {
  const contexto = contextoAtual();
  contexto.itens = pecasDoFormato(contexto.itens, estado.formato);
  const { look = {}, alternativa = {}, nome, motivos, repetido, erro } = sugerirLook(contexto, estado.selecao);
  if (erro && estado.travadas.length) {
    mostrarMensagem('Nada combina com as peças travadas neste filtro. Destrave alguma e tente de novo.');
    return;
  }
  definirLook(look, alternativa);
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
    contexto.itens = pecasDoFormato(contexto.itens, estado.formato);
    definirLook(look, sugerirAlternativa(contexto, look));
    mostrarMensagem(motivo + sugerirAjuste(contexto, look));
  } catch {
    sugerirPorRegras();
    $('msg').textContent += ' (A IA não respondeu, então foi sorteio.)';
  }
  $('go').disabled = false;
}

function aoTrocarTudo() {
  if (tudoTravado()) {
    mostrarMensagem('Todas as peças estão travadas. Destrave alguma para trocar.');
    return undefined;
  }
  const contexto = contextoAtual();
  const pecas = pecasDoFormato(estado.itens, estado.formato).filter(p => serveParaOcasiao(p, contexto) || estado.travadas.includes(p.id));
  if ($('usarIA').checked && ia && pecas.length) return sugerirPelaIA(pecas);
  return sugerirPorRegras();
}

function aoTravarLook() {
  const pecas = pecasSelecionadas();
  if (!pecas.length) {
    mostrarMensagem('Monte um look primeiro.');
    return;
  }
  estado.travadas = tudoTravado() ? [] : pecas.map(peca => peca.id);
  atualizarTela();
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

export function iniciarTelaProvador() {
  $('go').onclick = aoTrocarTudo;
  $('travar').onclick = aoTravarLook;
  $('salvar').onclick = aoSalvarLook;
  $('usei').onclick = aoRegistrarUso;
  $('capsula').onchange = atualizarTela;
  $('usarIA').parentElement.hidden = SO_NESTE_NAVEGADOR;
  lembrarPreferenciaDeIA();
  obterIA().then(recurso => { ia = recurso; }).catch(() => {});
}
