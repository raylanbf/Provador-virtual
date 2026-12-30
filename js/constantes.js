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

export const CALOR = 'Calor';
export const FRIO = 'Frio';
export const CLIMAS = [CALOR, FRIO];

export const ESTILO_BASIC = 'Basic / Cápsula';
export const ESTILO_FESTA = 'Festa';
export const ESTILO_ESPORTIVO = 'Esportivo';
export const ESTILOS = [ESTILO_BASIC, 'Casual Chic', ESTILO_FESTA, ESTILO_ESPORTIVO];

export const FILTRO_TODOS = 'Todos';
export const FILTRO_CAPSULA = 'Cápsula (Basic)';
export const FILTROS = [FILTRO_TODOS, FILTRO_CAPSULA, ...TIPOS];
