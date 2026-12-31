// Motor de regras que monta looks. Não acessa a tela nem o banco.
// Combinação: { [tipo]: idDaPeca }. Contexto: { itens, ocasioes, clima, soCapsula, travadas, historico }.
import {
  CALOR, ESTILO_ESPORTIVO, ESTILO_FESTA, FACULDADE, FRIO, TIPO, TIPOS, TRABALHO, TRABALHO_E_FACULDADE,
} from './constantes.js';
import { avaliarHistorico, nomearLook } from './formulas.js';
import { ehBasic, legendaOriginal, nomeDaPeca, ocasioesDaPeca } from './pecas.js';

const TENTATIVAS = 50;
const MELHORES_CANDIDATOS = 3;
const CHANCE_PECA_UNICA = 0.4;
const CHANCE_SEM_SOBREPOSICAO = 0.5;

const ESTAMPADO = 'estampado';
// A primeira cor que casar vence, por isso a ordem importa.
const PADROES_DE_COR = [
  [ESTAMPADO, /estampa|florid|listrad|hippie|xadrez|poa\b|animal print/],
  ['off-white', /off[- ]?white/],
  ['preto', /\bpret[oa]/],
  ['branco', /\bbranc[oa]/],
  ['bege/nude', /\bbege|\bnude|\bareia|\bcreme/],
  ['cinza', /\bcinza/],
  ['marinho', /marinho/],
  ['marrom', /marrom|caramelo/],
  ['verde', /\bverde/],
  ['azul', /\bazul/],
  ['rosa', /\brosa|fucsia|magenta|\bpink/],
  ['vinho/vermelho', /\bvinho|vermelh|bordo/],
  ['amarelo', /amarel/],
  ['laranja', /laranja/],
  ['jeans', /jeans/],
];
const NEUTROS = ['preto', 'branco', 'off-white', 'bege/nude', 'cinza', 'marinho', 'jeans', 'marrom'];
const CORES_ANALOGAS = [
  ['azul', 'verde'],
  ['vinho/vermelho', 'rosa'],
  ['amarelo', 'laranja'],
  ['laranja', 'vinho/vermelho'],
  ['verde', 'amarelo'],
];

const semAcentos = texto => texto.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const sortearItem = lista => lista[Math.floor(Math.random() * lista.length)];
const sortearEntreMelhores = lista => sortearItem(lista.slice(0, MELHORES_CANDIDATOS));

export const pecasDaCombinacao = (itens, combinacao) => TIPOS
  .map(tipo => itens.find(peca => peca.id === combinacao[tipo]))
  .filter(Boolean);

export const chaveDaCombinacao = (itens, combinacao) => pecasDaCombinacao(itens, combinacao)
  .map(peca => peca.id)
  .join('|');

function serveParaUmaOcasiao(peca, ocasiao) {
  const ocasiaoDeTrabalho = [TRABALHO_E_FACULDADE, FACULDADE, TRABALHO].includes(ocasiao);
  const ehAcessorio = [TIPO.CALCADO, TIPO.BOLSA].includes(peca.tipo);
  if (ocasiaoDeTrabalho && peca.estilo === ESTILO_ESPORTIVO && !ehAcessorio) return false;

  const ocasioes = ocasioesDaPeca(peca);
  return ocasioes.includes(ocasiao)
    || (ocasiao === TRABALHO_E_FACULDADE && ocasioes.includes(FACULDADE) && ocasioes.includes(TRABALHO));
}

export function serveParaOcasiao(peca, { ocasioes, soCapsula }) {
  if (soCapsula && !ehBasic(peca)) return false;
  return ocasioes.some(ocasiao => serveParaUmaOcasiao(peca, ocasiao));
}

function identificarVolume(texto) {
  const semMangas = texto.replace(/mangas? (longa|comprida)s?/g, '');
  if (/cropped|\btop\b|\bfaixa\b|legging|\bjust[oa]\b/.test(semMangas)) return 'justo';
  if (/\bamplo|\bampla|\blong[oa]\b|\blarg[oa]|fluid|pantalona|oversized/.test(semMangas)) return 'amplo';
  return 'reto';
}

function identificarFamilia(cor) {
  if (!cor) return null;
  return NEUTROS.includes(cor) ? 'neutro' : 'cromatico';
}

/** Deduz cor, volume e formalidade a partir dos textos da peça. */
export function classificar(peca) {
  const legendaSemCategoria = (peca.standardizedCaption || '').split('•')[0];
  const texto = semAcentos([legendaOriginal(peca), legendaSemCategoria, peca.desc || ''].join(' '));
  const cor = PADROES_DE_COR.find(([, padrao]) => padrao.test(texto))?.[0];
  return {
    cor,
    familia: identificarFamilia(cor),
    volume: identificarVolume(texto),
    estampado: cor === ESTAMPADO,
    brilho: /brilh|paete|metalizad|\bgala\b/.test(texto),
    esportivo: peca.estilo === ESTILO_ESPORTIVO || /academia|esportiv/.test(texto),
    formal: peca.estilo === ESTILO_FESTA || /\bgala\b|\bfesta\b|brilhant/.test(texto),
    trabalho: /social|blazer|alfaiataria/.test(texto),
    mangaLonga: /mangas? (longa|comprida)/.test(texto),
    pesado: peca.tipo === TIPO.SOBREPOSICAO
      && /casaco|sobretudo|moletom|puffer|couro|\bla\b|inverno/.test(texto),
  };
}

export function temConflito(classes, clima) {
  const estampadas = classes.filter(c => c.estampado).length;
  const cromaticas = classes.filter(c => c.familia === 'cromatico').length;

  const excessoDeEstampa = estampadas > 1 || (estampadas > 0 && classes.some(c => c.brilho));
  const esportivoComFormal = classes.some(c => c.esportivo) && classes.some(c => c.formal || c.trabalho);
  const coresSemNeutro = cromaticas > 1 && !classes.some(c => c.familia === 'neutro');
  const pesadoNoCalor = clima === CALOR && classes.some(c => c.pesado);
  return excessoDeEstampa || esportivoComFormal || coresSemNeutro || pesadoNoCalor;
}

const combinacaoTemConflito = (combinacao, { itens, clima }) =>
  temConflito(pecasDaCombinacao(itens, combinacao).map(classificar), clima);

// Cada critério devolve { pontos, motivo } ou null.
function avaliarHarmonia(classes) {
  const cores = classes.map(c => c.cor).filter(Boolean);
  if (cores.length > 1 && new Set(cores).size === 1 && cores[0] !== ESTAMPADO) {
    return { pontos: 4, motivo: 'Monocromático' };
  }
  const cromaticas = classes.filter(c => c.familia === 'cromatico').length;
  if (cromaticas === 1 && classes.some(c => c.familia === 'neutro')) {
    return { pontos: 4, motivo: 'Harmonia neutra + ponto de cor (60-30-10)' };
  }
  return null;
}

function avaliarCoresAnalogas(classes) {
  const cores = new Set(classes.filter(c => c.familia === 'cromatico').map(c => c.cor));
  const analogas = cores.size === 2 && CORES_ANALOGAS.some(par => par.every(cor => cores.has(cor)));
  return analogas ? { pontos: 3, motivo: 'Harmonia análoga' } : null;
}

function avaliarVolume(cima, baixo) {
  if (!cima || !baixo) return null;
  const equilibrado = (cima.volume === 'justo' && baixo.volume !== 'justo')
    || (cima.volume === 'amplo' && baixo.volume === 'justo');
  return equilibrado
    ? { pontos: 3, motivo: `Equilíbrio de volume: ${cima.volume} + ${baixo.volume}` }
    : null;
}

function avaliarTerceiraPeca(base, temSobreposicao, ocasioes) {
  return ocasioes.includes(TRABALHO_E_FACULDADE) && temSobreposicao && base.every(c => c.familia === 'neutro')
    ? { pontos: 2, motivo: 'Base neutra + terceira peça' }
    : null;
}

function avaliarFrio(classes, temSobreposicao, clima) {
  return clima === FRIO && (temSobreposicao || classes.some(c => c.mangaLonga))
    ? { pontos: 3, motivo: 'Camada extra para o frio' }
    : null;
}

/** Favorece peças basic e as menos usadas que a média do seu tipo. */
function pontosDaPeca(peca, itens) {
  const usos = itens.filter(item => item.tipo === peca.tipo).map(item => item.usos || 0);
  const media = usos.reduce((soma, n) => soma + n, 0) / usos.length;
  return (ehBasic(peca) ? 2 : 0) + ((peca.usos || 0) < media ? 2 : 0);
}

export function pontuar(combinacao, { itens, ocasioes, clima, historico }) {
  const pecas = pecasDaCombinacao(itens, combinacao);
  const classes = pecas.map(classificar);
  const classeDoTipo = tipo => classes[pecas.findIndex(peca => peca.tipo === tipo)];

  const cima = classeDoTipo(TIPO.CIMA);
  const baixo = classeDoTipo(TIPO.BAIXO);
  const base = [cima, baixo, classeDoTipo(TIPO.UNICA)].filter(Boolean);
  const temSobreposicao = Boolean(classeDoTipo(TIPO.SOBREPOSICAO));

  const criterios = [
    avaliarHarmonia(classes),
    avaliarCoresAnalogas(classes),
    avaliarVolume(cima, baixo),
    avaliarTerceiraPeca(base, temSobreposicao, ocasioes),
    avaliarFrio(classes, temSobreposicao, clima),
    avaliarHistorico(chaveDaCombinacao(itens, combinacao), historico),
  ].filter(Boolean);

  const motivos = criterios.map(criterio => criterio.motivo).filter(Boolean);
  const pontosDasPecas = pecas.reduce((soma, peca) => soma + pontosDaPeca(peca, itens), 0);
  return {
    combinacao,
    pontos: criterios.reduce((soma, criterio) => soma + criterio.pontos, pontosDasPecas),
    nome: nomearLook(pecas, classes, ocasioes),
    motivos: motivos.length ? motivos : ['Combinação sem conflitos'],
  };
}

function sortearBase(candidatas, travadas) {
  const cima = sortearItem(candidatas(TIPO.CIMA));
  const baixo = sortearItem(candidatas(TIPO.BAIXO));
  const unica = sortearItem(candidatas(TIPO.UNICA));
  const temPar = Boolean(cima && baixo);

  const exigePar = travadas[TIPO.CIMA] || travadas[TIPO.BAIXO];
  const usarUnica = unica && !exigePar
    && (travadas[TIPO.UNICA] || !temPar || Math.random() < CHANCE_PECA_UNICA);
  if (usarUnica) return { [TIPO.UNICA]: unica.id };
  return temPar ? { [TIPO.CIMA]: cima.id, [TIPO.BAIXO]: baixo.id } : null;
}

/** Sorteia uma combinação mantendo as peças travadas; devolve {} quando faltam peças para a base. */
export function sortearCombinacao(contexto) {
  const { itens, clima } = contexto;
  const travadas = Object.fromEntries(itens
    .filter(peca => contexto.travadas.includes(peca.id))
    .map(peca => [peca.tipo, peca]));
  const candidatas = tipo => (travadas[tipo]
    ? [travadas[tipo]]
    : itens.filter(peca => peca.tipo === tipo && serveParaOcasiao(peca, contexto)));

  const combinacao = sortearBase(candidatas, travadas);
  if (!combinacao) return {};

  for (const tipo of [TIPO.SOBREPOSICAO, TIPO.CALCADO, TIPO.BOLSA]) {
    if (travadas[tipo]) {
      combinacao[tipo] = travadas[tipo].id;
      continue;
    }
    const dispensavel = tipo === TIPO.SOBREPOSICAO && clima !== FRIO;
    if (dispensavel && Math.random() < CHANCE_SEM_SOBREPOSICAO) continue;

    const compativeis = candidatas(tipo)
      .filter(peca => !combinacaoTemConflito({ ...combinacao, [tipo]: peca.id }, contexto));
    if (compativeis.length) combinacao[tipo] = sortearItem(compativeis).id;
  }
  return combinacao;
}

/** Sorteia várias combinações válidas e ordena da melhor para a pior. */
function ranquear(contexto, chaveEvitada) {
  const avaliadas = new Map();
  for (let i = 0; i < TENTATIVAS; i++) {
    const combinacao = sortearCombinacao(contexto);
    const chave = chaveDaCombinacao(contexto.itens, combinacao);
    const descartar = !chave || chave === chaveEvitada || avaliadas.has(chave)
      || combinacaoTemConflito(combinacao, contexto);
    if (!descartar) avaliadas.set(chave, pontuar(combinacao, contexto));
  }
  return [...avaliadas.values()].sort((a, b) => b.pontos - a.pontos);
}

export function sugerirAlternativa(contexto, combinacao) {
  const chave = chaveDaCombinacao(contexto.itens, combinacao);
  return sortearEntreMelhores(ranquear(contexto, chave))?.combinacao || {};
}

/** Devolve { look, alternativa, nome, motivos, repetido } ou { erro: 'conflito' | 'faltam-pecas' }. */
export function sugerirLook(contexto, lookAtual) {
  const chaveAtual = chaveDaCombinacao(contexto.itens, lookAtual);
  const inedito = sortearEntreMelhores(ranquear(contexto, chaveAtual));
  const escolhido = inedito || sortearEntreMelhores(ranquear(contexto));
  if (!escolhido) {
    const haPecas = chaveDaCombinacao(contexto.itens, sortearCombinacao(contexto));
    return { erro: haPecas ? 'conflito' : 'faltam-pecas' };
  }
  return {
    look: escolhido.combinacao,
    alternativa: sugerirAlternativa(contexto, escolhido.combinacao),
    nome: escolhido.nome,
    motivos: escolhido.motivos,
    repetido: !inedito,
  };
}

/** Sugere trocar um acessório entre o trabalho e a faculdade. */
export function sugerirAjuste(contexto, look) {
  if (!contexto.ocasioes.includes(TRABALHO_E_FACULDADE)) return '';
  const peca = contexto.itens.find(item =>
    [TIPO.SOBREPOSICAO, TIPO.BOLSA, TIPO.CALCADO].includes(item.tipo)
    && serveParaOcasiao(item, contexto)
    && look[item.tipo] !== item.id);
  return peca ? ` Ajuste opcional para a segunda parte do dia: ${nomeDaPeca(peca)}.` : '';
}
