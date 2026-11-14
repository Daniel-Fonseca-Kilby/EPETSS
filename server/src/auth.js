import jwt from 'jsonwebtoken';

const DEV_SECRET = 'solo-para-desarrollo-cambiar-en-produccion';
export const JWT_SECRET = process.env.JWT_SECRET || DEV_SECRET;

if (JWT_SECRET === DEV_SECRET) {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Falta JWT_SECRET en el .env de producción');
  }
  console.warn('Aviso: usando JWT_SECRET de desarrollo. Define JWT_SECRET en server/.env');
}

export function signToken(user) {
  return jwt.sign({ sub: user._id.toString() }, JWT_SECRET, { expiresIn: '7d' });
}

// Middleware: exige un token válido y deja el id del usuario en req.userId
export function requireAuth(req, res, next) {
  const header = req.get('Authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Inicia sesión para continuar' });
  try {
    req.userId = jwt.verify(token, JWT_SECRET).sub;
    next();
  } catch {
    res.status(401).json({ error: 'Tu sesión expiró, vuelve a iniciar sesión' });
  }
}
