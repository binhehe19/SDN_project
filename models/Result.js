const mongoose = require('mongoose');

const resultSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  exam: { type: mongoose.Schema.Types.ObjectId, ref: 'Exam' },
  answers: [{
    question: { type: mongoose.Schema.Types.ObjectId, ref: 'Question' },
    selectedIndex: { type: Number, default: -1 },
    isCorrect: { type: Boolean, default: false },
  }],
  score: { type: Number, default: 0 },
  total: { type: Number, default: 25 },
  isPassed: { type: Boolean, default: false },
  failedByCritical: { type: Boolean, default: false },
  timeSpent: { type: Number, default: 0 }, // giây
}, { timestamps: true });

module.exports = mongoose.model('Result', resultSchema);
