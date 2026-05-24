const RELATIVE_DATE_PATTERN = /^(\d+)\s+(minute|hour|day|week|month|year)s?\s+ago$/i;

export function parseVisibleDate(value: string | undefined, now = new Date()): Date | undefined {
  if (!value?.trim()) {
    return undefined;
  }

  const normalized = value.replace(/\s+/g, " ").trim().toLowerCase();
  if (normalized === "today") {
    return startOfDay(now);
  }
  if (normalized === "yesterday") {
    const date = startOfDay(now);
    date.setDate(date.getDate() - 1);
    return date;
  }

  const relativeMatch = normalized.match(RELATIVE_DATE_PATTERN);
  if (relativeMatch) {
    const amount = Number(relativeMatch[1]);
    const unit = relativeMatch[2];
    const date = new Date(now);
    if (unit === "minute") date.setMinutes(date.getMinutes() - amount);
    if (unit === "hour") date.setHours(date.getHours() - amount);
    if (unit === "day") date.setDate(date.getDate() - amount);
    if (unit === "week") date.setDate(date.getDate() - amount * 7);
    if (unit === "month") date.setMonth(date.getMonth() - amount);
    if (unit === "year") date.setFullYear(date.getFullYear() - amount);
    return date;
  }

  const parsed = Date.parse(value);
  if (Number.isNaN(parsed)) {
    return undefined;
  }
  return new Date(parsed);
}

function startOfDay(date: Date): Date {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  return copy;
}
