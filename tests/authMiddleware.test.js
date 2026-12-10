import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createRequire } from 'module';
import { almacen, resFalsa, cookie } from './helpers/redisFalso.js'; 

const require = createRequire(import.meta.url);
const { emitirSesion } = require('../Utils/tokens');
const { verificarToken, soloRol } = require('../Utils/authMiddleware');

const USUARIO = { id: 5, nombre: 'Ana', email: 'ana@duoc.cl', tipo: 'Administrador', activo: true };

beforeEach(() => {
  almacen.clear();
  vi.clearAllMocks();
});

describe('authMiddleware.verificarToken', () => {
  afterEach(() => vi.useRealTimers());

  it('sin cookie responde 401 y no llama a next', async () => {
    const res = resFalsa(); const next = vi.fn();
    await verificarToken({ cookies: {} }, res, next);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  it('con un token basura responde 401', async () => {
    const res = resFalsa(); const next = vi.fn();
    await verificarToken({ cookies: { access_token: 'basura' } }, res, next);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  it('con un token válido deja pasar y carga id y rol', async () => {
    const login = resFalsa();
    await emitirSesion(login, USUARIO);
    const req = { cookies: { access_token: cookie(login, 'access_token') } };
    const next = vi.fn();

    await verificarToken(req, resFalsa(), next);

    expect(next).toHaveBeenCalledOnce();
    expect(req.usuario).toEqual({ id: 5, tipo: 'Administrador' });
  });

  it('un refresh token no sirve como access token', async () => {
    const login = resFalsa();
    await emitirSesion(login, USUARIO);
    const res = resFalsa(); const next = vi.fn();

    await verificarToken({ cookies: { access_token: cookie(login, 'refresh_token') } }, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  it('un token vencido (más de 15 minutos) responde 401', async () => {
    const login = resFalsa();
    await emitirSesion(login, USUARIO);
    const token = cookie(login, 'access_token');

    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(Date.now() + 16 * 60 * 1000);

    const res = resFalsa(); const next = vi.fn();
    await verificarToken({ cookies: { access_token: token } }, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });
});

describe('authMiddleware.soloRol', () => {
  it('un Cliente en una ruta de Administrador recibe 403', () => {
    const res = resFalsa(); const next = vi.fn();
    soloRol('Administrador')({ usuario: { tipo: 'Cliente' } }, res, next);
    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });

  it('un Administrador pasa', () => {
    const next = vi.fn();
    soloRol('Administrador')({ usuario: { tipo: 'Administrador' } }, resFalsa(), next);
    expect(next).toHaveBeenCalledOnce();
  });

  it('un Vendedor pasa en una ruta de Administrador y Vendedor', () => {
    const next = vi.fn();
    soloRol('Administrador', 'Vendedor')({ usuario: { tipo: 'Vendedor' } }, resFalsa(), next);
    expect(next).toHaveBeenCalledOnce();
  });

  it('sin usuario en la petición recibe 403', () => {
    const res = resFalsa();
    soloRol('Administrador')({}, res, vi.fn());
    expect(res.status).toHaveBeenCalledWith(403);
  });
});