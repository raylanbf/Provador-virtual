// Guarda o armário em um único arquivo privado do Vercel Blob.
import { BlobPreconditionFailedError, get, put } from '@vercel/blob';
import { aplicarOperacoes, armarioVazio } from './_operacoes.js';

const ARQUIVO = 'armario.json';
const TENTATIVAS = 6;

// A leitura comprimida devolve a versão como W/"…", mas a gravação só aceita "…".
const versaoForte = etag => etag.replace(/^W\//, '');

const esperar = ms => new Promise(resolve => setTimeout(resolve, ms));

export async function lerArmario() {
  const resultado = await get(ARQUIVO, { access: 'private', useCache: false });
  if (!resultado) return { versao: null, armario: armarioVazio() };
  return { versao: versaoForte(resultado.blob.etag), armario: await new Response(resultado.stream).json() };
}

/** Só grava se ninguém alterou o arquivo desde a leitura; senão, relê e tenta de novo. */
export async function alterarArmario(operacoes) {
  for (let tentativa = 1; ; tentativa++) {
    const { versao, armario } = await lerArmario();
    const novo = aplicarOperacoes(armario, operacoes);
    try {
      const { etag } = await put(ARQUIVO, JSON.stringify(novo), {
        access: 'private',
        contentType: 'application/json',
        cacheControlMaxAge: 60,
        ...(versao ? { ifMatch: versao, allowOverwrite: true } : { allowOverwrite: false }),
      });
      return { versao: versaoForte(etag), armario: novo };
    } catch (erro) {
      const houveDisputa = erro instanceof BlobPreconditionFailedError || !versao;
      if (!houveDisputa || tentativa === TENTATIVAS) throw erro;
      await esperar(100 * tentativa + Math.random() * 200);
    }
  }
}
