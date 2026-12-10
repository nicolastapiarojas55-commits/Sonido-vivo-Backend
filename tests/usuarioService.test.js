import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createRequire } from 'module';
import { almacen } from './helpers/redisFalso.js'; 

const require = createRequire(import.meta.url);
const bcrypt = require('bcryptjs');
const repo = require('../Repository/usuarioRepository');
const service = require('../Service/usuarioService');

const ADMIN = { id: 1, tipo: 'Administrador' };
const CLIENTE = { id: 2, tipo: 'Cliente' };
const usuario = (extra = {}) => ({
  id: 2, nombre: 'Ana', apellidos: 'Pérez', email: 'ana@duoc.cl',
  tipo: 'Cliente', activo: true, fecha_nacimiento: '1999-05-20', ...extra,
});

beforeEach(() => {
  almacen.clear();
  vi.clearAllMocks();
  Object.assign(repo, {
    listar: vi.fn(), buscarPorId: vi.fn(), buscarPorEmail: vi.fn(), buscarPorRun: vi.fn(),
    actualizar: vi.fn(), desactivar: vi.fn(), activar: vi.fn(), crear: vi.fn(),
    buscarPerfil: vi.fn(), actualizarPerfil: vi.fn(), obtenerHash: vi.fn(), actualizarPassword: vi.fn(),
  });
});

describe('usuarioService.obtener', () => {
  it('un id que no es número devuelve 400', async () => {
    await expect(service.obtener('abc', ADMIN)).rejects.toMatchObject({ status: 400, mensaje: 'Id inválido' });
  });

  it('un Cliente no puede ver a otro usuario (403)', async () => {
    await expect(service.obtener(3, CLIENTE)).rejects.toMatchObject({ status: 403 });
    expect(repo.buscarPorId).not.toHaveBeenCalled();
  });

  it('un Cliente puede ver su propio usuario', async () => {
    repo.buscarPorId.mockResolvedValue(usuario());
    await expect(service.obtener(2, CLIENTE)).resolves.toMatchObject({ id: 2 });
  });

  it('el Administrador puede ver a cualquiera, y un usuario inexistente da 404', async () => {
    repo.buscarPorId.mockResolvedValue(null);
    await expect(service.obtener(9, ADMIN)).rejects.toMatchObject({ status: 404 });
  });
});

describe('usuarioService.actualizar', () => {
  it('un Cliente no puede cambiar su propio rol (403)', async () => {
    repo.buscarPorId.mockResolvedValue(usuario());
    await expect(service.actualizar(2, { tipo: 'Administrador' }, CLIENTE))
      .rejects.toMatchObject({ status: 403 });
    expect(repo.actualizar).not.toHaveBeenCalled();
  });

  it('el Administrador sí puede cambiar el rol', async () => {
    repo.buscarPorId.mockResolvedValue(usuario());
    repo.actualizar.mockResolvedValue({});
    await service.actualizar(2, { tipo: 'Vendedor' }, ADMIN);
    expect(repo.actualizar).toHaveBeenCalledWith(2, expect.objectContaining({ tipo: 'Vendedor' }));
  });

  it('un correo ya usado por otro usuario devuelve 409', async () => {
    repo.buscarPorId.mockResolvedValue(usuario());
    repo.buscarPorEmail.mockResolvedValue({ id: 5 });
    await expect(service.actualizar(2, { email: 'otro@duoc.cl' }, ADMIN))
      .rejects.toMatchObject({ status: 409 });
  });

  it('si el correo no cambia, no consulta duplicados', async () => {
    repo.buscarPorId.mockResolvedValue(usuario());
    repo.actualizar.mockResolvedValue({});
    await service.actualizar(2, { email: 'ana@duoc.cl' }, ADMIN);
    expect(repo.buscarPorEmail).not.toHaveBeenCalled();
  });

  it('los campos no enviados conservan su valor actual', async () => {
    repo.buscarPorId.mockResolvedValue(usuario());
    repo.actualizar.mockResolvedValue({});
    await service.actualizar(2, { nombre: 'Ana María' }, ADMIN);
    expect(repo.actualizar).toHaveBeenCalledWith(2, expect.objectContaining({
      nombre: 'Ana María', apellidos: 'Pérez', email: 'ana@duoc.cl', tipo: 'Cliente',
    }));
  });

  it('un error de unicidad de PostgreSQL (23505) se traduce a 409', async () => {
    repo.buscarPorId.mockResolvedValue(usuario());
    repo.actualizar.mockRejectedValue({ code: '23505' });
    await expect(service.actualizar(2, { nombre: 'X' }, ADMIN)).rejects.toMatchObject({ status: 409 });
  });

  it('un usuario inexistente devuelve 404', async () => {
    repo.buscarPorId.mockResolvedValue(null);
    await expect(service.actualizar(2, {}, ADMIN)).rejects.toMatchObject({ status: 404 });
  });
});

describe('usuarioService.eliminar (desactivar)', () => {
  it('no permite desactivar la propia cuenta (409)', async () => {
    await expect(service.eliminar(1, ADMIN)).rejects.toMatchObject({ status: 409 });
    expect(repo.desactivar).not.toHaveBeenCalled();
  });

  it('un usuario inexistente devuelve 404', async () => {
    repo.desactivar.mockResolvedValue(false);
    await expect(service.eliminar(9, ADMIN)).rejects.toMatchObject({ status: 404 });
  });

  it('al desactivar, se cierran todas las sesiones del usuario', async () => {
    repo.desactivar.mockResolvedValue(true);
    almacen.set('refresh:9:aaa', '1');
    almacen.set('refresh:9:bbb', '1');
    almacen.set('refresh:4:ccc', '1');

    await service.eliminar(9, ADMIN);

    expect([...almacen.keys()]).toEqual(['refresh:4:ccc']);
  });
});

describe('usuarioService.crearUsuario', () => {
  const datos = { run: '12345678K', nombre: 'Luis', email: 'luis@duoc.cl', password: 'Clave1234' };

  it('un correo repetido devuelve 409', async () => {
    repo.buscarPorEmail.mockResolvedValue({ id: 1 });
    await expect(service.crearUsuario(datos, 'Cliente')).rejects.toMatchObject({ status: 409, mensaje: 'El correo ya está registrado' });
    expect(repo.crear).not.toHaveBeenCalled();
  });

  it('un RUN repetido devuelve 409', async () => {
    repo.buscarPorEmail.mockResolvedValue(null);
    repo.buscarPorRun.mockResolvedValue({ id: 1 });
    await expect(service.crearUsuario(datos, 'Cliente')).rejects.toMatchObject({ status: 409, mensaje: 'El RUN ya está registrado' });
  });

  it('guarda la contraseña con hash (nunca en texto plano) y el rol indicado', async () => {
    repo.buscarPorEmail.mockResolvedValue(null);
    repo.buscarPorRun.mockResolvedValue(null);
    repo.crear.mockResolvedValue({ id: 10 });

    await service.crearUsuario(datos, 'Vendedor');

    const guardado = repo.crear.mock.calls[0][0];
    expect(guardado.password).not.toBe('Clave1234');
    expect(await bcrypt.compare('Clave1234', guardado.password)).toBe(true);
    expect(guardado.tipo).toBe('Vendedor');
  });

  it('un error de unicidad de PostgreSQL (23505) se traduce a 409', async () => {
    repo.buscarPorEmail.mockResolvedValue(null);
    repo.buscarPorRun.mockResolvedValue(null);
    repo.crear.mockRejectedValue({ code: '23505' });
    await expect(service.crearUsuario(datos, 'Cliente')).rejects.toMatchObject({ status: 409 });
  });

  it('crear usa el tipo que viene en la entrada', async () => {
    repo.buscarPorEmail.mockResolvedValue(null);
    repo.buscarPorRun.mockResolvedValue(null);
    repo.crear.mockResolvedValue({ id: 11 });
    await service.crear({ ...datos, tipo: 'Administrador' });
    expect(repo.crear.mock.calls[0][0].tipo).toBe('Administrador');
  });
});

describe('usuarioService.activar', () => {
  it('un usuario inexistente devuelve 404', async () => {
    repo.buscarPorId.mockResolvedValue(null);
    await expect(service.activar(9)).rejects.toMatchObject({ status: 404 });
  });

  it('un usuario que ya está activo devuelve 409', async () => {
    repo.buscarPorId.mockResolvedValue(usuario({ activo: true }));
    await expect(service.activar(2)).rejects.toMatchObject({ status: 409, mensaje: 'El usuario ya está activo' });
    expect(repo.activar).not.toHaveBeenCalled();
  });

  it('reactiva a un usuario desactivado', async () => {
    repo.buscarPorId.mockResolvedValue(usuario({ activo: false }));
    await service.activar(2);
    expect(repo.activar).toHaveBeenCalledWith(2);
  });
});

describe('usuarioService - perfil', () => {
  it('obtenerPerfil de un usuario inexistente devuelve 404', async () => {
    repo.buscarPerfil.mockResolvedValue(null);
    await expect(service.obtenerPerfil(9)).rejects.toMatchObject({ status: 404 });
  });

  it('actualizarPerfil con el correo de otro usuario devuelve 409', async () => {
    repo.buscarPorId.mockResolvedValue(usuario());
    repo.buscarPorEmail.mockResolvedValue({ id: 77 });
    await expect(service.actualizarPerfil(2, { email: 'otro@duoc.cl' })).rejects.toMatchObject({ status: 409 });
  });

  it('actualizarPerfil conserva el rol actual (no se puede cambiar desde el perfil)', async () => {
    repo.buscarPorId.mockResolvedValue(usuario({ tipo: 'Cliente' }));
    repo.actualizarPerfil.mockResolvedValue({});
    await service.actualizarPerfil(2, { email: 'ana@duoc.cl', tipo: 'Administrador' });
    expect(repo.actualizarPerfil).toHaveBeenCalledWith(2, 'Cliente', expect.any(Object));
  });
});

describe('usuarioService.cambiarPassword', () => {
  const hashActual = bcrypt.hashSync('Vieja123', 4);

  it('un usuario inexistente devuelve 404', async () => {
    repo.obtenerHash.mockResolvedValue(null);
    await expect(service.cambiarPassword(2, 'x', 'y')).rejects.toMatchObject({ status: 404 });
  });

  it('una contraseña actual incorrecta devuelve 400', async () => {
    repo.obtenerHash.mockResolvedValue(hashActual);
    await expect(service.cambiarPassword(2, 'Mala', 'Nueva123'))
      .rejects.toMatchObject({ status: 400, mensaje: 'La contraseña actual no es correcta' });
    expect(repo.actualizarPassword).not.toHaveBeenCalled();
  });

  it('la nueva contraseña no puede ser igual a la actual (400)', async () => {
    repo.obtenerHash.mockResolvedValue(hashActual);
    await expect(service.cambiarPassword(2, 'Vieja123', 'Vieja123')).rejects.toMatchObject({ status: 400 });
  });

  it('guarda el hash de la nueva contraseña y cierra las sesiones abiertas', async () => {
    repo.obtenerHash.mockResolvedValue(hashActual);
    almacen.set('refresh:2:aaa', '1');

    await service.cambiarPassword(2, 'Vieja123', 'Nueva123');

    const nuevoHash = repo.actualizarPassword.mock.calls[0][1];
    expect(nuevoHash).not.toBe('Nueva123');
    expect(await bcrypt.compare('Nueva123', nuevoHash)).toBe(true);
    expect(almacen.size).toBe(0);
  });
});