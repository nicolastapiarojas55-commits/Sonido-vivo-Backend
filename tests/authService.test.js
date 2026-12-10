import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createRequire } from 'module';
import { almacen, resFalsa, cookie } from './helpers/redisFalso.js'; 

const require = createRequire(import.meta.url);
const bcrypt = require('bcryptjs');
const repo = require('../Repository/usuarioRepository');
const authService = require('../Service/authService');
const { emitirSesion } = require('../Utils/tokens');

const USUARIO = {
  id: 5, nombre: 'Ana', email: 'ana@duoc.cl', tipo: 'Administrador',
  activo: true, password: bcrypt.hashSync('12345', 4),
};

beforeEach(() => {
  almacen.clear();
  vi.clearAllMocks();
  repo.buscarPorEmail = vi.fn();
  repo.buscarPorId = vi.fn();
});

describe('authService.login', () => {
  it('con credenciales correctas devuelve el usuario sin la contraseña', async () => {
    repo.buscarPorEmail.mockResolvedValue(USUARIO);

    const r = await authService.login({ email: 'ana@duoc.cl', password: '12345' });

    expect(r.mensaje).toContain('Bienvenido Ana');
    expect(r.usuario).toEqual({ id: 5, nombre: 'Ana', email: 'ana@duoc.cl', tipo: 'Administrador' });
    expect(JSON.stringify(r)).not.toContain('password');
  });

  it('rechaza con 401 una contraseña incorrecta', async () => {
    repo.buscarPorEmail.mockResolvedValue(USUARIO);
    await expect(authService.login({ email: 'ana@duoc.cl', password: 'mala' }))
      .rejects.toMatchObject({ status: 401, mensaje: 'Credenciales incorrectas' });
  });

  it('rechaza con 401 un correo que no existe, con el mismo mensaje', async () => {
    repo.buscarPorEmail.mockResolvedValue(null);
    await expect(authService.login({ email: 'nadie@duoc.cl', password: '12345' }))
      .rejects.toMatchObject({ status: 401, mensaje: 'Credenciales incorrectas' });
  });

  it('rechaza con 401 a un usuario desactivado aunque la contraseña sea correcta', async () => {
    repo.buscarPorEmail.mockResolvedValue({ ...USUARIO, activo: false });
    await expect(authService.login({ email: 'ana@duoc.cl', password: '12345' }))
      .rejects.toMatchObject({ status: 401 });
  });
});

describe('authService.obtenerUsuarioActual', () => {
  it('rechaza con 401 a un usuario inactivo', async () => {
    repo.buscarPorId.mockResolvedValue({ ...USUARIO, activo: false });
    await expect(authService.obtenerUsuarioActual(5)).rejects.toMatchObject({ status: 401 });
  });
});

describe('authService.refrescarSesion', () => {
  it('sin token devuelve 401', async () => {
    await expect(authService.refrescarSesion(undefined, resFalsa()))
      .rejects.toMatchObject({ status: 401, mensaje: 'Refresh token no proporcionado' });
  });

  it('con un token inválido devuelve 401', async () => {
    await expect(authService.refrescarSesion('token.falso.123', resFalsa()))
      .rejects.toMatchObject({ status: 401, mensaje: 'Refresh token inválido o expirado' });
  });

  it('rota el token: borra el anterior y emite uno nuevo', async () => {
    const inicial = resFalsa();
    await emitirSesion(inicial, USUARIO);
    const refresh = cookie(inicial, 'refresh_token');
    repo.buscarPorId.mockResolvedValue(USUARIO);

    const nueva = resFalsa();
    await authService.refrescarSesion(refresh, nueva);

    expect(nueva.cookie).toHaveBeenCalledWith('access_token', expect.any(String), expect.any(Object));
    expect(nueva.cookie).toHaveBeenCalledWith('refresh_token', expect.any(String), expect.any(Object));
    expect(cookie(nueva, 'refresh_token')).not.toBe(refresh);
  });

  it('un refresh token reutilizado devuelve 401 y revoca todas las sesiones', async () => {
    const inicial = resFalsa();
    await emitirSesion(inicial, USUARIO);
    const refresh = cookie(inicial, 'refresh_token');
    repo.buscarPorId.mockResolvedValue(USUARIO);

    await authService.refrescarSesion(refresh, resFalsa()); 
    await expect(authService.refrescarSesion(refresh, resFalsa())) 
      .rejects.toMatchObject({ status: 401, mensaje: 'Sesión revocada o token reutilizado' });

    expect([...almacen.keys()].filter((k) => k.startsWith('refresh:5:'))).toHaveLength(0);
  });

  it('no refresca la sesión de un usuario desactivado después del login', async () => {
    const inicial = resFalsa();
    await emitirSesion(inicial, USUARIO);
    repo.buscarPorId.mockResolvedValue({ ...USUARIO, activo: false });

    await expect(authService.refrescarSesion(cookie(inicial, 'refresh_token'), resFalsa()))
      .rejects.toMatchObject({ status: 401, mensaje: 'Usuario inactivo o no encontrado' });
  });
});