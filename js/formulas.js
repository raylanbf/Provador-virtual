// Fórmulas de look e uso do histórico.
// Adaptado de "fashion-skill", de Dawid Piaskowski (CC BY 4.0): https://github.com/googlarz/fashion-skill
import { FACULDADE, TIPO, TRABALHO, TRABALHO_E_FACULDADE } from './constantes.js';

const USOS_PARA_VIRAR_FORMULA = 3;
const DIAS_SEM_REPETIR = 28;
const UM_DIA = 24 * 60 * 60 * 1000;

/** Dá nome ao look pelo padrão de cores; devolve '' quando não reconhece nenhum. */
export function nomearLook(pecas, classes, ocasioes) {
  const cores = new Set(classes.map(c => c.cor));
  if (pecas.length > 1 && cores.size === 1 && !cores.has(undefined) && !cores.has('estampado')) {
    const [cor] = cores;
    return cor === 'preto' ? 'Preto total' : `Tom sobre tom em ${cor}`;
  }
  if (pecas.some(peca => peca.tipo === TIPO.SOBREPOSICAO)) return 'Terceira peça';
  if (classes.every(c => c.familia === 'neutro')) {
    const profissional = [TRABALHO_E_FACULDADE, FACULDADE, TRABALHO].some(o => ocasioes.includes(o));
    return profissional ? 'Elegância discreta' : 'Neutro descomplicado';
  }
  const cromaticas = classes.filter(c => c.familia === 'cromatico');
  const destaque = cromaticas.length === 1 && cromaticas[0].cor !== 'estampado' && cromaticas[0].cor;
  return destaque ? `Destaque em ${destaque}` : '';
}

/** Evita repetir um look recente e favorece o que já foi usado várias vezes. */
export function avaliarHistorico(chave, historico = [], agora = Date.now()) {
  const uso = historico.find(registro => registro.chave === chave);
  if (!uso) return null;
  if (agora - uso.ultimoUso < DIAS_SEM_REPETIR * UM_DIA) return { pontos: -6 };
  return uso.vezes >= USOS_PARA_VIRAR_FORMULA
    ? { pontos: 3, motivo: `Fórmula que dá certo: já usada ${uso.vezes}x` }
    : null;
}
