export function formatBytes(bytes) {
  if (bytes === null || bytes === undefined || !Number.isFinite(Number(bytes))) {
    return "—";
  }

  const value = Number(bytes);
  if (value === 0) return "0 B";

  const units = ["B", "KB", "MB", "GB", "TB"];
  const abs = Math.abs(value);
  const index = Math.min(
    Math.floor(Math.log(abs) / Math.log(1024)),
    units.length - 1
  );
  const scaled = value / 1024 ** index;

  return `${scaled.toFixed(index === 0 ? 0 : 2)} ${units[index]}`;
}

export function formatDuration(seconds) {
  const total = Math.max(0, Math.floor(Number(seconds) || 0));
  if (!total) return "--:--";

  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const remaining = total % 60;

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${String(remaining).padStart(2, "0")}`;
  }

  return `${minutes}:${String(remaining).padStart(2, "0")}`;
}

export function formatDateTime(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString();
}

export function formatSsim(score) {
  if (score === null || score === undefined || !Number.isFinite(Number(score))) {
    return "—";
  }
  return Number(score).toFixed(4);
}
