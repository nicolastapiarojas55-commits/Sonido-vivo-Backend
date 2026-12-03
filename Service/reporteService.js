const repo = require('../Repository/reporteRepository');

const error = (status, mensaje) => Object.assign(new Error(mensaje), { status });
const FORMATO = /^\d{4}-\d{2}-\d{2}$/;

function esFechaValida(texto) {
  if (!FORMATO.test(texto)) return false;
  const fecha = new Date(texto + 'T00:00:00Z');
  return !isNaN(fecha) && fecha.toISOString().slice(0, 10) === texto;
}

function fechaRelativa(dias) {
  const fecha = new Date();
  fecha.setUTCDate(fecha.getUTCDate() + dias);
  return fecha.toISOString().slice(0, 10);
}

async function ventas(consulta) {
  const desde = consulta.desde || fechaRelativa(-30);
  const hasta = consulta.hasta || fechaRelativa(0);
  if (!esFechaValida(desde) || !esFechaValida(hasta))
    throw error(400, 'Las fechas deben tener el formato AAAA-MM-DD');
  if (desde > hasta)
    throw error(400, 'La fecha desde no puede ser posterior a la fecha hasta');

  const [resumen, unidades, porEstado, porDia, topProductos] = await Promise.all([
    repo.resumen(desde, hasta),
    repo.unidadesVendidas(desde, hasta),
    repo.porEstado(desde, hasta),
    repo.porDia(desde, hasta),
    repo.topProductos(desde, hasta),
  ]);
  return {
    desde, hasta,
    cantidadPedidos: resumen.cantidadPedidos,
    totalVentas: resumen.totalVentas,
    unidadesVendidas: unidades,
    porEstado, porDia, topProductos,
  };
}

async function stockCritico(consulta) {
  const umbral = consulta.umbral === undefined ? 5 : Number(consulta.umbral);
  if (!Number.isInteger(umbral) || umbral < 0 || umbral > 1000)
    throw error(400, 'El umbral debe ser un entero entre 0 y 1000');
  return { umbral, productos: await repo.stockCritico(umbral) };
}

async function categorias() {
  return await repo.porCategoria();
}

module.exports = { ventas, stockCritico, categorias };