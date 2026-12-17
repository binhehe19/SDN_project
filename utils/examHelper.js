const Exam = require('../models/Exam');

/**
 * Resolve exam display metadata without conflating deleted fixed exams with random exams.
 * @param {Array<object>} results Lean Result documents (or plain objects).
 * @returns {Promise<Array<object>>}
 */
async function attachExamMeta(results) {
  const list = Array.isArray(results) ? results : [results];
  const examIds = [
    ...new Set(
      list
        .map((item) => (item && item.exam ? String(item.exam._id || item.exam) : null))
        .filter(Boolean)
    ),
  ];

  const examDocs = examIds.length
    ? await Exam.find({ _id: { $in: examIds } })
        .select('title duration passScore type isActive')
        .lean()
    : [];
  const examMap = new Map(examDocs.map((exam) => [String(exam._id), exam]));

  return list.map((item) => {
    if (!item) return item;
    if (!item.exam) {
      return {
        ...item,
        exam: null,
        examType: 'random',
        examTitle: 'Đề thi ngẫu nhiên',
      };
    }

    const examId = String(item.exam._id || item.exam);
    const examDoc = examMap.get(examId);
    if (!examDoc) {
      return {
        ...item,
        exam: null,
        examType: 'deleted',
        examTitle: 'Đề cố định (đã xóa)',
      };
    }

    return {
      ...item,
      exam: examDoc,
      examType: examDoc.type,
      examTitle: examDoc.title,
    };
  });
}

module.exports = { attachExamMeta };
