import { $, criar, criarIcone, mostrarMensagem } from './dom.js';
import { mostrarBusca } from './telas/armario.js';

const ABAS = {
  armario: { titulo: 'Armário', icone: 'armario' },
  ver: { titulo: 'Provador', icone: 'cabide' },
  trabalho: { titulo: 'Trabalho', icone: 'maleta' },
  salvos: { titulo: 'Salvos', icone: 'coracao' },
};
// O cadastro não tem aba própria: abre a partir do armário.
const TELAS = [...Object.keys(ABAS), 'novo'];

export function abrirAba(ativa) {
  mostrarMensagem('');
  mostrarBusca(false);
  TELAS.forEach(id => { $(id).hidden = id !== ativa; });
  ['filtrosDoLook', 'barraDaSemana'].forEach(id => { $(id).hidden = ativa !== 'ver'; });

  const destacada = ativa === 'novo' ? 'armario' : ativa;
  $('nav').replaceChildren(...Object.entries(ABAS).map(([id, { titulo, icone }]) => {
    const botao = criar('button', { type: 'button', onclick: () => abrirAba(id) }, criarIcone(icone), titulo);
    if (id === destacada) botao.setAttribute('aria-current', 'page');
    return botao;
  }));
  scrollTo(0, 0);
}
