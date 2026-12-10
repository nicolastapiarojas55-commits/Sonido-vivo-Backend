import { vi } from 'vitest';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);

process.env.JWT_ACCESS_SECRET = 'a'.repeat(40);
process.env.JWT_REFRESH_SECRET = 'b'.repeat(40);

export const almacen = new Map();
export const redisFalso = {
  set: vi.fn(async (clave, valor) => { almacen.set(clave, valor); }),
  get: vi.fn(async (clave) => almacen.get(clave) ?? null),
  del: vi.fn(async (claves) => {
    [].concat(claves).forEach((c) => almacen.delete(c));
  }),
  keys: vi.fn(async (patron) => {
    const prefijo = patron.replace('*', '');
    return [...almacen.keys()].filter((k) => k.startsWith(prefijo));
  }),
};

const rutaRedis = require.resolve('../../config/redis');
require.cache[rutaRedis] = {
  id: rutaRedis, filename: rutaRedis, loaded: true, exports: { redisClient: redisFalso },
};

export function resFalsa() {
  return {
    cookie: vi.fn(), clearCookie: vi.fn(),
    status: vi.fn().mockReturnThis(), json: vi.fn(),
  };
}

export const cookie = (res, nombre) => res.cookie.mock.calls.find((c) => c[0] === nombre)[1];