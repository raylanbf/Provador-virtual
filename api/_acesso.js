// Só responde a quem digitou o código do armário. O código fica apenas nas variáveis da Vercel.
import { createHash, timingSafeEqual } from 'node:crypto';

const COOKIE = '__Host-armario';
const VALIDADE = 60 * 60 * 24 * 400; // o máximo que os navegadores aceitam

const resumir = texto => createHash('sha256').update(texto).digest('hex');
const normalizar = codigo => String(codigo ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');

function tokenEsperado() {
  const codigo = normalizar(process.env.CODIGO_DO_ARMARIO);
  if (codigo.length < 16) throw new Error('CODIGO_DO_ARMARIO ausente ou curto demais');
  return resumir(`armario:${codigo}`);
}

const iguais = (a, b) => timingSafeEqual(Buffer.from(resumir(a)), Buffer.from(resumir(b)));

export const codigoConfere = codigo =>
  iguais(resumir(`armario:${normalizar(codigo)}`), tokenEsperado());

function lerCookie(request) {
  const pares = (request.headers.get('cookie') ?? '').split(';').map(par => par.trim());
  return pares.find(par => par.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1) ?? '';
}

const montarCookie = (valor, validade) =>
  `${COOKIE}=${valor}; Path=/; Max-Age=${validade}; Secure; HttpOnly; SameSite=Strict`;
export const cookieDeEntrada = () => montarCookie(tokenEsperado(), VALIDADE);
export const cookieDeSaida = () => montarCookie('', 0);

export const responder = (corpo, status = 200, cabecalhos = {}) =>
  Response.json(corpo, { status, headers: { 'Cache-Control': 'no-store', ...cabecalhos } });

/** Transforma falhas inesperadas em resposta 500, sem expor detalhes. */
export const comErroTratado = atender => async request => {
  try {
    return await atender(request);
  } catch (erro) {
    console.error(erro);
    return responder({ erro: 'Falha no armário' }, 500);
  }
};

export const protegido = atender => comErroTratado(request => (
  iguais(lerCookie(request), tokenEsperado())
    ? atender(request)
    : responder({ erro: 'Código necessário' }, 401)));
