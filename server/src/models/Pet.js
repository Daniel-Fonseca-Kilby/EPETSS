import mongoose from 'mongoose';

const visitSchema = new mongoose.Schema({
  date: { type: Date, required: true },
  title: { type: String, required: true },
  type: { type: String, enum: ['Consulta', 'Vacuna', 'Procedimiento', 'Control'], default: 'Consulta' },
  notes: String,
  vet: String,
});

const vaccineSchema = new mongoose.Schema({
  name: { type: String, required: true },
  givenAt: { type: Date, required: true },
  nextDose: Date,
});

const weightSchema = new mongoose.Schema({
  date: { type: Date, required: true },
  kg: { type: Number, required: true, min: 0 },
});

// Medicamento o tratamiento: activo mientras no tenga endDate o esta sea futura
const medicationSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  dose: { type: String, trim: true },
  frequency: { type: String, trim: true },
  startDate: { type: Date, required: true },
  endDate: Date,
  notes: { type: String, trim: true },
});

const petSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    species: { type: String, enum: ['Perro', 'Gato'], default: 'Perro' },
    name: { type: String, required: true, trim: true },
    breed: { type: String, trim: true },
    sex: { type: String, enum: ['Macho', 'Hembra'] },
    birthDate: Date,
    sterilized: { type: Boolean, default: false },
    microchip: { type: String, trim: true },
    allergies: [String],
    color: { type: String, default: '#F3D9A4' },
    // Foto reducida en el navegador y guardada como data URL (máx. ~300 KB)
    photo: String,
    clinic: { type: String, trim: true },
    // Identificador de la ficha pública (QR). Si no existe, la ficha está desactivada.
    publicId: { type: String, index: { unique: true, sparse: true } },
    visits: [visitSchema],
    vaccines: [vaccineSchema],
    weights: [weightSchema],
    medications: [medicationSchema],
  },
  { timestamps: true }
);

export default mongoose.model('Pet', petSchema);
