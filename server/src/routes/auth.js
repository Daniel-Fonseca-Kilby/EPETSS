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

// La cuenta demo se comparte en la presentación: su correo y contraseña no se pueden cambiar
const DEMO_EMAIL = 'demo@epets.com';
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Editar el perfil (nombre, teléfono y correo)
router.put('/me', requireAuth, async (req, res) => {
  const user = await User.findById(req.userId);
  if (!user) return res.status(401).json({ error: 'La cuenta ya no existe' });
  const { name, phone, email } = req.body;

  if (name !== undefined) {
    if (!String(name).trim()) return res.status(400).json({ error: 'El nombre no puede quedar vacío' });
    user.name = String(name).trim();
  }
  if (phone !== undefined) user.phone = String(phone).trim() || undefined;

  const newEmail = email !== undefined ? String(email).toLowerCase().trim() : user.email;
  if (newEmail !== user.email) {
    if (user.email === DEMO_EMAIL) {
      return res.status(403).json({ error: 'El correo de la cuenta demo no se puede cambiar' });
    }
    if (!EMAIL_RE.test(newEmail)) return res.status(400).json({ error: 'Escribe un correo válido' });
    if (await User.exists({ email: newEmail })) {
      return res.status(409).json({ error: 'Ya existe una cuenta con ese correo' });
    }
    user.email = newEmail;
  }

  await user.save();
  res.json(user);
});

// Cambiar la contraseña (pide la actual)
router.put('/password', requireAuth, async (req, res) => {
  const user = await User.findById(req.userId);
  if (!user) return res.status(401).json({ error: 'La cuenta ya no existe' });
  if (user.email === DEMO_EMAIL) {
    return res.status(403).json({ error: 'La contraseña de la cuenta demo no se puede cambiar' });
  }
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !(await user.checkPassword(currentPassword))) {
    return res.status(400).json({ error: 'La contraseña actual no es correcta' });
  }
  if (!newPassword || newPassword.length < 6) {
    return res.status(400).json({ error: 'La nueva contraseña debe tener al menos 6 caracteres' });
  }
  user.passwordHash = await User.hashPassword(newPassword);
  await user.save();
  res.json({ ok: true });
});

export default router;
