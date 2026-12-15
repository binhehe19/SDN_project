const User = require('../models/User');
const Question = require('../models/Question');
const Result = require('../models/Result');

exports.index = async (req, res) => {
  const today = new Date();
  const from = new Date(today);
  from.setDate(from.getDate() - 13);
  from.setHours(0, 0, 0, 0);
  const [userCount, questionCount, examCount, passStats, daily, topWrong] = await Promise.all([
    User.countDocuments(),
    Question.countDocuments(),
    Result.countDocuments(),
    Result.aggregate([{ $group: { _id: null, passed: { $sum: { $cond: ['$isPassed', 1, 0] } }, total: { $sum: 1 } } }]),
    Result.aggregate([
      { $match: { createdAt: { $gte: from } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
    Result.aggregate([
      { $unwind: '$answers' },
      { $match: { 'answers.isCorrect': false } },
      { $group: { _id: '$answers.question', wrongCount: { $sum: 1 } } },
      { $sort: { wrongCount: -1 } },
      { $limit: 10 },
      { $lookup: { from: 'questions', localField: '_id', foreignField: '_id', as: 'question' } },
      { $unwind: '$question' },
      { $project: { content: '$question.content', wrongCount: 1 } },
    ]),
  ]);
  const byDate = new Map(daily.map((item) => [item._id, item.count]));
  const labels = [];
  const counts = [];
  for (let i = 0; i < 14; i++) {
    const day = new Date(from);
    day.setDate(from.getDate() + i);
    const key = day.toISOString().slice(0, 10);
    labels.push(key.slice(5));
    counts.push(byDate.get(key) || 0);
  }
  const stats = passStats[0] || { passed: 0, total: 0 };
  res.render('admin/dashboard', {
    title: 'Dashboard', userCount, questionCount, examCount,
    passRate: stats.total ? Math.round(stats.passed / stats.total * 100) : 0,
    labels: JSON.stringify(labels), counts: JSON.stringify(counts), topWrong,
  });
};
