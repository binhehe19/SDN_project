const mongoose = require('mongoose');

const examSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  questions: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Question' }],
  duration: { type: Number, default: 19 }, // phút
  passScore: { type: Number, default: 21 },
  type: { type: String, enum: ['fixed', 'random'], default: 'fixed' },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

module.exports = mongoose.model('Exam', examSchema);
