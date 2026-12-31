// Leitura e alteração das peças, dos looks e do histórico.
import { cookieDeEntrada, protegido, responder } from './_acesso.js';
import { alterarArmario, lerArmario } from './_deposito.js';
import { operacoesValidas } from './_operacoes.js';

export const GET = protegido(async () =>
  responder(await lerArmario(), 200, { 'Set-Cookie': cookieDeEntrada() })); // renova o prazo

export const POST = protegido(async request => {
  const { operacoes } = await request.json().catch(() => ({})) ?? {};
  if (!operacoesValidas(operacoes)) return responder({ erro: 'Pedido inválido' }, 400);
  return responder(await alterarArmario(operacoes));
});
