# Provador virtual

Armário digital que sugere looks por ocasião. Site estático, sem etapa de build.

## Rodar

```sh
npx serve    # abre o app em um servidor local
npm test     # testa as regras de combinação
```

As peças, os looks e o histórico ficam guardados no navegador (IndexedDB). As peças de
`js/acervo-inicial.js` são cadastradas na primeira visita.

## Sincronizar aparelhos

Em Configurações, quem digitar o código do armário passa a usar o armário compartilhado, guardado
de forma privada no Vercel Blob. Ao conectar, os dados do aparelho são somados aos que já estão lá.
Precisa das variáveis `CODIGO_DO_ARMARIO` (16 ou mais letras e números) e `BLOB_READ_WRITE_TOKEN`
no projeto da Vercel; o código nunca entra no repositório. `npx serve` não executa a pasta `api/`.

## Estrutura

- `js/combinacao.js`: regras que montam e pontuam os looks
- `js/formulas.js`: nomes de look e uso do histórico
- `js/trabalho.js`: dia da semana, cores de cada dia e calças base da roupa de trabalho
- `js/autossalvar.js`: gravação automática das observações
- `js/abas.js`: navegação entre as telas
- `js/telas/`: uma tela por arquivo
- `js/armazenamento.js` e `js/plataforma-*.js`: gravação dos dados, no aparelho ou na nuvem
- `js/nuvem.js` e `js/fusao.js`: conexão de um aparelho e junção dos armários
- `api/`: servidor do armário compartilhado

## Créditos

As ideias de fórmulas de look, de não repetir combinações recentes e de explicar por que o look
funciona foram adaptadas e reescritas a partir de
[fashion-skill](https://github.com/googlarz/fashion-skill), de Dawid Piaskowski, sob a licença
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
