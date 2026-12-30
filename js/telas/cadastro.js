import { criarPeca, enviarFoto } from '../armazenamento.js';
import { ESTILO_BASIC, ESTILOS, TIPO, TIPOS } from '../constantes.js';
import {
  $, desenharOcasioes, mostrarMensagem, ocasioesMarcadas, preencherSelect,
} from '../dom.js';
import { prepararFoto } from '../imagem.js';
import { mencionaBasic, padronizarLegenda } from '../pecas.js';

let legendaEditada = false;

function atualizarLegendaSugerida() {
  if (legendaEditada) return;
  $('padrao').value = padronizarLegenda(
    $('nome').value, $('tipo').value, $('estilo').value, ocasioesMarcadas($('uso')),
  );
}

function lerFormulario(ocasioes) {
  const nome = $('nome').value.trim();
  const estilo = $('estilo').value;
  return {
    nome,
    rawCaption: nome,
    standardizedCaption: $('padrao').value.trim(),
    tipo: $('tipo').value,
    estilo,
    para: ocasioes,
    capsula: estilo === ESTILO_BASIC || mencionaBasic(nome),
    usos: 0,
  };
}

function limparFormulario() {
  ['foto', 'nome', 'padrao'].forEach(id => { $(id).value = ''; });
  legendaEditada = false;
  desenharOcasioes($('uso'), []);
}

async function aoSalvarPeca() {
  const arquivo = $('foto').files[0];
  const ocasioes = ocasioesMarcadas($('uso'));
  if (!arquivo) return mostrarMensagem('Escolha uma foto.');
  if (!ocasioes.length) return mostrarMensagem('Marque pelo menos uma ocasião.');

  $('add').disabled = true;
  mostrarMensagem('Salvando…');
  try {
    atualizarLegendaSugerida();
    const dados = lerFormulario(ocasioes);
    const foto = await enviarFoto(await prepararFoto(arquivo, $('recortar').checked));
    await criarPeca({ ...dados, foto });
    limparFormulario();
    mostrarMensagem('Peça salva.');
  } catch {
    mostrarMensagem('Não consegui salvar. Tente outra foto.');
  }
  $('add').disabled = false;
}

export const liberarCadastro = () => { $('add').disabled = false; };

export function iniciarTelaCadastro() {
  preencherSelect($('tipo'), TIPOS, TIPO.CIMA);
  preencherSelect($('estilo'), ESTILOS, '');
  desenharOcasioes($('uso'), []);

  $('padrao').oninput = () => { legendaEditada = Boolean($('padrao').value); };
  $('nome').oninput = atualizarLegendaSugerida;
  ['tipo', 'estilo', 'uso'].forEach(id => { $(id).onchange = atualizarLegendaSugerida; });
  $('add').onclick = aoSalvarPeca;
}
