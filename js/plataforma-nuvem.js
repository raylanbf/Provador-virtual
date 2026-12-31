// Mesma interface de plataforma-local.js, com os dados no armário compartilhado.
import { enviarFotoParaNuvem, gravarNaNuvem, lerNuvem, removerFotoDaNuvem } from './nuvem.js';

const INTERVALO = 3 * 60 * 1000; // espaçado para caber na cota gratuita; voltar ao app também atualiza
const LISTAS = { 'lists/looks': 'looks', 'lists/usos': 'usos', 'lists/ajustes': 'ajustes' };

const nomeDaColecao = caminho => LISTAS[caminho.split('/').slice(-2).join('/')] ?? 'pecas';

function criarBanco() {
  const ouvintes = [];
  let atual = null;
  let fila = Promise.resolve();
  let pendentes = [];
  let envio = null;

  const entregar = ({ colecao, aoMudar }) => aoMudar({
    docs: Object.entries(atual.armario[colecao] ?? {}).map(([id, v]) => ({ id, data: () => v })),
  });

  function receber(novo) {
    const mudou = novo.versao === null || novo.versao !== atual?.versao;
    atual = novo;
    if (mudou) ouvintes.forEach(entregar);
  }

  // Um pedido de cada vez, para uma leitura antiga não chegar depois de uma gravação.
  function enfileirar(tarefa) {
    const resultado = fila.then(tarefa);
    fila = resultado.catch(() => {});
    return resultado;
  }

  const atualizar = () => enfileirar(async () => {
    try {
      receber(await lerNuvem());
    } catch (erro) {
      atual = null; // a próxima leitura que der certo redesenha a tela
      ouvintes.forEach(({ aoFalhar }) => aoFalhar(erro));
    }
  });

  /** Junta em um só pedido as gravações feitas no mesmo instante. */
  function gravar(operacao) {
    pendentes.push(operacao);
    envio ??= Promise.resolve().then(() => {
      const operacoes = pendentes;
      pendentes = [];
      envio = null;
      return enfileirar(async () => receber(await gravarNaNuvem(operacoes)));
    });
    return envio;
  }

  function vigiar() {
    let ultima = Date.now();
    const atualizarSeVisivel = espera => {
      if (document.hidden || Date.now() - ultima < espera) return;
      ultima = Date.now();
      atualizar();
    };
    document.addEventListener('visibilitychange', () => atualizarSeVisivel(2000));
    window.addEventListener('focus', () => atualizarSeVisivel(2000));
    window.addEventListener('online', () => atualizarSeVisivel(0));
    setInterval(() => atualizarSeVisivel(INTERVALO), INTERVALO / 6);
    atualizar();
  }

  function collection(caminho) {
    const colecao = nomeDaColecao(caminho);
    return {
      onSnapshot(aoMudar, aoFalhar) {
        const ouvinte = { colecao, aoMudar, aoFalhar };
        ouvintes.push(ouvinte);
        if (ouvintes.length === 1) vigiar();
        else if (atual) entregar(ouvinte);
      },
      doc: id => ({
        set: valor => gravar({ colecao, id, acao: 'set', valor }),
        update: valor => gravar({ colecao, id, acao: 'update', valor }),
        delete: () => gravar({ colecao, id, acao: 'delete' }),
      }),
    };
  }

  return { collection };
}

export function criarPlataformaNuvem() {
  const recursos = {
    db: criarBanco(),
    user: { id: async () => 'nuvem' },
    assets: {
      upload: async blob => ({ id: await enviarFotoParaNuvem(blob) }),
      delete: removerFotoDaNuvem,
    },
  };
  return { use: async nome => recursos[nome] };
}
