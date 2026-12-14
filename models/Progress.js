const mongoose = require('mongoose');

const progressSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  question: { type: mongoose.Schema.Types.ObjectId, ref: 'Question', required: true },
  isCorrect: { type: Boolean, default: false },
  isBookmarked: { type: Boolean, default: false },
}, { timestamps: true });

progressSchema.index({ user: 1, question: 1 }, { unique: true });

module.exports = mongoose.model('Progress', progressSchema);
