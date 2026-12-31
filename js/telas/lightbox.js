// Foto ampliada da peça, com os dados e as observações. Toda miniatura do app abre esta janela.
import { criarAutossalvar } from '../autossalvar.js';
import { atualizarPeca } from '../armazenamento.js';
import { coresDaPeca } from '../combinacao.js';
import { $, avisarFalhaAoSalvar, criar, criarBotaoDeIcone, criarFoto, criarIcone } from '../dom.js';
import { estado } from '../estado.js';
import { ehBasic, nomeDaPeca, observacaoDaPeca, ocasioesDaPeca } from '../pecas.js';

const LIMITE_DA_OBSERVACAO = 500;
const AVISOS = { salvando: 'Salvando…', salvo: 'Observação salva.', erro: 'Não consegui salvar. Tente de novo.' };
let concluirObservacao = () => {};

function etiquetasDaPeca(peca) {
  return [
    ...new Set([ehBasic(peca) && 'Basic', peca.estilo, ...ocasioesDaPeca(peca)]),
    estado.selecao[peca.tipo] === peca.id && 'No look atual',
    `Usada ${peca.usos || 0}x`,
  ].filter(Boolean);
}

const criarDado = (titulo, ...conteudo) =>
  criar('div', {}, criar('dt', { textContent: titulo }), criar('dd', {}, ...conteudo));

function criarDados(peca) {
  return criar('dl', {},
    criarDado('Categoria', peca.tipo),
    criarDado('Cor', coresDaPeca(peca).join(', ') || 'Não informada na legenda'),
    criarDado('Etiquetas', ...etiquetasDaPeca(peca).map(texto =>
      criar('span', { className: 'etiqueta', textContent: texto }))));
}

function criarCampoDeObservacao(peca) {
  const aviso = criar('p', { className: 'aviso', role: 'status' });
  const campo = criar('textarea', {
    value: observacaoDaPeca(peca),
    maxLength: LIMITE_DA_OBSERVACAO,
    rows: 3,
    placeholder: 'Ex.: essa ponta está estragada',
  });
  const { agendar, concluir } = criarAutossalvar({
    inicial: campo.value,
    salvar: obs => atualizarPeca(peca.id, { obs }),
    avisar(situacao) {
      aviso.textContent = AVISOS[situacao];
      if (situacao === 'erro' && !aviso.isConnected) avisarFalhaAoSalvar();
    },
  });
  campo.oninput = () => {
    aviso.textContent = '';
    agendar(campo.value.trim());
  };
  campo.onchange = concluir;
  concluirObservacao = concluir;
  return [criar('label', {}, 'Observações', campo), aviso];
}

export function abrirLightbox({ id }) {
  const peca = estado.itens.find(item => item.id === id);
  if (!peca) return;
  const foto = criarFoto(peca);
  foto.loading = 'eager';
  $('lightbox').replaceChildren(criar('div', { className: 'conteudo' },
    criarBotaoDeIcone('fechar', 'Fechar', () => $('lightbox').close(), 'redondo fechar'),
    foto,
    criar('h2', { textContent: nomeDaPeca(peca) }),
    criarDados(peca),
    ...criarCampoDeObservacao(peca)));
  $('lightbox').setAttribute('aria-label', nomeDaPeca(peca));
  $('lightbox').showModal();
}

/** Foto clicável da peça, com um selo quando há observação. */
export function criarMiniatura(peca, classe = '') {
  const temObservacao = Boolean(observacaoDaPeca(peca));
  const miniatura = criar('button', {
    type: 'button',
    className: `miniatura ${classe}`.trim(),
    onclick: () => abrirLightbox(peca),
  }, criarFoto(peca));
  miniatura.setAttribute('aria-label',
    `Ampliar foto: ${nomeDaPeca(peca)}${temObservacao ? ' (tem observação)' : ''}`);
  if (temObservacao) {
    miniatura.append(criar('span', { className: 'selo', title: observacaoDaPeca(peca) }, criarIcone('nota')));
  }
  return miniatura;
}

export function iniciarLightbox() {
  const janela = $('lightbox');
  // Só fecha se o toque começou fora: selecionar texto e soltar fora não conta.
  let comecouFora = false;
  janela.onpointerdown = evento => { comecouFora = evento.target === janela; };
  janela.onclick = evento => {
    if (comecouFora && evento.target === janela) janela.close();
  };
  // O Esc fecha sozinho. Ao fechar ou sair do app, grava o que ainda não foi gravado.
  janela.onclose = () => {
    const concluir = concluirObservacao;
    concluirObservacao = () => {};
    janela.replaceChildren();
    concluir();
  };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) concluirObservacao();
  });
}
