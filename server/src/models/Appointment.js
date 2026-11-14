import mongoose from 'mongoose';

const appointmentSchema = new mongoose.Schema(
  {
    pet: { type: mongoose.Schema.Types.ObjectId, ref: 'Pet', required: true },
    date: { type: Date, required: true },
    reason: { type: String, required: true },
    vet: String,
    status: { type: String, enum: ['Pendiente', 'Confirmada', 'Cancelada'], default: 'Pendiente' },
  },
  { timestamps: true }
);

export default mongoose.model('Appointment', appointmentSchema);
