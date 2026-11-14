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

const petSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true },
    breed: { type: String, trim: true },
    sex: { type: String, enum: ['Macho', 'Hembra'] },
    birthDate: Date,
    sterilized: { type: Boolean, default: false },
    microchip: { type: String, trim: true },
    allergies: [String],
    color: { type: String, default: '#F3D9A4' },
    clinic: { type: String, trim: true },
    visits: [visitSchema],
    vaccines: [vaccineSchema],
    weights: [weightSchema],
  },
  { timestamps: true }
);

export default mongoose.model('Pet', petSchema);
