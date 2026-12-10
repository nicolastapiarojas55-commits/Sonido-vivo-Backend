import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const pool = require('../Database/db');
const repo = require('../Repository/pedidoRepository');

// Cliente de PostgreSQL falso: responde según el SQL, sin tocar RDS.
function crearClienteFalso({ productos = {}, estadoPedido = null, detalles = [] } = {}) {
  return {
    release: vi.fn(),
    query: vi.fn(async (sql, params) => {
      if (sql.includes('FROM producto WHERE codigo')) {
        const p = productos[params[0]];
        return { rows: p ? [p] : [] };
      }
      if (sql.includes('INSERT INTO pedido (')) return { rows: [{ id: 99 }] };
      if (sql.includes('SELECT estado FROM pedido')) {
        return { rows: estadoPedido ? [{ estado: estadoPedido }] : [] };
      }
      if (sql.includes('SELECT producto_id, cantidad FROM detalle_pedido')) {
        return { rows: detalles };
      }
      if (sql.includes('UPDATE pedido')) return { rows: [{ id: 1 }], rowCount: 1 };
      return { rows: [], rowCount: 0 };
    }),
  };
}

const sqls = (client) => client.query.mock.calls.map((c) => c[0]);
const hizo = (client, texto) => sqls(client).some((s) => s.includes(texto));

const GUITARRA = { id: 1, nombre: 'Guitarra Acústica', precio: 100000, stock: 5 };
const MICRO = { id: 2, nombre: 'Micrófono', precio: 20000, stock: 2 };

describe('pedidoRepository.crear - regla de stock', () => {
  let client;

  beforeEach(() => {
    client = crearClienteFalso({ productos: { GA001: GUITARRA, MIC01: MICRO } });
    pool.connect = vi.fn().mockResolvedValue(client);
  });

  it('con stock suficiente crea el pedido y descuenta el stock', async () => {
    const id = await repo.crear(7, 'Despacho a domicilio', 'Calle 1', [{ codigo: 'GA001', cantidad: 3 }]);

    expect(id).toBe(99);
    expect(client.query).toHaveBeenCalledWith('UPDATE producto SET stock = stock - $1 WHERE id = $2', [3, 1]);
    expect(hizo(client, 'COMMIT')).toBe(true);
    expect(hizo(client, 'ROLLBACK')).toBe(false);
  });

  it('calcula el total con el precio de la base de datos', async () => {
    await repo.crear(7, 'Despacho a domicilio', 'Calle 1', [
      { codigo: 'GA001', cantidad: 2 },
      { codigo: 'MIC01', cantidad: 1 },
    ]);
    const insert = client.query.mock.calls.find((c) => c[0].includes('INSERT INTO pedido ('));
    expect(insert[1][3]).toBe(220000);
  });

  it('permite comprar exactamente el stock disponible', async () => {
    await expect(
      repo.crear(7, 'Despacho a domicilio', 'Calle 1', [{ codigo: 'GA001', cantidad: 5 }])
    ).resolves.toBe(99);
  });

  it('rechaza con 409 si la cantidad supera el stock y no descuenta nada', async () => {
    await expect(
      repo.crear(7, 'Despacho a domicilio', 'Calle 1', [{ codigo: 'GA001', cantidad: 6 }])
    ).rejects.toMatchObject({ status: 409, message: expect.stringContaining('Stock insuficiente') });

    expect(hizo(client, 'ROLLBACK')).toBe(true);
    expect(hizo(client, 'COMMIT')).toBe(false);
    expect(hizo(client, 'INSERT INTO pedido (')).toBe(false);
    expect(hizo(client, 'UPDATE producto')).toBe(false);
  });

  it('el mensaje de 409 indica el stock disponible', async () => {
    await expect(
      repo.crear(7, 'Despacho a domicilio', 'Calle 1', [{ codigo: 'MIC01', cantidad: 10 }])
    ).rejects.toMatchObject({ message: 'Stock insuficiente: Micrófono (disponible: 2)' });
  });

  it('si falta stock en un producto, no se crea el pedido aunque otro sí alcance', async () => {
    await expect(
      repo.crear(7, 'Despacho a domicilio', 'Calle 1', [
        { codigo: 'GA001', cantidad: 1 },
        { codigo: 'MIC01', cantidad: 3 },
      ])
    ).rejects.toMatchObject({ status: 409 });
    expect(hizo(client, 'UPDATE producto')).toBe(false);
  });

  it('rechaza con 404 si el producto no existe', async () => {
    await expect(
      repo.crear(7, 'Despacho a domicilio', 'Calle 1', [{ codigo: 'NOEXISTE', cantidad: 1 }])
    ).rejects.toMatchObject({ status: 404, message: 'El producto NOEXISTE no existe' });
    expect(hizo(client, 'ROLLBACK')).toBe(true);
  });

  it('bloquea la fila del producto (FOR UPDATE) para evitar ventas simultáneas', async () => {
    await repo.crear(7, 'Despacho a domicilio', 'Calle 1', [{ codigo: 'GA001', cantidad: 1 }]);
    expect(hizo(client, 'FOR UPDATE')).toBe(true);
  });

  it('siempre libera la conexión, incluso con error', async () => {
    await expect(
      repo.crear(7, 'Despacho a domicilio', 'Calle 1', [{ codigo: 'GA001', cantidad: 99 }])
    ).rejects.toBeDefined();
    expect(client.release).toHaveBeenCalledTimes(1);
  });
});

describe('pedidoRepository.actualizarEstado - devolución de stock', () => {
  it('cancelar un pedido "En preparación" devuelve el stock', async () => {
    const client = crearClienteFalso({
      estadoPedido: 'En preparación',
      detalles: [{ producto_id: 1, cantidad: 3 }],
    });
    pool.connect = vi.fn().mockResolvedValue(client);

    const ok = await repo.actualizarEstado(10, 'Cancelado', null, 7);

    expect(ok).toBe(true);
    expect(client.query).toHaveBeenCalledWith('UPDATE producto SET stock = stock + $1 WHERE id = $2', [3, 1]);
  });

  it('no permite cancelar un pedido ya despachado y no toca el stock', async () => {
    const client = crearClienteFalso({ estadoPedido: 'Despachado' });
    pool.connect = vi.fn().mockResolvedValue(client);

    const ok = await repo.actualizarEstado(10, 'Cancelado', null, 7);

    expect(ok).toBe(false);
    expect(hizo(client, 'UPDATE producto')).toBe(false);
    expect(hizo(client, 'ROLLBACK')).toBe(true);
  });

  it('un pedido ya cancelado no devuelve el stock dos veces', async () => {
    const client = crearClienteFalso({ estadoPedido: 'Cancelado' });
    pool.connect = vi.fn().mockResolvedValue(client);

    expect(await repo.actualizarEstado(10, 'Cancelado', null, 7)).toBe(false);
    expect(hizo(client, 'UPDATE producto')).toBe(false);
  });
});