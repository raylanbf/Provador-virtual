// Regras da roupa de trabalho: dia real, cores de cada dia, opções e calças base. Não acessa a tela nem o banco.
import { CORES, classificar, coresDaPeca, serveParaOcasiao, temConflito } from './combinacao.js';
import { FILTROS_DE_OCASIAO, TIPO } from './constantes.js';

export const LIVRE = 'livre';
export const CORES_DE_TRABALHO = [LIVRE, ...CORES];

// As chaves seguem Date.getDay(): 1 é segunda e 5 é sexta.
export const DIAS = { 1: 'Segunda', 2: 'Terça', 3: 'Quarta', 4: 'Quinta', 5: 'Sexta' };
// Ordem da barra da semana, que termina no fim de semana.
export const DIAS_DA_SEMANA = Object.entries(DIAS)
  .map(([dia, nome]) => ({ dia: Number(dia), nome }))
  .concat({ dia: 6, nome: 'Sábado' }, { dia: 0, nome: 'Domingo' });
export const CORES_PADRAO = {
  1: ['preto', 'branco', 'cinza'],
  2: ['bege/nude', 'marrom', 'off-white'],
  3: ['azul', 'marinho', 'jeans'],
  4: ['verde', 'vinho/vermelho', 'amarelo'],
  5: [LIVRE, 'estampado'],
};
const TOTAL_DE_BASES = 2;
const DOMINGO = 0;
const SABADO = 6;

export const ehFimDeSemana = data => [DOMINGO, SABADO].includes(data.getDay());

/** Dia útil da data; no fim de semana, a segunda-feira que vem. */
export const diaDeTrabalho = data => (ehFimDeSemana(data) ? 1 : data.getDay());

const chaveDaData = data => [
  data.getFullYear(),
  String(data.getMonth() + 1).padStart(2, '0'),
  String(data.getDate()).padStart(2, '0'),
].join('-');

/** Data (AAAA-MM-DD) do dia escolhido na semana de trabalho atual; no sábado, na seguinte. */
export function dataDoDia(dia, hoje) {
  const semanaSeguinte = hoje.getDay() === SABADO ? 7 : 0;
  return chaveDaData(new Date(
    hoje.getFullYear(), hoje.getMonth(), hoje.getDate() + dia - hoje.getDay() + semanaSeguinte,
  ));
}

export const coresDoDia = (ajustes, dia) => ajustes?.cores?.[dia] ?? CORES_PADRAO[dia];

/** Texto do dia para o título; no fim de semana, avisa que já mostra a segunda. */
export function descreverDia(dia, hoje) {
  const nome = DIAS[dia].toLowerCase();
  if (ehFimDeSemana(hoje)) return `Sem trabalho hoje. Próxima ${nome}`;
  return dia === hoje.getDay() ? `Hoje é ${nome}` : DIAS[dia];
}

/** Cores que valem na data: a escolhida só para ela ou, sem escolha, as padrão do dia. */
export function coresDaData(ajustes, dia, hoje) {
  const escolhida = ajustes?.coresPorData?.[dataDoDia(dia, hoje)] ?? null;
  return { escolhida, cores: escolhida ? [escolhida] : coresDoDia(ajustes, dia) };
}

/** Escolhe a cor só daquela data (nula volta à padrão) e esquece as datas que já passaram. */
export function escolherCorDaData(ajustes, dia, hoje, cor) {
  const data = dataDoDia(dia, hoje);
  const inicioDaSemana = dataDoDia(1, hoje);
  const outras = Object.entries(ajustes?.coresPorData ?? {})
    .filter(([outra]) => outra !== data && outra >= inicioDaSemana);
  return Object.fromEntries(cor ? [...outras, [data, cor]] : outras);
}

export const ehRemoto = (ajustes, dia, hoje) =>
  Boolean(ajustes?.remotos?.includes(dataDoDia(dia, hoje)));

/** Marca ou desmarca o dia e esquece as datas que já passaram. */
export function alternarRemoto(ajustes, dia, hoje) {
  const data = dataDoDia(dia, hoje);
  const inicioDaSemana = dataDoDia(1, hoje);
  const outros = (ajustes?.remotos ?? []).filter(item => item !== data && item >= inicioDaSemana);
  return ehRemoto(ajustes, dia, hoje) ? outros : [...outros, data];
}

const contextoDeTrabalho = soCapsula => ({ ocasioes: FILTROS_DE_OCASIAO.Trabalho, soCapsula });

/** Todas as partes de baixo, na ordem em que servem como base: de trabalho primeiro, calças antes. */
export function candidatasABase(itens) {
  const contexto = contextoDeTrabalho(false);
  const prioridade = peca => (serveParaOcasiao(peca, contexto) ? 2 : 0)
    + (/cal[çc]a/i.test(`${peca.nome ?? ''} ${peca.rawCaption ?? ''} ${peca.standardizedCaption ?? ''}`) ? 1 : 0);
  return itens
    .filter(peca => peca.tipo === TIPO.BAIXO)
    .sort((a, b) => prioridade(b) - prioridade(a));
}

/** As 2 calças escolhidas; o que faltar (ou tiver sido removido) é completado automaticamente. */
export function basesDaSemana(itens, ajustes) {
  const candidatas = candidatasABase(itens);
  const escolhidas = (ajustes?.bases ?? [])
    .map(id => candidatas.find(peca => peca.id === id))
    .filter(Boolean);
  return [...new Set([...escolhidas, ...candidatas])].slice(0, TOTAL_DE_BASES);
}

/** Peças de trabalho do tipo (parte de cima ou peça única) nas cores pedidas, da mais indicada para a menos indicada. */
export function opcoesDeTrabalho({ itens, soCapsula, tipo = TIPO.CIMA }, cores, base) {
  const contexto = contextoDeTrabalho(soCapsula);
  const naPaleta = peca => coresDaPeca(peca).some(cor => cores.includes(cor));
  const conflita = peca => Boolean(base) && temConflito([classificar(peca), classificar(base)]);
  return itens
    .filter(peca => peca.tipo === tipo && serveParaOcasiao(peca, contexto)
      && (cores.includes(LIVRE) || naPaleta(peca)))
    .sort((a, b) => naPaleta(b) - naPaleta(a)
      || conflita(a) - conflita(b)
      || (a.usos || 0) - (b.usos || 0));
}
