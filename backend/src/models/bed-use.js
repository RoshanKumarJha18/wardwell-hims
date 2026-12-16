import mongoose from 'mongoose';
const { Schema } = mongoose;

// An active use is either an inpatient stay or a housekeeping hold.
// Both compete for the same unique bed key, even when requests arrive together.
const schema = new Schema(
  {
    kind: { type: String, enum: ['Admission', 'Hold'], required: true },
    bed: { type: Schema.Types.ObjectId, ref: 'Bed', required: true },
    active: { type: Boolean, default: true },
    status: String,
    patient: { type: Schema.Types.ObjectId, ref: 'Patient' },
    doctor: { type: Schema.Types.ObjectId, ref: 'Doctor' },
    department: String,
    reason: String,
    admittedAt: Date,
    items: [
      {
        category: String,
        description: String,
        quantity: Number,
        unitPaise: Number,
        requestId: String,
      },
    ],
    payments: [
      { amountPaise: Number, mode: String, reference: String, paidAt: Date, requestId: String },
    ],
    discharge: {
      diagnosis: String,
      summary: String,
      advice: String,
      followUp: String,
      dischargedAt: Date,
      signedBy: String,
    },
  },
  { timestamps: true, optimisticConcurrency: true },
);
schema.index({ bed: 1 }, { unique: true, partialFilterExpression: { active: true } });
schema.index(
  { patient: 1 },
  { unique: true, partialFilterExpression: { active: true, kind: 'Admission' } },
);
export const BedUse = mongoose.model('BedUse', schema);
