import { Router } from 'express';
import { randomBytes } from 'node:crypto';
import Pet from '../models/Pet.js';
import Appointment from '../models/Appointment.js';
import { requireAuth } from '../auth.js';

const router = Router();
router.use(requireAuth);

const AVATAR_COLORS = ['#F3D9A4', '#E7CDB8', '#D5DDE8', '#CFE3D4', '#E9D3E4', '#F1D0C4'];

// Solo los campos que el usuario puede escribir (nunca "owner" ni el historial completo)
const EDITABLE = ['species', 'name', 'breed', 'sex', 'birthDate', 'sterilized', 'microchip', 'clinic', 'color'];
const REQUIRED = ['species', 'name'];

function petFields(body) {
  const fields = {};
  for (const key of EDITABLE) {
    if (body[key] !== undefined && body[key] !== '') fields[key] = body[key];
  }
  if (body.allergies !== undefined) {
    fields.allergies = (Array.isArray(body.allergies) ? body.allergies : String(body.allergies).split(','))
      .map((a) => a.trim())
      .filter(Boolean);
  }
  return fields;
}

// Al editar, un campo enviado vacío significa "borrarlo" (salvo los obligatorios)
function petUpdate(body) {
  const update = { $set: petFields(body) };
  const unset = {};
  for (const key of EDITABLE) {
    if ((body[key] === '' || body[key] === null) && !REQUIRED.includes(key)) unset[key] = 1;
  }
  if (Object.keys(unset).length) update.$unset = unset;
  return update;
}

// La foto llega ya reducida desde el navegador como data URL
const MAX_PHOTO_CHARS = 400_000;
function checkPhoto(photo) {
  if (typeof photo !== 'string' || !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(photo)) {
    throw Object.assign(new Error('La foto debe ser una imagen JPG, PNG o WebP'), { status: 400 });
  }
  if (photo.length > MAX_PHOTO_CHARS) {
    throw Object.assign(new Error('La foto es demasiado grande'), { status: 413 });
  }
  return photo;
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
  if (req.body.photo) data.photo = checkPhoto(req.body.photo);
  const pet = await Pet.create(data);
  res.status(201).json(pet);
});

router.put('/:id', async (req, res) => {
  const pet = await Pet.findOneAndUpdate({ _id: req.params.id, owner: req.userId }, petUpdate(req.body), {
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

// Cambiar o quitar la foto
router.put('/:id/photo', async (req, res) => {
  const pet = await findOwnPet(req, res);
  if (!pet) return;
  pet.photo = req.body.photo ? checkPhoto(req.body.photo) : undefined;
  await pet.save();
  res.json(pet);
});

// Medicamentos y tratamientos
router.post('/:id/medications', async (req, res) => {
  const pet = await findOwnPet(req, res);
  if (!pet) return;
  const { name, dose, frequency, startDate, endDate, notes } = req.body;
  pet.medications.push({ name, dose, frequency, startDate, endDate: endDate || undefined, notes });
  await pet.save();
  res.status(201).json(pet);
});

// Terminar un tratamiento hoy (queda en el historial)
router.post('/:id/medications/:medId/finish', async (req, res) => {
  const pet = await findOwnPet(req, res);
  if (!pet) return;
  const med = pet.medications.id(req.params.medId);
  if (!med) return res.status(404).json({ error: 'Tratamiento no encontrado' });
  med.endDate = new Date();
  await pet.save();
  res.json(pet);
});

router.delete('/:id/medications/:medId', async (req, res) => {
  const pet = await findOwnPet(req, res);
  if (!pet) return;
  pet.medications.pull(req.params.medId);
  await pet.save();
  res.json(pet);
});

// Ficha pública (QR): activar devuelve el identificador; desactivar lo borra
router.post('/:id/share', async (req, res) => {
  const pet = await findOwnPet(req, res);
  if (!pet) return;
  if (!pet.publicId) {
    pet.publicId = randomBytes(9).toString('base64url');
    await pet.save();
  }
  res.json({ publicId: pet.publicId });
});

router.delete('/:id/share', async (req, res) => {
  const pet = await findOwnPet(req, res);
  if (!pet) return;
  pet.publicId = undefined;
  await pet.save();
  res.status(204).end();
});

export default router;
