import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const repo = require('../Repository/pedidoRepository');
const puntoRepo = require('../Repository/puntoRetiroRepository');
const service = require('../Service/pedidoService');
const { ESTADOS, TRANSICIONES, EMPRESAS_ENVIO, ENTREGAS } = require('../constants/pedido.constants');

const ROLES = ['Administrador', 'Vendedor', 'Cliente'];
const DESPACHO = ENTREGAS[0];
const RETIRO = ENTREGAS[1];


function transicionHacia(destino) {
  for (const desde of Object.keys(TRANSICIONES)) {
    const roles = TRANSICIONES[desde]?.[destino];
    if (roles?.length) return { desde, rol: roles[0] };
  }
  return null;
}
function transicionInexistente() {
  for (const desde of ESTADOS) {
    for (const hasta of ESTADOS) {
      if (!TRANSICIONES[desde]?.[hasta]) return { desde, hasta };
    }
  }
  return null;
}
function transicionConRolExcluido() {
  for (const desde of Object.keys(TRANSICIONES)) {
    for (const [hasta, roles] of Object.entries(TRANSICIONES[desde] || {})) {
      const excluido = ROLES.find((r) => !roles.includes(r));
      if (excluido) return { desde, hasta, excluido };
    }
  }
  return null;
}

const pedidoBase = (extra = {}) => ({
  id: 10, usuarioId: 7, estado: 'En preparación', tipoEntrega: RETIRO, ...extra,
});

beforeEach(() => {
  vi.clearAllMocks();
  repo.crear = vi.fn();
  repo.listar = vi.fn();
  repo.buscarPorId = vi.fn();
  repo.actualizarEstado = vi.fn();
  puntoRepo.buscarActivoPorId = vi.fn();
});

describe('pedidoService.crear', () => {
  const items = [{ codigo: 'GA001', cantidad: 2 }];

  it('despacho a domicilio: crea el pedido con la dirección y devuelve el pedido completo', async () => {
    repo.crear.mockResolvedValue(10);
    repo.buscarPorId.mockResolvedValue(pedidoBase());

    const r = await service.crear({ id: 7 }, { tipoEntrega: DESPACHO, direccion: ' Calle 1 ', items });

    expect(repo.crear).toHaveBeenCalledWith(7, DESPACHO, 'Calle 1', items, null);
    expect(r.id).toBe(10);
  });

  it('despacho sin dirección devuelve 400', async () => {
    await expect(service.crear({ id: 7 }, { tipoEntrega: DESPACHO, items }))
      .rejects.toMatchObject({ status: 400 });
    expect(repo.crear).not.toHaveBeenCalled();
  });

  it('retiro en tienda sin punto de retiro devuelve 400', async () => {
    await expect(service.crear({ id: 7 }, { tipoEntrega: RETIRO, items }))
      .rejects.toMatchObject({ status: 400, message: 'Seleccione un punto de retiro' });
  });

  it('retiro en un punto inactivo o inexistente devuelve 400', async () => {
    puntoRepo.buscarActivoPorId.mockResolvedValue(null);
    await expect(service.crear({ id: 7 }, { tipoEntrega: RETIRO, puntoRetiroId: 3, items }))
      .rejects.toMatchObject({ status: 400, message: expect.stringContaining('no está disponible') });
    expect(repo.crear).not.toHaveBeenCalled();
  });

  it('retiro en un punto válido crea el pedido con ese punto', async () => {
    puntoRepo.buscarActivoPorId.mockResolvedValue({ id: 3 });
    repo.crear.mockResolvedValue(10);
    repo.buscarPorId.mockResolvedValue(pedidoBase());

    await service.crear({ id: 7 }, { tipoEntrega: RETIRO, puntoRetiroId: 3, items });

    expect(repo.crear).toHaveBeenCalledWith(7, RETIRO, null, items, 3);
  });

  it('propaga el 409 de stock insuficiente del repositorio', async () => {
    repo.crear.mockRejectedValue(Object.assign(new Error('Stock insuficiente: X'), { status: 409 }));
    await expect(service.crear({ id: 7 }, { tipoEntrega: DESPACHO, direccion: 'Calle 1', items }))
      .rejects.toMatchObject({ status: 409 });
  });
});

describe('pedidoService.listar y obtener', () => {
  it('un Cliente solo lista sus propios pedidos', async () => {
    repo.listar.mockResolvedValue([]);
    await service.listar({ id: 7, tipo: 'Cliente' });
    expect(repo.listar).toHaveBeenCalledWith(7);
  });

  it('el Administrador lista todos los pedidos', async () => {
    repo.listar.mockResolvedValue([]);
    await service.listar({ id: 1, tipo: 'Administrador' });
    expect(repo.listar).toHaveBeenCalledWith(null);
  });

  it('obtener un pedido inexistente devuelve 404', async () => {
    repo.buscarPorId.mockResolvedValue(null);
    await expect(service.obtener(10, { id: 7, tipo: 'Cliente' })).rejects.toMatchObject({ status: 404 });
  });

  it('un Cliente no puede ver el pedido de otra persona (403)', async () => {
    repo.buscarPorId.mockResolvedValue(pedidoBase({ usuarioId: 7 }));
    await expect(service.obtener(10, { id: 8, tipo: 'Cliente' })).rejects.toMatchObject({ status: 403 });
  });

  it('un Cliente puede ver su propio pedido', async () => {
    repo.buscarPorId.mockResolvedValue(pedidoBase({ usuarioId: 7 }));
    await expect(service.obtener(10, { id: 7, tipo: 'Cliente' })).resolves.toMatchObject({ id: 10 });
  });

  it('el Administrador puede ver el pedido de cualquiera', async () => {
    repo.buscarPorId.mockResolvedValue(pedidoBase({ usuarioId: 7 }));
    await expect(service.obtener(10, { id: 1, tipo: 'Administrador' })).resolves.toMatchObject({ id: 10 });
  });
});

describe('pedidoService.cambiarEstado', () => {
  it('un estado que no existe devuelve 400', async () => {
    await expect(service.cambiarEstado(10, 'Volando', { id: 1, tipo: 'Administrador' }))
      .rejects.toMatchObject({ status: 400, message: 'Estado inválido' });
  });

  it('un pedido inexistente devuelve 404', async () => {
    repo.buscarPorId.mockResolvedValue(null);
    await expect(service.cambiarEstado(10, ESTADOS[0], { id: 1, tipo: 'Administrador' }))
      .rejects.toMatchObject({ status: 404 });
  });

  it('una transición no permitida devuelve 409', async () => {
    const t = transicionInexistente();
    expect(t).toBeTruthy();
    repo.buscarPorId.mockResolvedValue(pedidoBase({ estado: t.desde }));

    await expect(service.cambiarEstado(10, t.hasta, { id: 1, tipo: 'Administrador' }))
      .rejects.toMatchObject({ status: 409 });
    expect(repo.actualizarEstado).not.toHaveBeenCalled();
  });

  it('un rol sin permiso para esa transición devuelve 403', async () => {
    const t = transicionConRolExcluido();
    expect(t).toBeTruthy();
    repo.buscarPorId.mockResolvedValue(pedidoBase({ estado: t.desde }));

    await expect(service.cambiarEstado(10, t.hasta, { id: 7, tipo: t.excluido }))
      .rejects.toMatchObject({ status: 403 });
    expect(repo.actualizarEstado).not.toHaveBeenCalled();
  });

  it('solo el dueño del pedido puede cancelarlo', async () => {
    const t = transicionHacia('Cancelado');
    expect(t).toBeTruthy();
    repo.buscarPorId.mockResolvedValue(pedidoBase({ estado: t.desde, usuarioId: 7 }));

    await expect(service.cambiarEstado(10, 'Cancelado', { id: 99, tipo: t.rol }))
      .rejects.toMatchObject({ status: 403, message: 'Solo el dueño del pedido puede cancelarlo' });
    expect(repo.actualizarEstado).not.toHaveBeenCalled();
  });

  it('el dueño sí puede cancelar su pedido', async () => {
    const t = transicionHacia('Cancelado');
    repo.buscarPorId.mockResolvedValue(pedidoBase({ estado: t.desde, usuarioId: 7 }));
    repo.actualizarEstado.mockResolvedValue(true);

    await service.cambiarEstado(10, 'Cancelado', { id: 7, tipo: t.rol });

    expect(repo.actualizarEstado).toHaveBeenCalledWith(10, 'Cancelado', null, 7);
  });

  it('despachar un pedido a domicilio exige empresa y código de seguimiento (400)', async () => {
    const t = transicionHacia('Despachado');
    expect(t).toBeTruthy();
    repo.buscarPorId.mockResolvedValue(pedidoBase({ estado: t.desde, tipoEntrega: DESPACHO }));

    await expect(service.cambiarEstado(10, 'Despachado', { id: 1, tipo: t.rol }, {}))
      .rejects.toMatchObject({ status: 400 });
    expect(repo.actualizarEstado).not.toHaveBeenCalled();
  });

  it('rechaza un código de seguimiento con formato inválido (400)', async () => {
    const t = transicionHacia('Despachado');
    repo.buscarPorId.mockResolvedValue(pedidoBase({ estado: t.desde, tipoEntrega: DESPACHO }));

    await expect(
      service.cambiarEstado(10, 'Despachado', { id: 1, tipo: t.rol },
        { empresaEnvio: EMPRESAS_ENVIO[0], codigoSeguimiento: '12' })
    ).rejects.toMatchObject({ status: 400 });
  });

  it('despachar a domicilio con datos válidos guarda el seguimiento', async () => {
    const t = transicionHacia('Despachado');
    repo.buscarPorId.mockResolvedValue(pedidoBase({ estado: t.desde, tipoEntrega: DESPACHO }));
    repo.actualizarEstado.mockResolvedValue(true);

    await service.cambiarEstado(10, 'Despachado', { id: 1, tipo: t.rol },
      { empresaEnvio: EMPRESAS_ENVIO[0], codigoSeguimiento: ' ABC12345 ' });

    expect(repo.actualizarEstado).toHaveBeenCalledWith(
      10, 'Despachado', { empresaEnvio: EMPRESAS_ENVIO[0], codigoSeguimiento: 'ABC12345' }, 1
    );
  });

  it('despachar un retiro en tienda no pide seguimiento', async () => {
    const t = transicionHacia('Despachado');
    repo.buscarPorId.mockResolvedValue(pedidoBase({ estado: t.desde, tipoEntrega: RETIRO }));
    repo.actualizarEstado.mockResolvedValue(true);

    await service.cambiarEstado(10, 'Despachado', { id: 1, tipo: t.rol });

    expect(repo.actualizarEstado).toHaveBeenCalledWith(10, 'Despachado', null, 1);
  });

  it('si el repositorio no pudo actualizar devuelve 409', async () => {
    const t = transicionHacia('Despachado');
    repo.buscarPorId.mockResolvedValue(pedidoBase({ estado: t.desde, tipoEntrega: RETIRO }));
    repo.actualizarEstado.mockResolvedValue(false);

    await expect(service.cambiarEstado(10, 'Despachado', { id: 1, tipo: t.rol }))
      .rejects.toMatchObject({ status: 409 });
  });
});