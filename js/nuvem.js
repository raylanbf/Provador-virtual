// Conversa com o servidor do armário compartilhado e liga ou desliga este aparelho dele.
import { ACERVO_INICIAL } from './acervo-inicial.js';
import { planejarFusao } from './fusao.js';
import { lerArmarioLocal } from './plataforma-local.js';

const CHAVE = 'armarioNaNuvem';
const PREFIXO = 'nuvem/';

export function estaNaNuvem() {
  try {
    return localStorage.getItem(CHAVE) === 'sim';
  } catch {
    return false; // armazenamento bloqueado
  }
}

async function pedir(caminho, opcoes) {
  const resposta = await fetch(`/api/${caminho}`, opcoes);
  if (!resposta.ok) throw Object.assign(new Error('Pedido recusado'), { status: resposta.status });
  return resposta.json();
}

const comJson = corpo => ({
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(corpo),
});

export const lerNuvem = () => pedir('armario');
export const gravarNaNuvem = operacoes => pedir('armario', comJson({ operacoes }));

export async function enviarFotoParaNuvem(blob) {
  const { id } = await pedir('foto', { method: 'POST', headers: { 'Content-Type': blob.type }, body: blob });
  return PREFIXO + id;
}

export async function removerFotoDaNuvem(foto) {
  if (!foto.startsWith(PREFIXO)) return; // foto do acervo inicial
  await pedir(`foto?id=${foto.slice(PREFIXO.length)}`, { method: 'DELETE' });
}

const temFotoLocal = operacao => operacao.valor?.foto?.startsWith('data:');

/** Leva os dados deste aparelho para a nuvem. A cópia local não é apagada. */
async function enviarDadosLocais(aoAvancar) {
  const [local, { armario }] = await Promise.all([lerArmarioLocal(ACERVO_INICIAL), lerNuvem()]);
  const operacoes = planejarFusao(local, armario, ACERVO_INICIAL);
  const semFoto = operacoes.filter(operacao => !temFotoLocal(operacao));
  const comFoto = operacoes.filter(temFotoLocal);

  if (semFoto.length) await gravarNaNuvem(semFoto);
  // Uma peça por vez: se a conexão cair, tentar de novo continua de onde parou.
  for (const [i, operacao] of comFoto.entries()) {
    aoAvancar(`Enviando foto ${i + 1} de ${comFoto.length}…`);
    const foto = await enviarFotoParaNuvem(await (await fetch(operacao.valor.foto)).blob());
    await gravarNaNuvem([{ ...operacao, valor: { ...operacao.valor, foto } }]);
  }
}

export async function ligarNuvem(codigo, aoAvancar) {
  aoAvancar('Conferindo o código…');
  await pedir('sessao', comJson({ codigo }));
  aoAvancar('Juntando os armários…');
  await enviarDadosLocais(aoAvancar);
  localStorage.setItem(CHAVE, 'sim');
}

export async function desligarNuvem() {
  await pedir('sessao', { method: 'DELETE' });
  localStorage.removeItem(CHAVE);
}
