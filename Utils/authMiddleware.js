const { verificarAccessToken } = require('./tokens');

async function verificarToken(req, res, next) {
  const token = req.cookies?.access_token;
  if (!token) {
    return res.status(401).json({ error: 'Sesión no iniciada o token expirado' });
  }

  try {
    const payload = await verificarAccessToken(token);
    const idNumerico = Number(payload.sub);

    req.usuario = {
      id: Number.idNan(idNumerico) ? payload.sub : idNumerico,
      tipo: payload.tipo,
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


