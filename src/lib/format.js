export function formatTime(seconds) {
  const total = Math.max(0, Math.round((seconds || 0) * 1000));
  const minutes = Math.floor(total / 60000);
  const secs = Math.floor((total % 60000) / 1000);
  const centis = Math.floor((total % 1000) / 10);
  return `${minutes}:${String(secs).padStart(2, '0')}.${String(centis).padStart(2, '0')}`;
}

export function formatDelta(seconds) {
  if (seconds == null) return '';
  const sign = seconds < 0 ? '−' : '+';
  const abs = Math.abs(seconds);
  return `${sign}${abs.toFixed(2)}s`;
}

export function pad2(value) {
  return String(value).padStart(2, '0');
}
