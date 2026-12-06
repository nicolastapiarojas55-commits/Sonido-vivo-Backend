const error = (descripcion) => ({
  description: descripcion,
  content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } }
});

const seguridad = [{ cookieAuth: [] }];

const parametroId = {
  name: 'id',
  in: 'path',
  required: true,
  schema: { type: 'integer' },
  example: 2
};

module.exports = {
  openapi: '3.0.3',
  info: {
    title: 'API Sonido Vivo',
    version: '2.0.0',
    description:
      'API REST de Tienda Sonido Vivo. Autenticación con cookies HttpOnly (Access + Refresh Token rotativo en Redis), usuarios, perfil, productos, catálogo, ubicaciones, puntos de retiro, pedidos y reportes.'
  },
  servers: [{ url: '/', description: 'Servidor actual' }],
  components: {
    securitySchemes: {
      cookieAuth: {
        type: 'apiKey',
        in: 'cookie',
        name: 'access_token',
        description: 'Cookie HttpOnly emitida automáticamente por POST /api/v1/auth/login o /registro'
      }
    },
    schemas: {
      Error: {
        type: 'object',
        properties: { error: { type: 'string', example: 'Credenciales incorrectas' } }
      },
      Usuario: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 2 },
          run: { type: 'string', example: '12345678K' },
          nombre: { type: 'string', example: 'Ana' },
          apellidos: { type: 'string', example: 'Pérez' },
          email: { type: 'string', example: 'ana@duoc.cl' },
          tipo: { type: 'string', enum: ['Administrador', 'Vendedor', 'Cliente'] },
          fecha_nacimiento: { type: 'string', format: 'date', nullable: true },
          activo: { type: 'boolean', example: true }
        }
      },
      PerfilUsuario: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 2 },
          run: { type: 'string', example: '12345678K' },
          nombre: { type: 'string', example: 'Ana' },
          apellidos: { type: 'string', example: 'Pérez' },
          email: { type: 'string', example: 'ana@duoc.cl' },
          tipo: { type: 'string', enum: ['Administrador', 'Vendedor', 'Cliente'] },
          fecha_nacimiento: { type: 'string', format: 'date', nullable: true },
          direccion: { type: 'string', nullable: true, example: 'Av. Libertad 123' },
          telefono: { type: 'string', nullable: true, example: '912345678' },
          comuna_id: { type: 'integer', nullable: true, example: 15 }
        }
      },
      Login: {
        type: 'object',
        required: ['email', 'password'],
        properties: {
          email: { type: 'string', example: 'admin@duoc.cl' },
          password: { type: 'string', example: '12345' }
        }
      },
      Registro: {
        type: 'object',
        required: ['run', 'nombre', 'apellidos', 'email', 'password'],
        properties: {
          run: { type: 'string', example: '12345678K' },
          nombre: { type: 'string', example: 'Ana' },
          apellidos: { type: 'string', example: 'Pérez' },
          email: { type: 'string', example: 'ana@duoc.cl' },
          password: { type: 'string', example: 'Clave1234', description: '4 a 64 caracteres' },
          fechaNacimiento: { type: 'string', format: 'date', example: '1999-05-20' },
          direccion: { type: 'string', example: 'Calle 1' },
          telefono: { type: 'string', example: '912345678' },
          comunaId: { type: 'integer', nullable: true }
        }
      },
      ActualizarUsuario: {
        type: 'object',
        properties: {
          nombre: { type: 'string', example: 'Ana María' },
          apellidos: { type: 'string' },
          email: { type: 'string', example: 'ana2@duoc.cl' },
          fechaNacimiento: { type: 'string', format: 'date' },
          tipo: {
            type: 'string',
            enum: ['Administrador', 'Vendedor', 'Cliente'],
            description: 'Solo el Administrador puede cambiarlo'
          }
        }
      },
      ActualizarPerfil: {
        type: 'object',
        required: ['nombre', 'apellidos', 'email'],
        properties: {
          nombre: { type: 'string', example: 'Ana María' },
          apellidos: { type: 'string', example: 'Pérez' },
          email: { type: 'string', example: 'ana@duoc.cl' },
          fechaNacimiento: { type: 'string', format: 'date', nullable: true },
          direccion: { type: 'string', nullable: true, example: 'Av. Libertad 123' },
          telefono: { type: 'string', nullable: true, example: '912345678' },
          comunaId: { type: 'integer', nullable: true, example: 15 }
        }
      },
      CambiarPassword: {
        type: 'object',
        required: ['passwordActual', 'passwordNueva'],
        properties: {
          passwordActual: { type: 'string', example: 'Clave1234' },
          passwordNueva: { type: 'string', example: 'NuevaClave567', description: '4 a 64 caracteres' }
        }
      },
      CrearUsuario: {
        type: 'object',
        required: ['run', 'nombre', 'apellidos', 'email', 'password', 'tipo'],
        properties: {
          run: { type: 'string', example: '12341234K' },
          nombre: { type: 'string', example: 'Luis' },
          apellidos: { type: 'string', example: 'Soto' },
          email: { type: 'string', example: 'luis@duoc.cl' },
          password: { type: 'string', example: 'Clave1234', description: '4 a 64 caracteres' },
          tipo: { type: 'string', enum: ['Administrador', 'Vendedor', 'Cliente'] },
          fechaNacimiento: { type: 'string', format: 'date' }
        }
      },
      Producto: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 },
          codigo: { type: 'string', example: 'AUD-001' },
          categoria: { type: 'string', example: 'Audífonos' },
          nombre: { type: 'string', example: 'Audífonos inalámbricos' },
          descripcion: { type: 'string', example: 'Audífonos Bluetooth' },
          precio: { type: 'number', example: 49990 },
          stock: { type: 'integer', example: 10 },
          marcaId: { type: 'integer', example: 1 },
          marca: { type: 'string', example: 'Sony' },
          modeloId: { type: 'integer', example: 1 },
          modelo: { type: 'string', example: 'WH-1000XM5' }
        }
      },
      CrearProducto: {
        type: 'object',
        required: ['codigo', 'categoria', 'nombre', 'descripcion', 'precio', 'stock', 'marcaId', 'modeloId'],
        properties: {
          codigo: { type: 'string', example: 'AUD-001' },
          categoria: { type: 'string', example: 'Audífonos' },
          nombre: { type: 'string', example: 'Audífonos inalámbricos' },
          descripcion: { type: 'string', example: 'Audífonos Bluetooth' },
          precio: { type: 'number', example: 49990 },
          stock: { type: 'integer', example: 10 },
          marcaId: { type: 'integer', example: 1 },
          modeloId: { type: 'integer', example: 1 }
        }
      },
      ActualizarStock: {
        type: 'object',
        required: ['stock'],
        properties: { stock: { type: 'integer', example: 15, minimum: 0, maximum: 1000000 } }
      },
      Pedido: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 },
          numero: { type: 'string', example: 'PED-0001' },
          usuarioId: { type: 'integer', example: 2 },
          clienteNombre: { type: 'string', example: 'Ana Pérez' },
          fecha: { type: 'string', format: 'date-time' },
          estado: { type: 'string', example: 'En preparación' },
          tipoEntrega: { type: 'string', enum: ['Despacho a domicilio', 'Retiro en tienda'] },
          direccion: { type: 'string', nullable: true, example: 'Calle 1' },
          total: { type: 'number', example: 99980 },
          items: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                codigo: { type: 'string', example: 'AUD-001' },
                nombre: { type: 'string', example: 'Audífonos inalámbricos' },
                cantidad: { type: 'integer', example: 2 },
                precio: { type: 'number', example: 49990 }
              }
            }
          }
        }
      },
      CrearPedido: {
        type: 'object',
        required: ['tipoEntrega', 'items'],
        properties: {
          tipoEntrega: { type: 'string', enum: ['Despacho a domicilio', 'Retiro en tienda'] },
          direccion: {
            type: 'string',
            example: 'Calle 1',
            description: 'Obligatoria para despacho a domicilio (máximo 100 caracteres)'
          },
          items: {
            type: 'array',
            minItems: 1,
            items: {
              type: 'object',
              required: ['codigo', 'cantidad'],
              properties: {
                codigo: { type: 'string', example: 'AUD-001' },
                cantidad: { type: 'integer', minimum: 1, example: 2 }
              }
            }
          }
        }
      },
      CambiarEstadoPedido: {
        type: 'object',
        required: ['estado'],
        properties: { estado: { type: 'string', enum: ['En preparación', 'Despachado', 'Entregado'] } }
      },
      Marca: {
        type: 'object',
        properties: { id: { type: 'integer', example: 1 }, nombre: { type: 'string', example: 'Sony' } }
      },
      Modelo: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 },
          marcaId: { type: 'integer', example: 1 },
          nombre: { type: 'string', example: 'WH-1000XM5' }
        }
      },
      Categoria: {
        type: 'object',
        properties: { nombre: { type: 'string', example: 'Audífonos' } }
      },
      Region: {
        type: 'object',
        properties: { id: { type: 'integer', example: 5 }, nombre: { type: 'string', example: 'Región de Valparaíso' } }
      },
      Comuna: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 51 },
          nombre: { type: 'string', example: 'Viña del Mar' },
          region_id: { type: 'integer', example: 5 }
        }
      },
      PuntoRetiro: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 },
          nombre: { type: 'string', example: 'Casa Matriz Viña del Mar' },
          direccion: { type: 'string', example: 'Av. Valparaíso 540, Viña del Mar' },
          latitud: { type: 'number', example: -33.0245 },
          longitud: { type: 'number', example: -71.5518 },
          horario: { type: 'string', example: 'Lunes a Sábado 10:00 - 19:00' }
        }
      }
    }
  },
  paths: {
    '/api/v1/auth/login': {
      post: {
        tags: ['Autenticación'],
        summary: 'Iniciar sesión',
        description: 'Valida credenciales y establece cookies HttpOnly (access_token de 15m y refresh_token de 7d registrado en Redis).',
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/Login' } } } },
        responses: {
          200: {
            description: 'Sesión iniciada. Devuelve datos seguros del usuario y fija cookies HttpOnly.',
            content: { 'application/json': { schema: { type: 'object', properties: { usuario: { $ref: '#/components/schemas/Usuario' } } } } }
          },
          400: error('Faltan credenciales'),
          401: error('Credenciales incorrectas')
        }
      }
    },
    '/api/v1/auth/registro': {
      post: {
        tags: ['Autenticación'],
        summary: 'Registrar un cliente (el rol Cliente lo asigna el servidor)',
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/Registro' } } } },
        responses: {
          201: { description: 'Usuario registrado y cookies de sesión emitidas' },
          400: error('Datos inválidos o faltantes'),
          409: error('Correo o RUN ya registrado')
        }
      }
    },
    '/api/v1/auth/refresh': {
      post: {
        tags: ['Autenticación'],
        summary: 'Renovar sesión mediante rotación de Refresh Token',
        description: 'Lee la cookie HttpOnly refresh_token, valida su jti en Redis, lo invalida y emite un nuevo par de cookies.',
        responses: {
          200: { description: 'Sesión renovada correctamente' },
          401: error('Refresh token ausente, expirado o revocado')
        }
      }
    },
    '/api/v1/auth/me': {
      get: {
        tags: ['Autenticación'],
        summary: 'Obtener el usuario autenticado actual',
        security: seguridad,
        responses: {
          200: {
            description: 'Datos del usuario con sesión vigente',
            content: { 'application/json': { schema: { type: 'object', properties: { usuario: { $ref: '#/components/schemas/Usuario' } } } } }
          },
          401: error('Sesión no iniciada o token expirado')
        }
      }
    },
    '/api/v1/auth/logout': {
      post: {
        tags: ['Autenticación'],
        summary: 'Cerrar sesión y revocar token en Redis',
        responses: {
          200: { description: 'Sesión cerrada y cookies eliminadas' }
        }
      }
    },
    '/api/v1/usuarios/me': {
      get: {
        tags: ['Perfil'],
        summary: 'Consultar perfil completo del usuario autenticado',
        security: seguridad,
        responses: {
          200: { description: 'Perfil del usuario', content: { 'application/json': { schema: { $ref: '#/components/schemas/PerfilUsuario' } } } },
          401: error('No autenticado')
        }
      },
      put: {
        tags: ['Perfil'],
        summary: 'Actualizar datos personales permitidos del perfil propio',
        security: seguridad,
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/ActualizarPerfil' } } } },
        responses: {
          200: { description: 'Perfil actualizado', content: { 'application/json': { schema: { $ref: '#/components/schemas/PerfilUsuario' } } } },
          400: error('Datos inválidos'),
          401: error('No autenticado'),
          409: error('El correo ya está registrado')
        }
      }
    },
    '/api/v1/usuarios/me/password': {
      patch: {
        tags: ['Perfil'],
        summary: 'Cambiar contraseña propia (revoca sesiones activas en Redis)',
        security: seguridad,
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/CambiarPassword' } } } },
        responses: {
          204: { description: 'Contraseña actualizada' },
          400: error('La contraseña actual es incorrecta o la nueva es inválida'),
          401: error('No autenticado')
        }
      }
    },
    '/api/v1/usuarios': {
      get: {
        tags: ['Usuarios'],
        summary: 'Listar usuarios (solo Administrador)',
        security: seguridad,
        responses: {
          200: {
            description: 'Lista de usuarios',
            content: { 'application/json': { schema: { type: 'array', items: { $ref: '#/components/schemas/Usuario' } } } }
          },
          401: error('Token ausente, inválido o vencido'),
          403: error('Rol insuficiente')
        }
      },
      post: {
        tags: ['Usuarios'],
        summary: 'Crear un usuario con el rol elegido (solo Administrador)',
        security: seguridad,
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/CrearUsuario' } } } },
        responses: {
          201: { description: 'Usuario creado', content: { 'application/json': { schema: { $ref: '#/components/schemas/Usuario' } } } },
          400: error('Datos inválidos o rol inválido'),
          401: error('Token ausente, inválido o vencido'),
          403: error('Rol insuficiente'),
          409: error('Correo o RUN ya registrado')
        }
      }
    },
    '/api/v1/usuarios/{id}': {
      get: {
        tags: ['Usuarios'],
        summary: 'Ver un usuario (el propio, o cualquiera si es Administrador)',
        security: seguridad,
        parameters: [parametroId],
        responses: {
          200: { description: 'Usuario', content: { 'application/json': { schema: { $ref: '#/components/schemas/Usuario' } } } },
          400: error('Id inválido'),
          401: error('Token ausente, inválido o vencido'),
          403: error('Intenta acceder a la cuenta de otra persona'),
          404: error('Usuario no encontrado')
        }
      },
      put: {
        tags: ['Usuarios'],
        summary: 'Modificar un usuario',
        security: seguridad,
        parameters: [parametroId],
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/ActualizarUsuario' } } } },
        responses: {
          200: { description: 'Usuario actualizado' },
          400: error('Datos inválidos'),
          401: error('Token ausente, inválido o vencido'),
          403: error('Cuenta ajena, o cambio de rol sin ser Administrador'),
          404: error('Usuario no encontrado'),
          409: error('El correo ya está registrado')
        }
      },
      delete: {
        tags: ['Usuarios'],
        summary: 'Desactivar un usuario y revocar sus sesiones en Redis (solo Administrador)',
        security: seguridad,
        parameters: [parametroId],
        responses: {
          204: { description: 'Usuario desactivado' },
          401: error('Token ausente, inválido o vencido'),
          403: error('Rol insuficiente'),
          404: error('Usuario no encontrado'),
          409: error('No puedes desactivar tu propia cuenta')
        }
      }
    },
    '/api/v1/usuarios/{id}/activar': {
      patch: {
        tags: ['Usuarios'],
        summary: 'Reactivar un usuario desactivado (solo Administrador)',
        security: seguridad,
        parameters: [parametroId],
        responses: {
          204: { description: 'Usuario activado' },
          401: error('Token ausente, inválido o vencido'),
          403: error('Rol insuficiente'),
          404: error('Usuario no encontrado'),
          409: error('El usuario ya está activo')
        }
      }
    },
    '/api/v1/productos': {
      get: {
        tags: ['Productos'],
        summary: 'Listar productos del catálogo',
        responses: {
          200: {
            description: 'Lista de productos',
            content: { 'application/json': { schema: { type: 'array', items: { $ref: '#/components/schemas/Producto' } } } }
          }
        }
      },
      post: {
        tags: ['Productos'],
        summary: 'Crear un producto (solo Administrador)',
        security: seguridad,
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/CrearProducto' } } } },
        responses: {
          201: { description: 'Producto creado', content: { 'application/json': { schema: { $ref: '#/components/schemas/Producto' } } } },
          400: error('Datos inválidos'),
          401: error('Token ausente, inválido o vencido'),
          403: error('Rol insuficiente'),
          409: error('Ya existe un producto con ese código')
        }
      }
    },
    '/api/v1/productos/{id}': {
      get: {
        tags: ['Productos'],
        summary: 'Ver detalle de un producto',
        parameters: [parametroId],
        responses: {
          200: { description: 'Producto', content: { 'application/json': { schema: { $ref: '#/components/schemas/Producto' } } } },
          400: error('Id inválido'),
          404: error('Producto no encontrado')
        }
      },
      put: {
        tags: ['Productos'],
        summary: 'Actualizar un producto (solo Administrador)',
        security: seguridad,
        parameters: [parametroId],
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/CrearProducto' } } } },
        responses: {
          200: { description: 'Producto actualizado', content: { 'application/json': { schema: { $ref: '#/components/schemas/Producto' } } } },
          400: error('Datos inválidos'),
          401: error('Token ausente, inválido o vencido'),
          403: error('Rol insuficiente'),
          404: error('Producto no encontrado'),
          409: error('Ya existe un producto con ese código')
        }
      },
      delete: {
        tags: ['Productos'],
        summary: 'Eliminar un producto (solo Administrador)',
        security: seguridad,
        parameters: [parametroId],
        responses: {
          204: { description: 'Producto eliminado' },
          400: error('Id inválido'),
          401: error('Token ausente, inválido o vencido'),
          403: error('Rol insuficiente'),
          404: error('Producto no encontrado'),
          409: error('El producto está asociado a pedidos y no se puede eliminar')
        }
      }
    },
    '/api/v1/productos/{id}/stock': {
      patch: {
        tags: ['Productos'],
        summary: 'Actualizar el stock (Administrador o Vendedor)',
        security: seguridad,
        parameters: [parametroId],
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/ActualizarStock' } } } },
        responses: {
          200: { description: 'Stock actualizado', content: { 'application/json': { schema: { $ref: '#/components/schemas/Producto' } } } },
          400: error('Id o stock inválido'),
          401: error('Token ausente, inválido o vencido'),
          403: error('Rol insuficiente'),
          404: error('Producto no encontrado')
        }
      }
    },
    '/api/v1/catalogo/marcas': {
      get: {
        tags: ['Catálogo'],
        summary: 'Listar marcas',
        responses: {
          200: { description: 'Lista de marcas', content: { 'application/json': { schema: { type: 'array', items: { $ref: '#/components/schemas/Marca' } } } } }
        }
      }
    },
    '/api/v1/catalogo/modelos': {
      get: {
        tags: ['Catálogo'],
        summary: 'Listar modelos (filtrable por marcaId)',
        parameters: [{ name: 'marcaId', in: 'query', required: false, schema: { type: 'integer' }, example: 1 }],
        responses: {
          200: { description: 'Lista de modelos', content: { 'application/json': { schema: { type: 'array', items: { $ref: '#/components/schemas/Modelo' } } } } }
        }
      }
    },
    '/api/v1/catalogo/categorias': {
      get: {
        tags: ['Catálogo'],
        summary: 'Listar categorías disponibles',
        responses: {
          200: { description: 'Lista de categorías', content: { 'application/json': { schema: { type: 'array', items: { $ref: '#/components/schemas/Categoria' } } } } }
        }
      }
    },
    '/api/v1/ubicaciones/regiones': {
      get: {
        tags: ['Ubicaciones'],
        summary: 'Listar regiones de Chile',
        responses: {
          200: { description: 'Lista de regiones', content: { 'application/json': { schema: { type: 'array', items: { $ref: '#/components/schemas/Region' } } } } }
        }
      }
    },
    '/api/v1/ubicaciones/comunas': {
      get: {
        tags: ['Ubicaciones'],
        summary: 'Listar comunas',
        responses: {
          200: { description: 'Lista de comunas', content: { 'application/json': { schema: { type: 'array', items: { $ref: '#/components/schemas/Comuna' } } } } }
        }
      }
    },
    '/api/v1/puntos-retiro': {
      get: {
        tags: ['Ubicaciones'],
        summary: 'Listar tienda física y puntos de retiro para el mapa interactivo',
        responses: {
          200: { description: 'Lista de puntos de retiro', content: { 'application/json': { schema: { type: 'array', items: { $ref: '#/components/schemas/PuntoRetiro' } } } } }
        }
      }
    },
    '/api/v1/pedidos': {
      get: {
        tags: ['Pedidos'],
        summary: 'Listar pedidos (Clientes ven los propios; Administrador y Vendedor ven todos)',
        security: seguridad,
        responses: {
          200: { description: 'Lista de pedidos', content: { 'application/json': { schema: { type: 'array', items: { $ref: '#/components/schemas/Pedido' } } } } },
          401: error('Token ausente, inválido o vencido')
        }
      },
      post: {
        tags: ['Pedidos'],
        summary: 'Confirmar pedido y descontar stock en transacción SQL',
        security: seguridad,
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/CrearPedido' } } } },
        responses: {
          201: { description: 'Pedido creado con resumen de operación', content: { 'application/json': { schema: { $ref: '#/components/schemas/Pedido' } } } },
          400: error('Datos del pedido inválidos'),
          401: error('Token ausente, inválido o vencido'),
          404: error('Producto no encontrado'),
          409: error('Stock insuficiente')
        }
      }
    },
    '/api/v1/pedidos/{id}': {
      get: {
        tags: ['Pedidos'],
        summary: 'Ver detalle y comprobante de un pedido (propio, o cualquiera para Admin/Vendedor)',
        security: seguridad,
        parameters: [parametroId],
        responses: {
          200: { description: 'Pedido', content: { 'application/json': { schema: { $ref: '#/components/schemas/Pedido' } } } },
          401: error('Token ausente, inválido o vencido'),
          403: error('No puedes ver pedidos de otra persona'),
          404: error('Pedido no encontrado')
        }
      }
    },
    '/api/v1/pedidos/{id}/estado': {
      patch: {
        tags: ['Pedidos'],
        summary: 'Cambiar el estado de un pedido (Administrador o Vendedor)',
        security: seguridad,
        parameters: [parametroId],
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/CambiarEstadoPedido' } } } },
        responses: {
          200: { description: 'Estado actualizado', content: { 'application/json': { schema: { $ref: '#/components/schemas/Pedido' } } } },
          400: error('Estado inválido'),
          401: error('Token ausente, inválido o vencido'),
          403: error('Rol insuficiente'),
          404: error('Pedido no encontrado')
        }
      }
    },
    '/api/v1/reportes/ventas': {
      get: {
        tags: ['Reportes'],
        summary: 'Resumen de ventas por período (solo Administrador)',
        security: seguridad,
        parameters: [
          { name: 'desde', in: 'query', schema: { type: 'string', format: 'date' }, example: '2026-11-01', description: 'Por defecto, hace 30 días' },
          { name: 'hasta', in: 'query', schema: { type: 'string', format: 'date' }, example: '2026-12-01', description: 'Por defecto, hoy' }
        ],
        responses: {
          200: { description: 'Total vendido, pedidos por estado, ventas por día y productos más vendidos' },
          400: error('Fechas inválidas'),
          401: error('Token ausente, inválido o vencido'),
          403: error('Rol insuficiente')
        }
      }
    },
    '/api/v1/reportes/stock-critico': {
      get: {
        tags: ['Reportes'],
        summary: 'Productos con stock crítico (Administrador y Vendedor)',
        security: seguridad,
        parameters: [
          { name: 'umbral', in: 'query', schema: { type: 'integer' }, example: 5, description: 'Stock máximo para considerar crítico (por defecto 5)' }
        ],
        responses: {
          200: { description: 'Umbral usado y lista de productos con stock menor o igual' },
          400: error('Umbral inválido'),
          401: error('Token ausente, inválido o vencido'),
          403: error('Rol insuficiente')
        }
      }
    },
    '/api/v1/reportes/categorias': {
      get: {
        tags: ['Reportes'],
        summary: 'Cantidad de productos y stock acumulado por categoría (Administrador y Vendedor)',
        security: seguridad,
        responses: {
          200: { description: 'Lista de categorías con su cantidad de productos y stock total' },
          401: error('Token ausente, inválido o vencido'),
          403: error('Rol insuficiente')
        }
      }
    }
  }
};
