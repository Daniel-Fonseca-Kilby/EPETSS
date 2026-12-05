import { Router } from 'express';
import Pet from '../models/Pet.js';

const router = Router();

// Ficha pública de una mascota (la que abre el QR). No pide sesión, así que
// solo entrega lo necesario para identificarla y contactar al responsable.
router.get('/pets/:publicId', async (req, res) => {
  if (!/^[A-Za-z0-9_-]{8,32}$/.test(req.params.publicId)) {
    return res.status(404).json({ error: 'Ficha no encontrada' });
  }
  const pet = await Pet.findOne({ publicId: req.params.publicId }).populate('owner', 'name phone');
  if (!pet) return res.status(404).json({ error: 'Ficha no encontrada' });

  res.json({
    name: pet.name,
    species: pet.species,
    breed: pet.breed,
    sex: pet.sex,
    birthDate: pet.birthDate,
    sterilized: pet.sterilized,
    color: pet.color,
    photo: pet.photo,
    allergies: pet.allergies,
    microchip: pet.microchip,
    clinic: pet.clinic,
    vaccines: pet.vaccines.map(({ name, givenAt, nextDose }) => ({ name, givenAt, nextDose })),
    medications: pet.medications
      .filter((m) => !m.endDate || m.endDate > new Date())
      .map(({ name, dose, frequency }) => ({ name, dose, frequency })),
    owner: { firstName: pet.owner?.name?.split(' ')[0], phone: pet.owner?.phone },
  });
});

export default router;
