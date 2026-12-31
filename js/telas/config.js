// Painel de configurações: foto de perfil, atalhos de manutenção e preferências.
import { abrirAba } from '../abas.js';
import { $, criar, criarIcone } from '../dom.js';
import { prepararFotoDePerfil } from '../imagem.js';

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
  desenharPerfil();
}
