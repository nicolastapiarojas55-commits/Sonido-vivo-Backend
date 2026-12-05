require('dotenv').config();
const pedidoRoutes = require('./Routes/pedidoRoutes');
const express = require('express');
const cors = require('cors');
const authRoutes = require('./Routes/authRoutes');
const usuarioRoutes = require('./Routes/usuarioRoutes');
const productoRoutes = require('./Routes/productoRoutes');
const catalogoRoutes = require('./Routes/catalogoRoutes');
const ubicacionRoutes = require('./Routes/ubicacionRoutes');
const { inicializarBaseDeDatos } = require('./Database/initDB');
const swaggerUi = require('swagger-ui-express');
const swaggerDoc = require('./Docs/swagger');
const reporteRoutes = require('./Routes/reporteRoutes');
const puntoRetiroRoutes = require('./Routes/puntoRetiroRoutes');
const { conectarRedis } = require('./config/redis');
const cookieParser = require('cookie-parser');
const app = express();
app.set('trust proxy', 1);

const origenes = (process.env.FRONTEND_URL || 'http://localhost:5173')
    .split(',')
    .map((origen) => origen.trim())
    .filter(Boolean);

app.use(cors({
    origin: origenes,
    credentials: true
}));
app.use(express.json());

app.use(cookieParser());

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/usuarios', usuarioRoutes);
app.use('/api/v1/productos', productoRoutes);
app.use('/api/v1/catalogo', catalogoRoutes);
app.use('/api/v1/ubicaciones', ubicacionRoutes);
app.use('/api/v1/pedidos', pedidoRoutes);
app.use('/api/v1/reportes', reporteRoutes);
app.use('/api/v1/puntos-retiro', puntoRetiroRoutes);
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDoc));
app.use((req, res) => res.status(404).json({ error: 'Ruta no encontrada' }));
app.use((err, req, res, next) => {
    const status = err.status || 500;
    res.status(status).json({ error: err.message || 'Error interno del servidor' });
});

const PORT = process.env.PORT || 3000;

async function arrancarServidor() {
    try {
        await inicializarBaseDeDatos();
        await conectarRedis()
        app.listen(PORT, '0.0.0.0', () => {
            console.log(`
    ılılı   ııl ılıllll  ıılılllı  lılılllıılı     lıllllıı     lıllı
         ████  ███  █   █ ███ ████   ███     █   █ ███ █   █  ███    
        █ ░░░░█ ░░█ ██  █░ █░░█░░░█ █ ░░█    █░  █░ █░░█░  █░█ ░░█   
         ███░░█░ ░█░█░█ █░░█░░█░░░█░█░ ░█░   █░░ █░░█░░█░░ █░█░ ░█░  
          ░░█ █░░ █░█░░██░░█░░█░░ █░█░░ █░░   █░█ ░░█░░ █░█ ░█░░ █░░ 
        ████░░ ███ ░█░░ █░███░████ ░░███ ░░    █ ░ ███░  █ ░ ░███ ░░ 
         ░░░░ ░ ░░░ ░░░  ░░░░░ ░░░░ ░ ░░░ ░     ░ ░ ░░░   ░ ░  ░░░ ░ 
          ░░░░   ░░░  ░   ░ ░░░ ░░░░   ░░░       ░   ░░░   ░    ░░░  
    ılılı   ııl ılıllll  ıılılllı  lılılllıılı     lıllllıı     lıllı

  🎧 ¡Bienvenido a la tienda oficial de Sonido Vivo! 🎧
  ======================================================
  Local (Interno) : http://localhost:${PORT}
  Red (Externo)   : http://[IP-PUBLICA-DE-EC2]:${PORT}
  Entorno        : Desarrollo
  Base de Datos  : [ OK ] Online y Sincronizada
  Versión Node   : ${process.version}
  Arranque       : ${new Date().toLocaleString('es-CL', { timeZone: 'America/Santiago' })}
  ======================================================
            `);
        });
    } catch (error) {
        console.error('El servidor no pudo arrancar debido a un error:', error);
        process.exit(1);
    }
}

arrancarServidor();