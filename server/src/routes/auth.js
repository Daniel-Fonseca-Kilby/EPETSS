import { Router } from 'express';
import User from '../models/User.js';
import { requireAuth, signToken } from '../auth.js';

const router = Router();

router.post('/register', async (req, res) => {
  const { name, email, phone, password } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Nombre, correo y contraseña son obligatorios' });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'La contraseña debe tener al menos 6 caracteres' });
  }
  if (await User.exists({ email: email.toLowerCase().trim() })) {
    return res.status(409).json({ error: 'Ya existe una cuenta con ese correo' });
  }
  const user = await User.create({ name, email, phone, passwordHash: await User.hashPassword(password) });
  res.status(201).json({ token: signToken(user), user });
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  const user = email && (await User.findOne({ email: email.toLowerCase().trim() }));
  if (!user || !password || !(await user.checkPassword(password))) {
    return res.status(401).json({ error: 'Correo o contraseña incorrectos' });
  }
  res.json({ token: signToken(user), user });
});

router.get('/me', requireAuth, async (req, res) => {
  const user = await User.findById(req.userId);
  if (!user) return res.status(401).json({ error: 'La cuenta ya no existe' });
  res.json(user);
});

export default router;
