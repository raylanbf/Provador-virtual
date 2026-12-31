export const TIPO = {
  SOBREPOSICAO: 'Sobreposição',
  CIMA: 'Parte de cima',
  UNICA: 'Peça única',
  BAIXO: 'Parte de baixo',
  CALCADO: 'Calçado',
  BOLSA: 'Bolsa',
};
// A ordem define como as peças aparecem no look e no armário.
export const TIPOS = Object.values(TIPO);

export const TRABALHO_E_FACULDADE = 'Trabalho + Faculdade';
export const FACULDADE = 'Faculdade';
export const TRABALHO = 'Cursinho / trabalho';
export const OCASIOES = [TRABALHO_E_FACULDADE, FACULDADE, TRABALHO, 'Passeio', 'Festa', 'Academia'];

// Filtros do provador: cada um reúne ocasiões já marcadas nas peças.
export const FILTROS_DE_OCASIAO = {
  Trabalho: [TRABALHO_E_FACULDADE, TRABALHO],
  Casual: ['Passeio'],
  Noite: ['Festa'],
  'Final de Semana': ['Passeio', 'Festa'],
  Faculdade: [FACULDADE],
  Academia: ['Academia'],
};

// Formato do look: par de cima e baixo, ou vestido/macacão.
export const PAR = 'Duas peças';
export const PECA_UNICA = 'Peça única';
export const FORMATOS = {
  [PAR]: [TIPO.CIMA, TIPO.BAIXO],
  [PECA_UNICA]: [TIPO.UNICA],
};
// Filtros que já abrem em peça única; os outros abrem em duas peças.
export const FILTROS_DE_PECA_UNICA = ['Noite'];

export const CALOR = 'Calor';
export const FRIO = 'Frio';
export const CLIMAS = [FRIO, CALOR];

export const ESTILO_BASIC = 'Basic / Cápsula';
export const ESTILO_FESTA = 'Festa';
export const ESTILO_ESPORTIVO = 'Esportivo';
export const ESTILOS = [ESTILO_BASIC, 'Casual Chic', ESTILO_FESTA, ESTILO_ESPORTIVO];

export const FILTRO_TODOS = 'Todos';
export const FILTRO_CAPSULA = 'Cápsula (Basic)';
export const FILTROS = [FILTRO_TODOS, FILTRO_CAPSULA, ...TIPOS];
