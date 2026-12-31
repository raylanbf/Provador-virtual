import { atualizarPeca, enviarFoto, removerFoto, removerPeca } from '../armazenamento.js';
import { ESTILO_BASIC, ESTILOS, TIPOS } from '../constantes.js';
import {
  $, criar, criarBotao, desenharOcasioes, ocasioesMarcadas, preencherSelect,
} from '../dom.js';
import { atualizarTela, estado } from '../estado.js';
import { prepararFoto } from '../imagem.js';
import { ehBasic, legendaOriginal, nomeDaPeca, ocasioesDaPeca } from '../pecas.js';
import { criarMiniatura } from './lightbox.js';

const estiloInicial = peca => peca.estilo || (ehBasic(peca) ? ESTILO_BASIC : '');

function criarCampos(peca) {
  const campos = {
    nome: criar('input', { value: nomeDaPeca(peca), maxLength: 60 }),
    foto: criar('input', { type: 'file', accept: 'image/*' }),
    semFundo: criar('input', { type: 'checkbox' }),
    tipo: criar('select'),
    estilo: criar('select', {}, new Option('Sem estilo', '')),
    ocasioes: criar('div'),
    aviso: criar('p'),
  };
  preencherSelect(campos.tipo, TIPOS, peca.tipo);
  preencherSelect(campos.estilo, ESTILOS, estiloInicial(peca));
  desenharOcasioes(campos.ocasioes, ocasioesDaPeca(peca));
  return campos;
}

function lerCampos(peca, campos, ocasioes) {
  // A marca de cápsula só muda quando o estilo passa a ser Basic ou deixa de ser.
  const eraBasic = estiloInicial(peca) === ESTILO_BASIC;
  const agoraBasic = campos.estilo.value === ESTILO_BASIC;
  return {
    tipo: campos.tipo.value,
    rawCaption: legendaOriginal(peca),
    standardizedCaption: campos.nome.value.trim(),
    estilo: campos.estilo.value,
    capsula: agoraBasic === eraBasic ? ehBasic(peca) : agoraBasic,
    para: ocasioes,
  };
}

async function salvar(peca, campos, botao) {
  const ocasioes = ocasioesMarcadas(campos.ocasioes);
  if (!ocasioes.length) {
    campos.aviso.textContent = 'Marque pelo menos uma ocasião.';
    return;
  }
  const novaFoto = campos.foto.files[0];
  botao.disabled = true;
  campos.aviso.textContent = 'Salvando…';
  try {
    const mudancas = lerCampos(peca, campos, ocasioes);
    if (novaFoto) {
      mudancas.foto = await enviarFoto(await prepararFoto(novaFoto, campos.semFundo.checked));
      mudancas.desc = ''; // a descrição da IA era da foto antiga
    }
    await atualizarPeca(peca.id, mudancas);
    if (mudancas.tipo !== peca.tipo && estado.selecao[peca.tipo] === peca.id) {
      delete estado.selecao[peca.tipo];
    }
    $('dlg').close();
    atualizarTela();
    if (novaFoto) await removerFoto(peca.foto);
  } catch {
    botao.disabled = false;
    campos.aviso.textContent = 'Não consegui salvar.';
  }
}

async function remover(peca, campos, botao) {
  botao.disabled = true;
  try {
    await removerPeca(peca.id);
    $('dlg').close();
    await removerFoto(peca.foto);
  } catch {
    campos.aviso.textContent = 'Não consegui remover.';
  }
}

export function abrirDetalhes(peca) {
  const campos = criarCampos(peca);
  const foto = criarMiniatura(peca);
  foto.style.width = '40%';
  const resumo = `Legenda original: ${legendaOriginal(peca) || '(vazia)'}. Usada ${peca.usos || 0}x.`;
  const botaoSalvar = criarBotao('Salvar', () => salvar(peca, campos, botaoSalvar), true);
  const botaoRemover = criarBotao('Remover', () => remover(peca, campos, botaoRemover));

  $('dlg').replaceChildren(
    foto,
    criar('p', { textContent: resumo }),
    criar('label', {}, 'Legenda padronizada', campos.nome),
    criar('label', {}, 'Trocar foto (opcional)', campos.foto),
    criar('label', { className: 'c' }, campos.semFundo, 'Tentar apagar o fundo da nova foto'),
    criar('label', {}, 'Tipo', campos.tipo),
    criar('label', {}, 'Estilo', campos.estilo),
    campos.ocasioes,
    campos.aviso,
    criar('div', { className: 'row' },
      botaoSalvar, criarBotao('Fechar', () => $('dlg').close()), botaoRemover),
  );
  $('dlg').showModal();
}
