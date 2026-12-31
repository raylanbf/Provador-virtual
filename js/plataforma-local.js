// Imita, com IndexedDB, a parte de window.claude que o app usa. Vale para hospedagens como a Vercel.
const BANCO = 'provador';
const TABELA = 'docs';
const USUARIO = 'local';

function abrirBanco() {
  return new Promise((resolve, reject) => {
    const pedido = indexedDB.open(BANCO, 1);
    pedido.onupgradeneeded = () => pedido.result.createObjectStore(TABELA);
    pedido.onsuccess = () => resolve(pedido.result);
    pedido.onerror = () => reject(pedido.error);
  });
}

function lerComoDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const leitor = new FileReader();
    leitor.onload = () => resolve(leitor.result);
    leitor.onerror = () => reject(leitor.error);
    leitor.readAsDataURL(blob);
  });
}

function criarBanco() {
  const conexao = abrirBanco();
  conexao.catch(() => {}); // a falha aparece na primeira transação

  async function transacao(modo, operar) {
    const banco = await conexao;
    return new Promise((resolve, reject) => {
      const tx = banco.transaction(TABELA, modo);
      const pedido = operar(tx.objectStore(TABELA));
      tx.oncomplete = () => resolve(pedido?.result);
      tx.onerror = tx.onabort = () => reject(tx.error);
    });
  }

  function collection(caminho) {
    const todosDaColecao = IDBKeyRange.bound([caminho], [caminho, []]);
    const ouvintes = [];

    async function notificar({ aoMudar, aoFalhar }) {
      try {
        const registros = await transacao('readonly', tabela => tabela.getAll(todosDaColecao));
        aoMudar({ docs: registros.map(({ id, v }) => ({ id, data: () => v })) });
      } catch (erro) {
        aoFalhar(erro);
      }
    }

    async function gravar(operar) {
      await transacao('readwrite', operar);
      ouvintes.forEach(notificar);
    }

    return {
      onSnapshot(aoMudar, aoFalhar) {
        const ouvinte = { aoMudar, aoFalhar };
        ouvintes.push(ouvinte);
        notificar(ouvinte);
      },
      doc(id) {
        const chave = [caminho, id];
        return {
          set: v => gravar(tabela => tabela.put({ id, v }, chave)),
          delete: () => gravar(tabela => tabela.delete(chave)),
          update: mudancas => gravar(tabela => {
            const leitura = tabela.get(chave);
            leitura.onsuccess = () => {
              if (leitura.result) tabela.put({ id, v: { ...leitura.result.v, ...mudancas } }, chave);
            };
          }),
        };
      },
    };
  }

  /** Grava os documentos uma única vez por navegador: o que for apagado depois não volta. */
  function semear(caminho, documentos) {
    const marca = ['config', `semeado:${caminho}`];
    return transacao('readwrite', tabela => {
      const leitura = tabela.get(marca);
      leitura.onsuccess = () => {
        if (leitura.result) return;
        documentos.forEach(({ id, ...v }) => tabela.put({ id, v }, [caminho, id]));
        tabela.put(true, marca);
      };
    });
  }

  /** Documentos de uma coleção no formato { id: valor }. */
  async function lerTudo(caminho) {
    const intervalo = IDBKeyRange.bound([caminho], [caminho, []]);
    const registros = await transacao('readonly', tabela => tabela.getAll(intervalo));
    return Object.fromEntries(registros.map(({ id, v }) => [id, v]));
  }

  return { collection, semear, lerTudo };
}

/** Tudo o que está guardado neste navegador, para levar ao armário compartilhado. */
export async function lerArmarioLocal(acervo) {
  const banco = criarBanco();
  const caminho = `data/users/${USUARIO}`;
  await banco.semear(caminho, acervo);
  const [pecas, looks, usos, ajustes] = await Promise.all(
    [caminho, ...['looks', 'usos', 'ajustes'].map(lista => `${caminho}/lists/${lista}`)].map(banco.lerTudo),
  );
  return { pecas, looks, usos, ajustes };
}

export function criarPlataformaLocal() {
  const recursos = {
    db: criarBanco(),
    user: { id: async () => USUARIO },
    assets: { upload: async blob => ({ id: await lerComoDataUrl(blob) }) },
  };
  // Pede ao navegador para não descartar os dados quando faltar espaço.
  navigator.storage?.persist?.().catch(() => {});
  return { use: async nome => recursos[nome] };
}
