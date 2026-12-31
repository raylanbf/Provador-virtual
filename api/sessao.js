// Entrada e saída de um aparelho no armário compartilhado.
import { codigoConfere, comErroTratado, cookieDeEntrada, cookieDeSaida, responder } from './_acesso.js';

export const POST = comErroTratado(async request => {
  const { codigo } = await request.json().catch(() => ({})) ?? {};
  if (!codigoConfere(codigo)) return responder({ erro: 'Código incorreto' }, 401);
  return responder({ ok: true }, 200, { 'Set-Cookie': cookieDeEntrada() });
});

export const DELETE = comErroTratado(async () =>
  responder({ ok: true }, 200, { 'Set-Cookie': cookieDeSaida() }));
