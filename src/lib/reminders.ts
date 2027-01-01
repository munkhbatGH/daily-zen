export type QuietHours = {
  enabled: boolean;
  start: string;
  end: string;
};

export const DEFAULT_QUIET_HOURS: QuietHours = {
  enabled: true,
  start: "00:00",
  end: "07:00",
};

const STORAGE_KEY = "daily-zen-quiet-hours";
const TIME_PATTERN = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

function isTime(value: unknown): value is string {
  return typeof value === "string" && TIME_PATTERN.test(value);
}

function isQuietHours(value: unknown): value is QuietHours {
  return (
    typeof value === "object" &&
    value !== null &&
    "enabled" in value &&
    typeof value.enabled === "boolean" &&
    "start" in value &&
    isTime(value.start) &&
    "end" in value &&
    isTime(value.end)
  );
}

export function readQuietHours(): QuietHours {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) return { ...DEFAULT_QUIET_HOURS };

  let value: unknown;
  try {
    value = JSON.parse(saved);
  } catch {
    throw new Error("Нам гүм цагийн тохиргоог уншиж чадсангүй.");
  }
  if (!isQuietHours(value) || (value.enabled && value.start === value.end)) {
    throw new Error("Нам гүм цагийн тохиргоо буруу байна. Тохиргоогоо дахин хадгална уу.");
  }
  return value;
}

export function saveQuietHours(settings: QuietHours): void {
  if (
    !isQuietHours(settings) ||
    (settings.enabled && settings.start === settings.end)
  ) {
    throw new Error("Эхлэх болон дуусах цаг ялгаатай байх ёстой.");
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
}

function minutesSinceMidnight(time: string): number {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

export function isQuietTime(date: Date, settings: QuietHours): boolean {
  if (!settings.enabled) return false;

  const current = date.getHours() * 60 + date.getMinutes();
  const start = minutesSinceMidnight(settings.start);
  const end = minutesSinceMidnight(settings.end);

  if (start === end) return false;
  return start < end
    ? current >= start && current < end
    : current >= start || current < end;
}
