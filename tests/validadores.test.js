import { describe, it, expect } from 'vitest';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const { validarYAgrupar } = require('../Utils/validadores');
const { ENTREGAS } = require('../constants/pedido.constants');

describe('validadores.validarYAgrupar - cantidades del pedido', () => {
  const entrega = ENTREGAS[1]; 

  it('suma las cantidades de un mismo código repetido', () => {
    const r = validarYAgrupar({
      tipoEntrega: entrega,
      items: [{ codigo: 'GA001', cantidad: 2 }, { codigo: 'GA001', cantidad: 3 }],
    });
    expect(r.items).toEqual([{ codigo: 'GA001', cantidad: 5 }]);
  });

  it.each([0, -1, 1.5, '2'])('rechaza la cantidad %s con 400', (cantidad) => {
    expect(() =>
      validarYAgrupar({ tipoEntrega: entrega, items: [{ codigo: 'GA001', cantidad }] })
    ).toThrow(expect.objectContaining({ status: 400 }));
  });

  it('rechaza un pedido sin productos con 400', () => {
    expect(() => validarYAgrupar({ tipoEntrega: entrega, items: [] })).toThrow(
      expect.objectContaining({ status: 400 })
    );
  });

  it('rechaza una forma de entrega inválida con 400', () => {
    expect(() =>
      validarYAgrupar({ tipoEntrega: 'Teletransporte', items: [{ codigo: 'GA001', cantidad: 1 }] })
    ).toThrow(expect.objectContaining({ status: 400 }));
  });
});