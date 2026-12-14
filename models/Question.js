const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema({
  content: { type: String, required: true, trim: true },
  image: { type: String, default: '' },
  answers: {
    type: [String],
    validate: { validator: (v) => v.length >= 2 && v.length <= 4, message: 'Cần 2-4 đáp án' },
  },
  correctIndex: { type: Number, required: true, min: 0 },
  explanation: { type: String, default: '' },
  category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
  isCritical: { type: Boolean, default: false }, // câu điểm liệt
}, { timestamps: true });

module.exports = mongoose.model('Question', questionSchema);
