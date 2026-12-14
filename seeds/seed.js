require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const Category = require('../models/Category');
const Question = require('../models/Question');

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  await Promise.all([User.deleteMany(), Category.deleteMany(), Question.deleteMany()]);

  await User.create([
    { username: 'admin', email: 'admin@gmail.com', password: '123456', role: 'admin' },
    { username: 'user', email: 'user@gmail.com', password: '123456' },
  ]);

  const cats = await Category.insertMany([
    { name: 'Khái niệm và quy tắc' },
    { name: 'Văn hóa giao thông' },
    { name: 'Kỹ thuật lái xe' },
    { name: 'Biển báo đường bộ' },
    { name: 'Sa hình' },
  ]);

  // TODO (Người 2): bổ sung đủ ~50 câu
  await Question.insertMany([
    {
      content: 'Phần đường xe chạy là gì?',
      answers: ['Là phần của đường bộ được sử dụng cho các phương tiện giao thông qua lại.',
        'Là phần của đường bộ được sử dụng cho các phương tiện giao thông qua lại, dải đất dọc hai bên đường để đảm bảo an toàn giao thông.'],
      correctIndex: 0, category: cats[0]._id,
      explanation: 'Phần đường xe chạy là phần của đường bộ được sử dụng cho phương tiện qua lại.',
    },
    {
      content: 'Người điều khiển phương tiện giao thông đường bộ mà trong cơ thể có chất ma túy có bị nghiêm cấm hay không?',
      answers: ['Bị nghiêm cấm.', 'Không bị nghiêm cấm.', 'Không bị nghiêm cấm, nếu có chất ma túy ở mức nhẹ.'],
      correctIndex: 0, category: cats[0]._id, isCritical: true,
      explanation: 'Nghiêm cấm điều khiển phương tiện khi trong cơ thể có chất ma túy.',
    },
    {
      content: 'Khi lái xe trong khu đô thị và đông dân cư trừ các khu vực có biển cấm sử dụng còi, người lái xe được sử dụng còi như thế nào?',
      answers: ['Từ 22 giờ đêm đến 5 giờ sáng.', 'Từ 5 giờ sáng đến 22 giờ tối.', 'Từ 23 giờ đêm đến 5 giờ sáng hôm sau.'],
      correctIndex: 1, category: cats[1]._id,
      explanation: 'Chỉ được dùng còi từ 5 giờ đến 22 giờ.',
    },
  ]);

  console.log('Seed xong. Admin: admin@gmail.com / 123456');
  await mongoose.disconnect();
})();
