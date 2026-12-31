// Barra compacta da semana: hoje em destaque e, ao tocar em um dia, um cartão com as cores dele.
import { abrirAba } from '../abas.js';
import { $, criar, criarBotao } from '../dom.js';
import { estado } from '../estado.js';
import { DIAS, DIAS_DA_SEMANA, coresDaData, ehRemoto } from '../trabalho.js';
import { criarAmostra, rotuloDaCor } from './pilula-de-cor.js';
import { criarPilulasDaData, mostrarDia } from './trabalho.js';

let diaAberto = null;
let escolhendoCor = false;

function abrirDia(dia) {
  diaAberto = dia;
  escolhendoCor = false;
  desenharBarraDaSemana();
}

const focar = seletor => $('barraDaSemana').querySelector(seletor)?.focus();

function criarDia({ dia, nome }, hoje) {
  const ehHoje = dia === hoje.getDay();
  const aberto = dia === diaAberto;
  const botao = criar('button', { type: 'button', className: ehHoje ? 'dia hoje' : 'dia' }, nome.slice(0, 3));
  botao.onclick = () => {
    abrirDia(aberto ? null : dia);
    focar(`[data-dia="${dia}"]`);
  };
  botao.dataset.dia = dia;
  botao.setAttribute('aria-label', ehHoje ? `${nome}, hoje` : nome);
  botao.setAttribute('aria-expanded', aberto);
  if (ehHoje && DIAS[dia]) {
    const { cores } = coresDaData(estado.ajustesDeTrabalho, dia, hoje);
    botao.append(criar('span', { className: 'pontos' }, ...cores.slice(0, 4).map(criarAmostra)));
  }
  return botao;
}

function criarCartaoDoDia({ dia, nome }, hoje) {
  const ehHoje = dia === hoje.getDay();
  const titulo = criar('h2', { textContent: ehHoje ? 'Condições de hoje' : `Condições de ${nome.toLowerCase()}` });
  if (!DIAS[dia]) {
    return criar('div', { className: 'cartaoDoDia' }, titulo,
      criar('p', { textContent: 'Dia livre, sem cor de trabalho.' }));
  }

  const { cores, escolhida } = coresDaData(estado.ajustesDeTrabalho, dia, hoje);
  if (escolhida) titulo.append(' • sua escolha');
  if (ehRemoto(estado.ajustesDeTrabalho, dia, hoje)) titulo.append(' • remoto');
  const mudarCor = criarBotao(escolhendoCor ? 'Fechar cores' : 'Mudar cor', () => {
    escolhendoCor = !escolhendoCor;
    desenharBarraDaSemana();
    focar('.mudarCor');
  });
  mudarCor.classList.add('mudarCor');
  mudarCor.setAttribute('aria-expanded', escolhendoCor);
  const verLook = criarBotao('Ver look', () => {
    diaAberto = null;
    mostrarDia(dia);
    abrirAba('trabalho');
  }, true);

  const cartao = criar('div', { className: 'cartaoDoDia' }, titulo,
    criar('div', { className: 'cores' }, ...cores.map(cor =>
      criar('span', {}, criarAmostra(cor), rotuloDaCor(cor)))),
    criar('div', { className: 'micro' }, verLook, mudarCor));
  if (escolhendoCor) {
    cartao.append(criar('div', { className: 'pilulas' },
      ...criarPilulasDaData(dia, hoje, () => { escolhendoCor = false; })));
  }
  return cartao;
}

export function desenharBarraDaSemana() {
  const hoje = new Date();
  const posicao = DIAS_DA_SEMANA.findIndex(({ dia }) => dia === diaAberto);
  $('barraDaSemana').replaceChildren(...DIAS_DA_SEMANA.map(item => criarDia(item, hoje)));
  if (posicao < 0) return;
  const cartao = criarCartaoDoDia(DIAS_DA_SEMANA[posicao], hoje);
  cartao.style.setProperty('--centro', `${((posicao + 0.5) / DIAS_DA_SEMANA.length) * 100}%`);
  $('barraDaSemana').append(cartao);
}

export function iniciarBarraDaSemana() {
  document.addEventListener('pointerdown', ({ target }) => {
    if (diaAberto !== null && !$('barraDaSemana').contains(target)) abrirDia(null);
  });
  $('barraDaSemana').onkeydown = ({ key }) => {
    if (key !== 'Escape' || diaAberto === null) return;
    const dia = diaAberto;
    abrirDia(null);
    focar(`[data-dia="${dia}"]`);
  };
}
