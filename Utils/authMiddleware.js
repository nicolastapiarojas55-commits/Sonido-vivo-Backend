const { verificarAccessToken } = require('./tokens');

async function verificarToken(req, res, next) {
  const token = req.cookies?.access_token;
  if (!token) {
    return res.status(401).json({ error: 'Sesión no iniciada o token expirado' });
  }

  try {
    const payload = await verificarAccessToken(token);
    const idNormalizado = Number.isNaN(Number(payload.sub))
      ? payload.sub
      : Number(payload.sub);

    req.usuario = {
      id: idNormalizado,
      tipo: payload.tipo,
      correo: payload.correo
    };
    next();
  } catch {
    return res.status(401).json({ error: 'Token inválido o expirado' });
  }
}

function soloRol(...rolesPermitidos) {
  return (req, res, next) => {
    if (!req.usuario || !rolesPermitidos.includes(req.usuario.tipo)) {
      return res.status(403).json({ error: 'No tienes permiso para esta acción' });
    }
    next();
  };
}

module.exports = { verificarToken, soloRol };


