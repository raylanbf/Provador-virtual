import { criar } from './dom.js';

const LADO_MAXIMO = 700;
const LADO_MAXIMO_IA = 512;
const LADO_DO_PERFIL = 240;
const TOLERANCIA_DO_FUNDO = 70;
const LIMITE_APAGADO = 0.95;
const ALFA_VISIVEL = 20;

const paraBlob = (canvas, tipo, qualidade) =>
  new Promise(resolve => canvas.toBlob(resolve, tipo, qualidade));

function desenharReduzida(arquivo) {
  const escala = Math.min(1, LADO_MAXIMO / Math.max(arquivo.width, arquivo.height));
  const canvas = criar('canvas', {
    width: Math.round(arquivo.width * escala),
    height: Math.round(arquivo.height * escala),
  });
  canvas.getContext('2d').drawImage(arquivo, 0, 0, canvas.width, canvas.height);
  return canvas;
}

function pixelsDaBorda(largura, altura) {
  const borda = [];
  for (let x = 0; x < largura; x++) borda.push(x, (altura - 1) * largura + x);
  for (let y = 0; y < altura; y++) borda.push(y * largura, y * largura + largura - 1);
  return borda;
}

/** Apaga, das bordas para dentro, os pixels parecidos com o canto superior esquerdo. */
function apagarFundo(canvas) {
  const { width: largura, height: altura } = canvas;
  const contexto = canvas.getContext('2d');
  const imagem = contexto.getImageData(0, 0, largura, altura);
  const cores = imagem.data;
  const [r, g, b] = cores;
  const pareceFundo = i =>
    Math.abs(cores[i] - r) + Math.abs(cores[i + 1] - g) + Math.abs(cores[i + 2] - b) <= TOLERANCIA_DO_FUNDO;

  const visitados = new Uint8Array(largura * altura);
  const pendentes = pixelsDaBorda(largura, altura);
  let apagados = 0;
  while (pendentes.length) {
    const pixel = pendentes.pop();
    if (visitados[pixel]) continue;
    visitados[pixel] = 1;
    if (!pareceFundo(pixel * 4)) continue;

    cores[pixel * 4 + 3] = 0;
    apagados++;
    const x = pixel % largura;
    if (x > 0) pendentes.push(pixel - 1);
    if (x < largura - 1) pendentes.push(pixel + 1);
    if (pixel >= largura) pendentes.push(pixel - largura);
    if (pixel < largura * (altura - 1)) pendentes.push(pixel + largura);
  }
  // Se quase tudo sumiu, a peça tem a cor do fundo: mantém a foto original.
  if (apagados < largura * altura * LIMITE_APAGADO) contexto.putImageData(imagem, 0, 0);
}

function recortarTransparencia(canvas) {
  const { width: largura, height: altura } = canvas;
  const cores = canvas.getContext('2d').getImageData(0, 0, largura, altura).data;
  let esquerda = largura;
  let topo = altura;
  let direita = 0;
  let base = 0;
  for (let y = 0; y < altura; y++) {
    for (let x = 0; x < largura; x++) {
      if (cores[(y * largura + x) * 4 + 3] <= ALFA_VISIVEL) continue;
      esquerda = Math.min(esquerda, x);
      direita = Math.max(direita, x);
      topo = Math.min(topo, y);
      base = Math.max(base, y);
    }
  }
  if (direita <= esquerda || base <= topo) return canvas;

  const recorte = criar('canvas', { width: direita - esquerda + 1, height: base - topo + 1 });
  recorte.getContext('2d').drawImage(canvas, -esquerda, -topo);
  return recorte;
}

export async function prepararFoto(arquivo, semFundo) {
  const canvas = desenharReduzida(await createImageBitmap(arquivo));
  if (semFundo) apagarFundo(canvas);
  return paraBlob(recortarTransparencia(canvas), 'image/png');
}

/** Converte para JPEG pequeno com fundo branco, no formato enviado à IA. */
export async function converterParaIA(imagem) {
  imagem.loading = 'eager'; // fora da tela, uma imagem lazy não carregaria
  await imagem.decode();
  const { naturalWidth, naturalHeight } = imagem;
  const escala = Math.min(1, LADO_MAXIMO_IA / Math.max(naturalWidth, naturalHeight));
  const canvas = criar('canvas', { width: naturalWidth * escala, height: naturalHeight * escala });
  const contexto = canvas.getContext('2d');
  contexto.fillStyle = '#fff';
  contexto.fillRect(0, 0, canvas.width, canvas.height);
  contexto.drawImage(imagem, 0, 0, canvas.width, canvas.height);
  return paraBlob(canvas, 'image/jpeg', 0.8);
}

/** Recorta o centro da foto em um quadrado pequeno e devolve como data URL. */
export async function prepararFotoDePerfil(arquivo) {
  const foto = await createImageBitmap(arquivo);
  const lado = Math.min(foto.width, foto.height);
  const canvas = criar('canvas', { width: LADO_DO_PERFIL, height: LADO_DO_PERFIL });
  const contexto = canvas.getContext('2d');
  contexto.fillStyle = '#fff';
  contexto.fillRect(0, 0, LADO_DO_PERFIL, LADO_DO_PERFIL);
  contexto.drawImage(foto, (foto.width - lado) / 2, (foto.height - lado) / 2, lado, lado,
    0, 0, LADO_DO_PERFIL, LADO_DO_PERFIL);
  return canvas.toDataURL('image/jpeg', 0.85);
}
