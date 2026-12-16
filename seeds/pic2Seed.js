require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const Category = require('../models/Category');
const Question = require('../models/Question');
const Progress = require('../models/Progress');

const TEST_PREFIX = '[TEST]';
const EMPTY_CATEGORY = 'Chủ đề test (trống)';

const DESCRIPTIONS = {
  'Khái niệm và quy tắc': 'Các khái niệm cơ bản và quy tắc tham gia giao thông đường bộ.',
  'Văn hóa giao thông': 'Văn hóa, đạo đức người lái xe và kỹ năng phòng cháy, cứu hộ.',
  'Kỹ thuật lái xe': 'Kỹ thuật điều khiển xe an toàn trong các tình huống.',
  'Biển báo đường bộ': 'Biển báo cấm, nguy hiểm, hiệu lệnh, chỉ dẫn.',
  'Sa hình': 'Tình huống thứ tự xe đi qua giao lộ.',
};

// Thêm dữ liệu test phần 2 (chạy sau npm run seed)
(async () => {
  await mongoose.connect(process.env.MONGO_URI);

  const cats = Object.fromEntries((await Category.find()).map((c) => [c.name, c._id]));
  if (!cats['Biển báo đường bộ']) {
    console.log('Chưa có chủ đề. Hãy chạy `npm run seed` trước.');
    return mongoose.disconnect();
  }

  for (const [name, description] of Object.entries(DESCRIPTIONS)) {
    await Category.updateOne({ name }, { description });
  }

  await Category.updateOne(
    { name: EMPTY_CATEGORY },
    { name: EMPTY_CATEGORY, description: 'Không có câu hỏi, dùng để test chức năng xóa.' },
    { upsert: true }
  );

  await Question.deleteMany({ content: { $regex: '^\\[TEST\\]' } });
  const sign = cats['Biển báo đường bộ'];
  const testQuestions = await Question.insertMany([
    {
      content: `${TEST_PREFIX} Biển nào cấm các loại xe đi vào theo chiều đặt biển?`,
      image: '/images/pic2/cam-di-nguoc-chieu.svg',
      answers: ['Biển cấm đi ngược chiều.', 'Biển đường cấm.', 'Biển cấm dừng xe.', 'Biển hết cấm.'],
      correctIndex: 0, category: sign,
      explanation: 'Biển tròn nền đỏ có vạch trắng ngang là biển cấm đi ngược chiều.',
    },
    {
      content: `${TEST_PREFIX} Gặp biển này người lái xe phải làm gì?`,
      image: '/images/pic2/dung-lai.svg',
      answers: ['Giảm tốc độ rồi đi tiếp.', 'Dừng lại hẳn trước vạch dừng.', 'Bấm còi rồi đi tiếp.'],
      correctIndex: 1, category: sign, isCritical: true,
      explanation: 'Biển STOP bắt buộc dừng hẳn, kể cả khi không có xe khác.',
    },
    {
      content: `${TEST_PREFIX} Biển này có ý nghĩa gì?`,
      image: '/images/pic2/toc-do-toi-da-50.svg',
      answers: ['Tốc độ tối thiểu 50 km/h.', 'Tốc độ tối đa cho phép 50 km/h.', 'Khoảng cách tối thiểu 50 m.', 'Hết hạn chế tốc độ 50 km/h.'],
      correctIndex: 1, category: sign,
      explanation: 'Biển tròn viền đỏ ghi số là biển hạn chế tốc độ tối đa.',
    },
    {
      content: `${TEST_PREFIX} Gặp biển này, xe được phép đi theo hướng nào?`,
      image: '/images/pic2/cam-re-trai.svg',
      answers: ['Chỉ được rẽ trái.', 'Được đi thẳng và rẽ phải, cấm rẽ trái.', 'Cấm tất cả các hướng.'],
      correctIndex: 1, category: sign,
      explanation: 'Biển cấm rẽ trái: không được rẽ trái, các hướng khác vẫn được đi.',
    },
    {
      content: `${TEST_PREFIX} Biển báo này cảnh báo điều gì?`,
      image: '/images/pic2/tre-em.svg',
      answers: ['Đường dành cho người đi bộ.', 'Gần trường học, có trẻ em qua đường.', 'Khu dân cư.'],
      correctIndex: 1, category: sign,
      explanation: 'Biển tam giác vàng có hình trẻ em: chú ý trẻ em, giảm tốc độ.',
    },
    {
      content: `${TEST_PREFIX} Người lái xe sử dụng rượu bia khi tham gia giao thông có bị nghiêm cấm không?`,
      answers: ['Không bị cấm nếu nồng độ thấp.', 'Bị nghiêm cấm.', 'Chỉ bị cấm vào ban đêm.'],
      correctIndex: 1, category: cats['Khái niệm và quy tắc'], isCritical: true,
      explanation: 'Luật cấm điều khiển xe khi trong máu hoặc hơi thở có nồng độ cồn.',
    },
  ]);

  const user = await User.findOne({ email: 'user@gmail.com' });
  if (user) {
    await Progress.deleteMany({ user: user._id });
    const sample = await Question.find().sort({ createdAt: 1 }).limit(20);
    await Progress.insertMany(sample.map((q, i) => ({
      user: user._id,
      question: q._id,
      isCorrect: i % 4 !== 0,
      isBookmarked: i % 4 === 0,
    })));

    const unanswered = await Question.find().sort({ createdAt: 1 }).skip(20).limit(2);
    await Progress.collection.insertMany(unanswered.map((q) => ({
      user: user._id, question: q._id, isBookmarked: true, createdAt: new Date(), updatedAt: new Date(),
    })));
  }

  const total = await Question.countDocuments();
  console.log(`PIC 2 seed xong: thêm ${testQuestions.length} câu test (tổng ${total} câu), `
    + `chủ đề "${EMPTY_CATEGORY}", tiến độ 20 câu + 7 câu đánh dấu cho user@gmail.com.`);
  await mongoose.disconnect();
})();
