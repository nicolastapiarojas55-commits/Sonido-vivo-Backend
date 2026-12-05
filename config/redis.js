const { createClient } = require('redis');

const redisClient = createClient({
  url: process.env.REDIS_URL || 'redis://127.0.0.1:6379'
});

redisClient.on('error', (err) => {
  console.error('Error de conexión con Redis:', err.message);
});

async function conectarRedis() {
  if (!redisClient.isOpen) {
    await redisClient.connect();
    console.log('Redis conectado');
  }
}

module.exports = { redisClient, conectarRedis };