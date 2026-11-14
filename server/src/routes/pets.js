import { Router } from 'express';
import Pet from '../models/Pet.js';
import Appointment from '../models/Appointment.js';
import { requireAuth } from '../auth.js';

const router = Router();
router.use(requireAuth);

const AVATAR_COLORS = ['#F3D9A4', '#E7CDB8', '#D5DDE8', '#CFE3D4', '#E9D3E4', '#F1D0C4'];

// Solo los campos que el usuario puede escribir (nunca "owner" ni el historial completo)
function petFields(body) {
  const fields = {};
  for (const key of ['name', 'breed', 'sex', 'birthDate', 'sterilized', 'microchip', 'clinic', 'color']) {
    if (body[key] !== undefined && body[key] !== '') fields[key] = body[key];
  }
  if (body.allergies !== undefined) {
    fields.allergies = (Array.isArray(body.allergies) ? body.allergies : String(body.allergies).split(','))
      .map((a) => a.trim())
      .filter(Boolean);
  }
  return fields;
}

// Busca una mascota del usuario conectado (404 si es de otra persona)
async function findOwnPet(req, res) {
  const pet = await Pet.findOne({ _id: req.params.id, owner: req.userId }).populate('owner', 'name email phone');
  if (!pet) res.status(404).json({ error: 'Mascota no encontrada' });
  return pet;
}

// Lista de mascotas del usuario (sin historial completo, para la pantalla de inicio)
router.get('/', async (req, res) => {
  const pets = await Pet.find({ owner: req.userId }).select('-visits -weights').sort({ name: 1 });
  res.json(pets);
});

// Expediente completo
router.get('/:id', async (req, res) => {
  const pet = await findOwnPet(req, res);
  if (pet) res.json(pet);
});

router.post('/', async (req, res) => {
  const data = petFields(req.body);
  data.owner = req.userId;
  data.color ??= AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];
  const kg = Number(req.body.weight);
  if (kg > 0) data.weights = [{ date: new Date(), kg }];
  const pet = await Pet.create(data);
  res.status(201).json(pet);
});

router.put('/:id', async (req, res) => {
  const pet = await Pet.findOneAndUpdate({ _id: req.params.id, owner: req.userId }, petFields(req.body), {
    returnDocument: 'after',
    runValidators: true,
  });
  if (!pet) return res.status(404).json({ error: 'Mascota no encontrada' });
  res.json(pet);
});

router.delete('/:id', async (req, res) => {
  const pet = await Pet.findOneAndDelete({ _id: req.params.id, owner: req.userId });
  if (!pet) return res.status(404).json({ error: 'Mascota no encontrada' });
  await Appointment.deleteMany({ pet: pet._id });
  res.status(204).end();
});

// Agregar un registro al historial clínico
router.post('/:id/visits', async (req, res) => {
  const pet = await findOwnPet(req, res);
  if (!pet) return;
  const { date, title, type, notes, vet } = req.body;
  pet.visits.push({ date, title, type, notes, vet });
  await pet.save();
  res.status(201).json(pet);
});

// Agregar una vacuna
router.post('/:id/vaccines', async (req, res) => {
  const pet = await findOwnPet(req, res);
  if (!pet) return;
  const { name, givenAt, nextDose } = req.body;
  pet.vaccines.push({ name, givenAt, nextDose: nextDose || undefined });
  await pet.save();
  res.status(201).json(pet);
});

// Agregar una medición de peso
router.post('/:id/weights', async (req, res) => {
  const pet = await findOwnPet(req, res);
  if (!pet) return;
  pet.weights.push({ date: req.body.date || new Date(), kg: req.body.kg });
  pet.weights.sort((a, b) => a.date - b.date);
  await pet.save();
  res.status(201).json(pet);
});

export default router;
