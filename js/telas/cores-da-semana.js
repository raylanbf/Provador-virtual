// Janela para editar as cores padrão de cada dia e as 2 calças base da semana.
import { $, criar, criarBotao } from '../dom.js';
import { estado } from '../estado.js';
import { nomeDaPeca } from '../pecas.js';
import {
  CORES_DE_TRABALHO, CORES_PADRAO, DIAS, basesDaSemana, candidatasABase, coresDoDia,
} from '../trabalho.js';
import { criarPilulaDeCor, rotuloDaCor } from './pilula-de-cor.js';

const alternar = (lista, item) =>
  (lista.includes(item) ? lista.filter(outro => outro !== item) : [...lista, item]);

/** `rascunho` guarda { [dia]: cores } e só vai para o estado ao salvar. */
function criarDia(dia, rascunho) {
  const resumo = criar('span');
  const pilulas = criar('div', { className: 'pilulas' });

  function desenhar() {
    resumo.textContent = rascunho[dia].map(rotuloDaCor).join(', ') || 'escolha uma cor';
    pilulas.replaceChildren(...CORES_DE_TRABALHO.map((cor, i) =>
      criarPilulaDeCor(cor, rascunho[dia].includes(cor), () => {
        rascunho[dia] = alternar(rascunho[dia], cor);
        desenhar();
        pilulas.children[i].focus();
      })));
  }

  desenhar();
  const elemento = criar('details', { open: Number(dia) === estado.trabalho.dia },
    criar('summary', {}, criar('strong', { textContent: DIAS[dia] }), resumo), pilulas);
  return { elemento, desenhar };
}

function criarSelecaoDeBase(peca) {
  const select = criar('select');
  candidatasABase(estado.itens).forEach(opcao => select.add(new Option(nomeDaPeca(opcao), opcao.id)));
  if (peca) select.value = peca.id;
  return select;
}

export function abrirEditorDeCores(mudarAjustes) {
  const rascunho = Object.fromEntries(Object.keys(DIAS)
    .map(dia => [dia, [...coresDoDia(estado.ajustesDeTrabalho, dia)]]));
  const dias = Object.keys(DIAS).map(dia => criarDia(dia, rascunho));
  const bases = basesDaSemana(estado.itens, estado.ajustesDeTrabalho);
  const selecoes = bases.map(criarSelecaoDeBase);
  const aviso = criar('p', { role: 'status' });

  async function salvar() {
    const semCor = Object.keys(DIAS).find(dia => !rascunho[dia].length);
    if (semCor) {
      aviso.textContent = `Escolha pelo menos uma cor para ${DIAS[semCor].toLowerCase()}.`;
      return;
    }
    const idsDasBases = selecoes.map(select => select.value);
    if (new Set(idsDasBases).size < idsDasBases.length) {
      aviso.textContent = 'Escolha duas calças base diferentes.';
      return;
    }
    botaoSalvar.disabled = true;
    aviso.textContent = 'Salvando…';
    try {
      await mudarAjustes({ cores: rascunho, ...(idsDasBases.length && { bases: idsDasBases }) });
      $('dlg').close();
    } catch {
      aviso.textContent = 'Não consegui salvar. Tente de novo.';
      botaoSalvar.disabled = false;
    }
  }

  function restaurar() {
    Object.keys(DIAS).forEach(dia => { rascunho[dia] = [...CORES_PADRAO[dia]]; });
    dias.forEach(({ desenhar }) => desenhar());
    aviso.textContent = 'Cores originais de volta. Toque em Salvar para confirmar.';
  }

  const botaoSalvar = criarBotao('Salvar', salvar, true);
  $('dlg').replaceChildren(
    criar('h2', { textContent: 'Cores e calças da semana' }),
    criar('div', { className: 'semana' }, ...dias.map(({ elemento }) => elemento)),
    ...selecoes.map((select, i) => criar('label', {}, `Calça base ${i + 1}`, select)),
    aviso,
    criar('div', { className: 'row' },
      botaoSalvar, criarBotao('Fechar', () => $('dlg').close()), criarBotao('Restaurar', restaurar)),
  );
  $('dlg').showModal();
}
