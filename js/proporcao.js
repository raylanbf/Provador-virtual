// Coloca as peças na mesma escala de corpo. Medidas em centímetros aproximados, vistas de frente.
// Eixo x: 0 é o centro do corpo. Eixo y: 0 é a linha dos ombros e cresce para baixo.
import { TIPO } from './constantes.js';
import { legendaOriginal } from './pecas.js';

const CINTURA = 33;
const TRONCO = 35;
const CINTURA_DE_VESTIDO = 30;
const LARGURA_SEM_MANGA = 42;
const COMPRIMENTO_DE_CASACO = 70;

const Y_ALCA = -6;
const Y_TOMARA_QUE_CAIA = 12;
const Y_CINTURA = 40;
const Y_BARRA_CURTA = 45; // cobre de leve o cós
const Y_BARRA_LONGA = 58;

const PALCO = { topo: -24, altura: 188, esquerda: -66, largura: 132 };
const ESPACO_DA_SOBREPOSICAO = 48;
const X_SOBREPOSICAO = -78;
const CAIXAS = {
  [TIPO.BOLSA]: { x: 50, y: 54, largura: 28, altura: 34 },
  [TIPO.CALCADO]: { x: 0, y: 143, largura: 34, altura: 18 },
};

const limitar = (valor, minimo, maximo) => Math.min(maximo, Math.max(minimo, valor));
const ehCasaco = peca => peca.tipo === TIPO.SOBREPOSICAO
  || /blazer|casaco|jaqueta|sobretudo/i.test(legendaOriginal(peca));

/**
 * Lê a silhueta pela transparência. Em cada altura (0 a 1), "vao" é a distância entre as bordas
 * e "trecho" é a maior parte contínua, ambos como fração da largura da foto.
 */
export function lerSilhueta({ data, width, height }) {
  const linhas = Array.from({ length: height }, (_, y) => {
    let inicio = -1;
    let fim = -1;
    let atual = 0;
    let maior = 0;
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] <= 40) {
        atual = 0;
        continue;
      }
      if (inicio < 0) inicio = x;
      fim = x;
      maior = Math.max(maior, ++atual);
    }
    return { vao: inicio < 0 ? 0 : (fim - inicio + 1) / width, trecho: maior / width };
  });
  const linha = altura => linhas[Math.min(height - 1, Math.floor(height * altura))];
  return {
    linhas,
    proporcao: height / width,
    vao: altura => linha(altura).vao,
    trecho: altura => linha(altura).trecho,
  };
}

function larguraDeBaixo({ linhas, vao }) {
  // Em foto inclinada o topo é só uma ponta: procura a primeira linha que já parece um cós.
  const cos = vao(0.05) > 0.3 ? vao(0.05) : linhas.find(linha => linha.vao >= 0.6)?.vao;
  return limitar(CINTURA / (cos || 1), 36, 78);
}

function larguraDeCima({ trecho }) {
  if (trecho(0.75) >= 0.8) return LARGURA_SEM_MANGA;
  return limitar(TRONCO / Math.min(trecho(0.75), trecho(0.9)), LARGURA_SEM_MANGA, 72);
}

function larguraDeVestido({ linhas }) {
  const meio = linhas.slice(Math.floor(linhas.length * 0.2), Math.ceil(linhas.length * 0.5));
  const cintura = Math.min(...meio.map(linha => linha.trecho));
  return limitar(CINTURA_DE_VESTIDO / cintura, 38, 60);
}

function comAlturaMaxima(largura, proporcao, maxima) {
  const altura = Math.min(largura * proporcao, maxima);
  return { largura: altura / proporcao, altura };
}

export function medirPeca(peca, silhueta) {
  const { proporcao } = silhueta;
  if (CAIXAS[peca.tipo]) {
    const { largura, altura } = CAIXAS[peca.tipo];
    return comAlturaMaxima(largura, proporcao, altura);
  }
  if (ehCasaco(peca)) return comAlturaMaxima(62, proporcao, COMPRIMENTO_DE_CASACO);
  if (peca.tipo === TIPO.BAIXO) return comAlturaMaxima(larguraDeBaixo(silhueta), proporcao, 106);
  if (peca.tipo === TIPO.UNICA) return comAlturaMaxima(larguraDeVestido(silhueta), proporcao, 145);
  return comAlturaMaxima(larguraDeCima(silhueta), proporcao, 77);
}

function alturaNoCorpo(peca, silhueta, altura) {
  if (peca.tipo === TIPO.BAIXO) return Y_CINTURA;
  if (peca.tipo === TIPO.UNICA) {
    return silhueta.trecho(0.02) >= 0.65 ? Y_TOMARA_QUE_CAIA : Y_ALCA;
  }
  // Blusa curta termina na cintura; blusa longa cai por cima da parte de baixo.
  const barra = limitar(Y_ALCA + altura, Y_BARRA_CURTA, Y_BARRA_LONGA);
  return barra - altura;
}

const larguraDoPalco = comSobreposicao =>
  PALCO.largura + (comSobreposicao ? ESPACO_DA_SOBREPOSICAO : 0);

export const proporcaoDoPalco = comSobreposicao => larguraDoPalco(comSobreposicao) / PALCO.altura;

/** Converte centímetros em porcentagens do palco, para valer em qualquer tela. */
function paraEstilo({ x, y, largura, altura }, comSobreposicao) {
  const total = larguraDoPalco(comSobreposicao);
  const esquerda = PALCO.esquerda - (total - PALCO.largura);
  return {
    left: `${((x - largura / 2 - esquerda) / total) * 100}%`,
    top: `${((y - PALCO.topo) / PALCO.altura) * 100}%`,
    width: `${(largura / total) * 100}%`,
    height: `${(altura / PALCO.altura) * 100}%`,
  };
}

export const posicionarVaga = (tipo, comSobreposicao) => paraEstilo(CAIXAS[tipo], comSobreposicao);

export function posicionarPeca(peca, silhueta, comSobreposicao) {
  const medidas = medirPeca(peca, silhueta);
  const caixa = CAIXAS[peca.tipo];
  let lugar;
  if (caixa) lugar = { x: caixa.x, y: caixa.y };
  else if (peca.tipo === TIPO.SOBREPOSICAO) lugar = { x: X_SOBREPOSICAO, y: Y_ALCA };
  else lugar = { x: 0, y: alturaNoCorpo(peca, silhueta, medidas.altura) };
  return paraEstilo({ ...medidas, ...lugar }, comSobreposicao);
}
