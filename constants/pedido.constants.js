const ESTADOS = ['En preparación', 'Despachado', 'Entregado', 'Cancelado'];
const ENTREGAS = ['Despacho a domicilio', 'Retiro en tienda'];
const ENTREGA_DESPACHO = ENTREGAS[0];
const EMPRESAS_ENVIO = ['Starken', 'Chilexpress'];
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

module.exports = { ENTREGAS, TRANSICIONES, ESTADOS, ENTREGA_DESPACHO, EMPRESAS_ENVIO };