// The demo originates in India. Represent its local calendar on a UTC scale
// so calendar arithmetic never depends on the browser or server timezone.
function indiaClock(now: Date): Date {
  return new Date(now.getTime() + 330 * 60_000);
}

export function journeyCalendarDate(day: "today" | "tomorrow", now: Date): Date {
  const date = indiaClock(now);
  date.setUTCHours(0, 0, 0, 0);
  if (day === "tomorrow") date.setUTCDate(date.getUTCDate() + 1);
  return date;
}

export function indiaTimeOfDay(now: Date): string {
  return indiaClock(now).toISOString().slice(11, 16);
}
