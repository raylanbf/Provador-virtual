// Envio, leitura e remoção das fotos das peças.
import { randomUUID } from 'node:crypto';
import { del, get, put } from '@vercel/blob';
import { protegido, responder } from './_acesso.js';

const EXTENSOES = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' };
const TAMANHO_MAXIMO = 4_000_000;
const ID = /^[0-9a-f-]{36}\.(png|jpg|webp)$/;

const caminhoDaFoto = request => {
  const id = new URL(request.url, 'http://localhost').searchParams.get('id') ?? '';
  return ID.test(id) ? `fotos/${id}` : null;
};

export const GET = protegido(async request => {
  const caminho = caminhoDaFoto(request);
  const foto = caminho && await get(caminho, { access: 'private' });
  if (!foto) return responder({ erro: 'Foto não encontrada' }, 404);
  return new Response(foto.stream, {
    headers: {
      'Content-Type': foto.blob.contentType,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'private, max-age=31536000, immutable', // cada foto tem um id próprio
    },
  });
});

export const POST = protegido(async request => {
  const tipo = request.headers.get('content-type');
  if (!Object.hasOwn(EXTENSOES, tipo ?? '')) return responder({ erro: 'Tipo de foto inválido' }, 415);
  const conteudo = await request.arrayBuffer();
  if (!conteudo.byteLength || conteudo.byteLength > TAMANHO_MAXIMO) {
    return responder({ erro: 'Tamanho de foto inválido' }, 413);
  }
  const id = `${randomUUID()}.${EXTENSOES[tipo]}`;
  await put(`fotos/${id}`, conteudo, { access: 'private', contentType: tipo });
  return responder({ id });
});

export const DELETE = protegido(async request => {
  const caminho = caminhoDaFoto(request);
  if (!caminho) return responder({ erro: 'Foto inválida' }, 400);
  await del(caminho);
  return responder({ ok: true });
});
