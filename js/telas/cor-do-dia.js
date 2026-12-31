// Faixa no topo do provador: dia da semana, cor de hoje e troca rápida da cor.
import { abrirAba } from '../abas.js';
import { $, criar, criarBotao } from '../dom.js';
import { atualizarTela, estado } from '../estado.js';
import { coresDaData, descreverDia, diaDeTrabalho, ehRemoto } from '../trabalho.js';
import { criarAmostra, rotuloDaCor } from './pilula-de-cor.js';
import { criarPilulasDaData, mostrarDia } from './trabalho.js';

let escolhendo = false;

export function desenharCorDoDia() {
  const hoje = new Date();
  const dia = diaDeTrabalho(hoje);
  const { cores, escolhida } = coresDaData(estado.ajustesDeTrabalho, dia, hoje);
  const remoto = ehRemoto(estado.ajustesDeTrabalho, dia, hoje) ? ' (remoto)' : '';

  const mudar = criarBotao(escolhendo ? 'Fechar' : 'Mudar cor', () => {
    escolhendo = !escolhendo;
    atualizarTela();
    $('corDoDia').querySelector('[aria-expanded]').focus();
  });
  mudar.setAttribute('aria-expanded', escolhendo);

  $('corDoDia').replaceChildren(
    criar('h2', { textContent: `${descreverDia(dia, hoje)}${remoto}` }),
    criar('p', { textContent: escolhida ? 'Cor que você escolheu:' : 'Cores do dia:' }),
    criar('div', { className: 'cores' }, ...cores.map(cor =>
      criar('span', {}, criarAmostra(cor), rotuloDaCor(cor)))),
    criar('div', { className: 'row' }, mudar, criarBotao('Ver roupa do dia', () => {
      mostrarDia(dia);
      abrirAba('trabalho');
    }, true)),
  );
  if (escolhendo) {
    $('corDoDia').append(criar('div', { className: 'pilulas' },
      ...criarPilulasDaData(dia, hoje, () => { escolhendo = false; })));
  }
}
