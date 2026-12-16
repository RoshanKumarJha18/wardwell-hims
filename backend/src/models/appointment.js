import mongoose from 'mongoose';
const { Schema } = mongoose;

const schema = new Schema(
  {
    patient: { type: Schema.Types.ObjectId, ref: 'Patient', required: true },
    doctor: { type: Schema.Types.ObjectId, ref: 'Doctor', required: true },
    department: String,
    date: String,
    time: String,
    reason: String,
    status: { type: String, default: 'Booked' },
    reservesSlot: { type: Boolean, default: true },
    consultation: {
      symptoms: String,
      diagnosis: String,
      notes: String,
      advice: String,
      prescription: [{ _id: false, name: String, instructions: String }],
      signedAt: Date,
    },
  },
  { timestamps: true, optimisticConcurrency: true },
);
schema.index(
  { doctor: 1, date: 1, time: 1 },
  { unique: true, partialFilterExpression: { reservesSlot: true } },
);
schema.index({ patient: 1, date: -1 });
export const Appointment = mongoose.model('Appointment', schema);
