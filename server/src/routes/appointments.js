import { Router } from 'express';
import Appointment from '../models/Appointment.js';
import Pet from '../models/Pet.js';
import { requireAuth } from '../auth.js';

const router = Router();
router.use(requireAuth);

const ownPetIds = (userId) => Pet.find({ owner: userId }).distinct('_id');

// Próximas citas de las mascotas del usuario (desde hoy en adelante)
router.get('/', async (req, res) => {
  const filter = {
    pet: { $in: await ownPetIds(req.userId) },
    date: { $gte: new Date(new Date().setHours(0, 0, 0, 0)) },
    status: { $ne: 'Cancelada' },
  };
  if (req.query.pet) filter.pet = { $in: filter.pet.$in.filter((id) => id.equals(req.query.pet)) };
  const appointments = await Appointment.find(filter).populate('pet', 'name').sort({ date: 1 });
  res.json(appointments);
});

router.post('/', async (req, res) => {
  const { pet, date, reason, vet } = req.body;
  if (!(await Pet.exists({ _id: pet, owner: req.userId }))) {
    return res.status(404).json({ error: 'Mascota no encontrada' });
  }
  const appointment = await Appointment.create({ pet, date, reason, vet });
  res.status(201).json(await appointment.populate('pet', 'name'));
});

router.patch('/:id', async (req, res) => {
  const update = {};
  for (const key of ['date', 'reason', 'vet', 'status']) {
    if (req.body[key] !== undefined) update[key] = req.body[key];
  }
  const appointment = await Appointment.findOneAndUpdate(
    { _id: req.params.id, pet: { $in: await ownPetIds(req.userId) } },
    update,
    { returnDocument: 'after', runValidators: true }
  );
  if (!appointment) return res.status(404).json({ error: 'Cita no encontrada' });
  res.json(appointment);
});

router.delete('/:id', async (req, res) => {
  const appointment = await Appointment.findOneAndDelete({ _id: req.params.id, pet: { $in: await ownPetIds(req.userId) } });
  if (!appointment) return res.status(404).json({ error: 'Cita no encontrada' });
  res.status(204).end();
});

export default router;
