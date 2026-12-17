const QuestionGrid = ({
  questions,
  answers,
  flaggedIds,
  currentIndex,
  onSelect,
}) => (
  <div>
    <div className="exam-grid mb-3">
      {questions.map((q, idx) => {
        const qId = String(q._id);
        const isAnswered = answers[qId] !== undefined && answers[qId] !== null;
        const isFlagged = flaggedIds.has(qId);
        const isCurrent = idx === currentIndex;

        const classes = [
          'exam-grid-btn',
          isAnswered ? 'answered' : '',
          isFlagged ? 'flagged' : '',
          isCurrent ? 'current' : '',
        ]
          .filter(Boolean)
          .join(' ');

        return (
          <button
            key={qId}
            type="button"
            className={classes}
            onClick={() => onSelect(idx)}
            title={isFlagged ? `Câu ${idx + 1} (Đang đánh dấu xem lại)` : `Câu ${idx + 1}`}
          >
            {idx + 1}
          </button>
        );
      })}
    </div>

    <div className="d-flex flex-wrap gap-3 small text-muted mb-3">
      <span className="d-inline-flex align-items-center gap-1">
        <span className="d-inline-block rounded bg-success" style={{ width: 12, height: 12 }} />
        Đã làm
      </span>
      <span className="d-inline-flex align-items-center gap-1">
        <span className="d-inline-block rounded bg-warning" style={{ width: 12, height: 12 }} />
        Xem lại
      </span>
      <span className="d-inline-flex align-items-center gap-1">
        <span className="d-inline-block rounded border border-primary border-2 bg-white" style={{ width: 12, height: 12 }} />
        Đang xem
      </span>
      <span className="d-inline-flex align-items-center gap-1">
        <span className="d-inline-block rounded border bg-white" style={{ width: 12, height: 12 }} />
        Chưa làm
      </span>
    </div>
  </div>
);

export default QuestionGrid;
