# Provador virtual

Armário digital que sugere looks por ocasião e clima. Site estático, sem etapa de build.

## Rodar

```sh
npx serve    # abre o app em um servidor local
npm test     # testa as regras de combinação
```

As peças, os looks e o histórico ficam guardados no navegador (IndexedDB). As peças de
`js/acervo-inicial.js` são cadastradas na primeira visita.

## Estrutura

- `js/combinacao.js`: regras que montam e pontuam os looks
- `js/formulas.js`: nomes de look e uso do histórico
- `js/proporcao.js`: escala de corpo das peças no look
- `js/telas/`: uma tela por arquivo
- `js/armazenamento.js` e `js/plataforma-local.js`: gravação dos dados

## Créditos

As ideias de fórmulas de look, de não repetir combinações recentes e de explicar por que o look
funciona foram adaptadas e reescritas a partir de
[fashion-skill](https://github.com/googlarz/fashion-skill), de Dawid Piaskowski, sob a licença
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
