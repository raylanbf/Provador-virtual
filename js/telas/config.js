// Painel de configurações: foto de perfil, tema, atalhos de manutenção e preferências.
import { abrirAba } from '../abas.js';
import { FORA_DO_CLAUDE, NA_NUVEM } from '../armazenamento.js';
import { $, criar, criarIcone } from '../dom.js';
import { prepararFotoDePerfil } from '../imagem.js';
import { desligarNuvem, ligarNuvem } from '../nuvem.js';

const CHAVE_DA_FOTO = 'fotoDePerfil';

function lerFoto() {
  try {
    return localStorage.getItem(CHAVE_DA_FOTO);
  } catch {
    return null; // armazenamento bloqueado: usa o desenho padrão
  }
}

function desenharPerfil() {
  const foto = lerFoto();
  document.querySelectorAll('.avatar').forEach(avatar => avatar.replaceChildren(
    foto ? criar('img', { src: foto, alt: '' }) : criarIcone('avatar'),
  ));
  $('removerFotoDePerfil').hidden = !foto;
}

async function aoTrocarFoto() {
  const arquivo = $('fotoDePerfil').files[0];
  if (!arquivo) return;
  $('avisoDoPerfil').textContent = '';
  try {
    localStorage.setItem(CHAVE_DA_FOTO, await prepararFotoDePerfil(arquivo));
    desenharPerfil();
  } catch {
    $('avisoDoPerfil').textContent = 'Não consegui usar essa foto. Tente outra.';
  }
  $('fotoDePerfil').value = '';
}

function aoRemoverFoto() {
  localStorage.removeItem(CHAVE_DA_FOTO);
  desenharPerfil();
}

const avisarSobreAparelhos = texto => { $('avisoDosAparelhos').textContent = texto; };

async function aoConectar(evento) {
  evento.preventDefault();
  $('conectar').disabled = true;
  try {
    await ligarNuvem($('codigo').value, avisarSobreAparelhos);
    location.reload();
  } catch (erro) {
    avisarSobreAparelhos(erro.status === 401
      ? 'Código incorreto. Confira e tente de novo.'
      : 'Não consegui conectar. Nada foi apagado; tente de novo.');
    $('conectar').disabled = false;
  }
}

async function aoDesconectar() {
  $('desconectar').disabled = true;
  try {
    await desligarNuvem();
    location.reload();
  } catch {
    avisarSobreAparelhos('Não consegui desconectar. Tente de novo.');
    $('desconectar').disabled = false;
  }
}

function iniciarAparelhos() {
  $('aparelhos').hidden = !FORA_DO_CLAUDE;
  $('formDoCodigo').hidden = NA_NUVEM;
  $('conectado').hidden = !NA_NUVEM;
  $('formDoCodigo').onsubmit = aoConectar;
  $('desconectar').onclick = aoDesconectar;
}

function desenharTema() {
  document.querySelectorAll('#temas button').forEach(botao => {
    const escolhido = botao.dataset.opcao === window.tema.atual();
    botao.classList.toggle('p', escolhido);
    botao.setAttribute('aria-pressed', escolhido);
  });
}

function iniciarTema() {
  document.querySelectorAll('#temas button').forEach(botao => {
    botao.onclick = () => {
      window.tema.escolher(botao.dataset.opcao);
      desenharTema();
    };
  });
  desenharTema();
}

function abrirTela(id) {
  $('config').close();
  abrirAba(id);
}

export function iniciarConfig() {
  const abrir = () => {
    $('avisoDoPerfil').textContent = '';
    $('config').showModal();
  };
  $('abrirConfig').onclick = abrir;
  $('abrirPerfil').onclick = abrir;
  $('fecharConfig').onclick = () => $('config').close();
  $('trocarFotoDePerfil').onclick = () => $('fotoDePerfil').click();
  $('fotoDePerfil').onchange = aoTrocarFoto;
  $('removerFotoDePerfil').onclick = aoRemoverFoto;
  $('irParaCadastro').onclick = () => abrirTela('novo');
  $('irParaArmario').onclick = () => abrirTela('armario');
  $('irParaSalvos').onclick = () => abrirTela('salvos');
  iniciarTema();
  iniciarAparelhos();
  desenharPerfil();
}
