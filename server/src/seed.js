// Borra todo y carga datos de ejemplo: npm run seed
// Usuario demo: demo@epets.com / epets123
import mongoose from 'mongoose';
import User from './models/User.js';
import Pet from './models/Pet.js';
import Appointment from './models/Appointment.js';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/epets';

// Fechas relativas a hoy, para que las citas siempre salgan como "próximas"
const daysFromNow = (n) => new Date(Date.now() + n * 24 * 60 * 60 * 1000);
// Para las citas: n días desde hoy, a una hora exacta
const appointmentAt = (n, hour, minute = 0) => {
  const d = daysFromNow(n);
  d.setHours(hour, minute, 0, 0);
  return d;
};

await mongoose.connect(MONGODB_URI);
await Promise.all([User.deleteMany({}), Pet.deleteMany({}), Appointment.deleteMany({})]);

const user = await User.create({
  name: 'Andrea Mora',
  email: 'demo@epets.com',
  phone: '8888-8888',
  passwordHash: await User.hashPassword('epets123'),
});
const clinic = 'Clínica Veterinaria Central';

const [luna, toby, mia] = await Pet.create([
  {
    owner: user._id,
    name: 'Luna',
    breed: 'Golden Retriever',
    sex: 'Hembra',
    birthDate: daysFromNow(-4 * 365 - 40),
    sterilized: true,
    microchip: '985112003456789',
    allergies: ['Pollo'],
    color: '#F3D9A4',
    clinic,
    visits: [
      { date: daysFromNow(-43), title: 'Otitis externa', type: 'Consulta', notes: 'Oído derecho inflamado. Limpieza y gotas óticas por 10 días.', vet: 'Dra. Solís' },
      { date: daysFromNow(-152), title: 'Vacunación anual', type: 'Vacuna', notes: 'Se aplica quíntuple y antirrábica. Sin reacciones.', vet: 'Dr. Vargas' },
      { date: daysFromNow(-267), title: 'Limpieza dental', type: 'Procedimiento', notes: 'Profilaxis bajo sedación. Recuperación normal.', vet: 'Dra. Solís' },
      { date: daysFromNow(-368), title: 'Control anual', type: 'Control', notes: 'Buen estado general. Alimento sin pollo por alergia.', vet: 'Dra. Solís' },
    ],
    vaccines: [
      { name: 'Antirrábica', givenAt: daysFromNow(-152), nextDose: daysFromNow(213) },
      { name: 'Quíntuple', givenAt: daysFromNow(-152), nextDose: daysFromNow(213) },
      { name: 'Bordetella', givenAt: daysFromNow(-339), nextDose: daysFromNow(26) },
      { name: 'Leptospirosis', givenAt: daysFromNow(-152), nextDose: daysFromNow(213) },
    ],
    medications: [
      { name: 'Gotas óticas Otomax', dose: '4 gotas oído derecho', frequency: 'Cada 12 horas', startDate: daysFromNow(-43), endDate: daysFromNow(-33), notes: 'Por otitis externa' },
      { name: 'Omega 3', dose: '1 cápsula', frequency: 'Cada 24 horas', startDate: daysFromNow(-20), notes: 'Suplemento para piel y pelaje' },
    ],
    weights: [
      { date: daysFromNow(-368), kg: 26.1 },
      { date: daysFromNow(-267), kg: 27.0 },
      { date: daysFromNow(-152), kg: 27.6 },
      { date: daysFromNow(-90), kg: 28.0 },
      { date: daysFromNow(-43), kg: 28.4 },
    ],
  },
  {
    owner: user._id,
    name: 'Toby',
    breed: 'Beagle',
    sex: 'Macho',
    birthDate: daysFromNow(-7 * 365),
    microchip: '985112003451234',
    color: '#E7CDB8',
    clinic,
    visits: [{ date: daysFromNow(-200), title: 'Control anual', type: 'Control', notes: 'Sobrepeso leve. Reducir porciones.', vet: 'Dr. Vargas' }],
    vaccines: [
      { name: 'Antirrábica', givenAt: daysFromNow(-350), nextDose: daysFromNow(16) },
      { name: 'Quíntuple', givenAt: daysFromNow(-200), nextDose: daysFromNow(165) },
    ],
    medications: [
      { name: 'Apoquel', dose: '5,4 mg (1 tableta)', frequency: 'Cada 24 horas', startDate: daysFromNow(-5), endDate: daysFromNow(9), notes: 'Dermatitis alérgica' },
    ],
    weights: [{ date: daysFromNow(-200), kg: 14.2 }],
  },
  {
    owner: user._id,
    name: 'Mia',
    breed: 'Mestiza',
    sex: 'Hembra',
    birthDate: daysFromNow(-365),
    color: '#D5DDE8',
    clinic,
    vaccines: [{ name: 'Quíntuple', givenAt: daysFromNow(-60), nextDose: daysFromNow(305) }],
    weights: [{ date: daysFromNow(-60), kg: 9.5 }],
  },
  {
    owner: user._id,
    species: 'Gato',
    name: 'Michi',
    breed: 'Doméstico de pelo corto',
    sex: 'Macho',
    birthDate: daysFromNow(-2 * 365 - 100),
    sterilized: true,
    color: '#D9D4F0',
    clinic,
    visits: [{ date: daysFromNow(-75), title: 'Castración', type: 'Procedimiento', notes: 'Sin complicaciones. Retiro de puntos a los 10 días.', vet: 'Dra. Solís' }],
    vaccines: [
      { name: 'Triple felina', givenAt: daysFromNow(-330), nextDose: daysFromNow(35) },
      { name: 'Antirrábica', givenAt: daysFromNow(-330), nextDose: daysFromNow(35) },
    ],
    weights: [
      { date: daysFromNow(-330), kg: 3.9 },
      { date: daysFromNow(-75), kg: 4.4 },
    ],
  },
]);

await Appointment.create([
  { pet: luna._id, date: appointmentAt(4, 9, 30), reason: 'Control anual', vet: 'Dra. Solís', status: 'Confirmada' },
  { pet: toby._id, date: appointmentAt(11, 15), reason: 'Vacuna antirrábica', vet: 'Dr. Vargas', status: 'Confirmada' },
  { pet: mia._id, date: appointmentAt(22, 10), reason: 'Desparasitación', vet: 'Dra. Solís', status: 'Pendiente' },
]);

console.log('Datos de ejemplo cargados: 1 usuario, 4 mascotas y 3 citas');
console.log('Usuario demo: demo@epets.com / epets123');
await mongoose.disconnect();
