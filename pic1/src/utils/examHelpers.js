const API_ASSET_ORIGIN = 'http://localhost:3001';

export function formatDuration(totalSeconds) {
  const safe = Math.max(0, Number(totalSeconds) || 0);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatDateTime(value) {
  if (!value) return '';
  return new Date(value).toLocaleString('vi-VN');
}

export function resolveMediaUrl(url) {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  return `${API_ASSET_ORIGIN}${url.startsWith('/') ? '' : '/'}${url}`;
}

function shuffleCopy(list) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function pickQuick25QuestionIds(questions) {
  const critical = shuffleCopy(questions.filter((q) => q.isCritical));
  const nonCritical = shuffleCopy(questions.filter((q) => !q.isCritical));
  const picked = [];

  if (critical.length > 0) {
    picked.push(critical[0]);
  }

  const pool = shuffleCopy([...critical.slice(1), ...nonCritical]);
  for (const q of pool) {
    if (picked.length >= 25) break;
    picked.push(q);
  }

  return picked.map((q) => String(q._id));
}
