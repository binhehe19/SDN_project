import { Badge } from 'react-bootstrap';

const ExamStatusBadge = ({ isPassed, failedByCritical = false }) => (
  <span className="d-inline-flex flex-wrap align-items-center gap-1">
    <Badge bg={isPassed ? 'success' : 'danger'}>
      {isPassed ? 'ĐẠT' : 'TRƯỢT'}
    </Badge>
    {failedByCritical && (
      <Badge bg="warning" text="dark">
        Sai điểm liệt
      </Badge>
    )}
  </span>
);

export default ExamStatusBadge;
