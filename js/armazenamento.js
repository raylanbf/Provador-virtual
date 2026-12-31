// Acesso às peças, aos looks e às fotos: dentro do Claude, só neste navegador ou na nuvem.
import { ACERVO_INICIAL } from './acervo-inicial.js';
import { TIPO } from './constantes.js';
import { estaNaNuvem } from './nuvem.js';
import { criarPlataformaLocal } from './plataforma-local.js';
import { criarPlataformaNuvem } from './plataforma-nuvem.js';

export const FORA_DO_CLAUDE = !window.claude;
export const NA_NUVEM = FORA_DO_CLAUDE && estaNaNuvem();
const plataforma = window.claude ?? (NA_NUVEM ? criarPlataformaNuvem() : criarPlataformaLocal());

let pecas;
let looks;
let usos;
let ajustes;
let fotos;

const AJUSTES_DE_TRABALHO = 'trabalho';

const lerDocumentos = resultado => resultado.docs.map(doc => ({ ...doc.data(), id: doc.id }));

// Cadastros antigos usavam o tipo "Casaco".
const migrarTipo = peca => (peca.tipo === 'Casaco' ? { ...peca, tipo: TIPO.SOBREPOSICAO } : peca);

export async function conectar({
  aoMudarPecas, aoMudarLooks, aoMudarHistorico, aoMudarAjustesDeTrabalho, aoFalhar,
}) {
  const [banco, usuario, arquivos] = await Promise.all(
    ['db', 'user', 'assets'].map(nome => plataforma.use(nome)),
  );
  if (!banco || !usuario || !arquivos) throw new Error('Armazenamento indisponível');

  const caminho = `data/users/${await usuario.id()}`;
  if (FORA_DO_CLAUDE && !NA_NUVEM) await banco.semear(caminho, ACERVO_INICIAL);
  fotos = arquivos;
  pecas = banco.collection(caminho);
  looks = banco.collection(`${caminho}/lists/looks`);
  usos = banco.collection(`${caminho}/lists/usos`);
  ajustes = banco.collection(`${caminho}/lists/ajustes`);
  pecas.onSnapshot(r => aoMudarPecas(lerDocumentos(r).filter(p => p.foto).map(migrarTipo)), aoFalhar);
  looks.onSnapshot(r => aoMudarLooks(lerDocumentos(r)), aoFalhar);
  // Sem o histórico o app continua funcionando, por isso a falha é ignorada.
  usos.onSnapshot(r => aoMudarHistorico(lerDocumentos(r)), () => {});
  ajustes.onSnapshot(r => aoMudarAjustesDeTrabalho(
    r.docs.find(doc => doc.id === AJUSTES_DE_TRABALHO)?.data() ?? {},
  ), () => {});
}

export const obterIA = () => plataforma.use('sample');

export const criarPeca = dados => pecas.doc(`p${Date.now()}`).set(dados);
export const atualizarPeca = (id, mudancas) => pecas.doc(id).update(mudancas);
export const removerPeca = id => pecas.doc(id).delete();

export const looksDisponiveis = () => Boolean(looks);
export const criarLook = idsDasPecas => looks.doc(`l${Date.now()}`).set({ pecas: idsDasPecas });
export const removerLook = id => looks.doc(id).delete();

export const registrarUsoDoLook = (chave, vezes) => usos
  .doc(chave.replaceAll('|', '_'))
  .set({ chave, vezes, ultimoUso: Date.now() });

export const salvarAjustesDeTrabalho = valor => ajustes.doc(AJUSTES_DE_TRABALHO).set(valor);

export const enviarFoto = async blob => (await fotos.upload(blob)).id;
export const removerFoto = async id => fotos.delete?.(id);
