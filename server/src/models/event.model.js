const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 120 },
  description: { type: String, trim: true, maxlength: 2000, default: '' },
  location: { type: String, required: true, trim: true, maxlength: 160 },
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  capacity: { type: Number, required: true, min: 1, validate: Number.isInteger },
  registeredCount: { type: Number, default: 0, min: 0, validate: Number.isInteger },
  status: { type: String, enum: ['upcoming', 'ongoing', 'completed', 'cancelled'], default: 'upcoming' },
}, { timestamps: true, versionKey: false });

eventSchema.index({ startDate: 1, status: 1 });
eventSchema.pre('validate', function validateCapacity(next) {
  if (this.registeredCount > this.capacity) {
    this.invalidate('registeredCount', 'Registered count cannot exceed event capacity.');
  }
  next();
});
module.exports = mongoose.model('Event', eventSchema);
