import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import authRouter from './routes/auth.js';
import petsRouter from './routes/pets.js';
import appointmentsRouter from './routes/appointments.js';
import publicRouter from './routes/public.js';

const PORT = process.env.PORT || 4000;
const HOST = process.env.HOST;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/epets';

const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' })); // las fotos llegan en el JSON

// Las fechas sin hora de los formularios ("2026-12-07") se guardan al mediodía UTC.
// Si se guardaran a medianoche UTC, en Costa Rica (UTC-6) se verían como el día anterior.
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
app.use((req, res, next) => {
  if (req.body && typeof req.body === 'object') {
    for (const [key, value] of Object.entries(req.body)) {
      if (typeof value === 'string' && DATE_ONLY.test(value)) req.body[key] = `${value}T12:00:00.000Z`;
    }
  }
  next();
});

app.get('/api/health', (req, res) => res.json({ ok: true }));
app.use('/api/auth', authRouter);
app.use('/api/pets', petsRouter);
app.use('/api/appointments', appointmentsRouter);
app.use('/api/public', publicRouter);
app.use('/api', (req, res) => res.status(404).json({ error: 'Ruta no encontrada' }));

// En producción, el mismo servidor entrega el front compilado (client/dist)
const clientDist = fileURLToPath(new URL('../../client/dist', import.meta.url));
if (existsSync(clientDist)) {
  // Los archivos de /assets llevan un hash en el nombre: nunca cambian, se pueden guardar un año
  app.use(
    '/assets',
    express.static(`${clientDist}/assets`, { immutable: true, maxAge: '1y', fallthrough: false })
  );
  // El resto (index.html, logo...) siempre se revalida, para que se vea la última versión
  app.use(express.static(clientDist, { setHeaders: (res) => res.setHeader('Cache-Control', 'no-cache') }));
  app.get('/{*splat}', (req, res) => {
    res.setHeader('Cache-Control', 'no-cache');
    res.sendFile('index.html', { root: clientDist });
  });
}

// Errores (por ejemplo, un id inválido o datos que no pasan la validación)
app.use((err, req, res, next) => {
  // Un archivo de /assets que no existe (fallthrough: false): 404 simple, sin JSON
  if (err.status === 404 && req.path.startsWith('/assets/')) return res.status(404).end();
  const status =
    err.status || err.statusCode || (err.name === 'ValidationError' || err.name === 'CastError' ? 400 : 500);
  if (status === 500) console.error(err);
  res.status(status).json({ error: status === 500 ? 'Error del servidor' : err.message });
});

try {
  await mongoose.connect(MONGODB_URI);
  console.log('Conectado a MongoDB');
  const onListen = () => console.log(`API en http://${HOST || 'localhost'}:${PORT}`);
  // En producción HOST=127.0.0.1: solo Caddy (en la misma máquina) puede llegar a la app
  if (HOST) app.listen(PORT, HOST, onListen);
  else app.listen(PORT, onListen);
} catch (err) {
  console.error('No se pudo conectar a MongoDB:', err.message);
  console.error('Revisa MONGODB_URI en server/.env');
  process.exit(1);
}
