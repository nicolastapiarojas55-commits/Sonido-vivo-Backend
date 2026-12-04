const ESTADOS = ['En preparación', 'Despachado', 'Entregado', 'Cancelado'];
const ENTREGAS = ['Despacho a domicilio', 'Retiro en tienda'];
const TRANSICIONES = {
  'En preparación': {
    'Despachado': ['Administrador', 'Vendedor'],
    'Cancelado': ['Cliente', 'Vendedor', 'Administrador']
  },
  'Despachado': {
    'Entregado': ['Administrador', 'Vendedor']
  },
  'Entregado': {},
  'Cancelado': {}
};

module.exports = { ENTREGAS, TRANSICIONES, ESTADOS};