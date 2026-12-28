export const COMMON_TIMEZONES = [
  "Asia/Kolkata",
  "UTC",
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "Europe/London",
  "Europe/Berlin",
  "Europe/Paris",
  "Asia/Dubai",
  "Asia/Singapore",
  "Asia/Tokyo",
  "Australia/Sydney",
] as const;

export function getDateStringInTimezone(
  date: Date = new Date(),
  timeZone = "Asia/Kolkata"
): string {
  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(date);

    const year = parts.find((p) => p.type === "year")?.value ?? "2026";
    const month = parts.find((p) => p.type === "month")?.value ?? "01";
    const day = parts.find((p) => p.type === "day")?.value ?? "01";
    return `${year}-${month}-${day}`;
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

export function getMonthStringInTimezone(
  date: Date = new Date(),
  timeZone = "Asia/Kolkata"
): string {
  return getDateStringInTimezone(date, timeZone).slice(0, 7);
}

export function formatDateTimeInTimezone(
  isoOrDate: string | Date,
  timeZone = "Asia/Kolkata",
  options?: Intl.DateTimeFormatOptions
): string {
  const date = typeof isoOrDate === "string" ? new Date(isoOrDate) : isoOrDate;
  if (Number.isNaN(date.getTime())) return "Invalid date";

  try {
    return new Intl.DateTimeFormat("en-US", {
      timeZone,
      dateStyle: "medium",
      timeStyle: "short",
      ...options,
    }).format(date);
  } catch {
    return date.toLocaleString();
  }
}

export function formatTimeInTimezone(
  isoOrDate: string | Date,
  timeZone = "Asia/Kolkata"
): string {
  const date = typeof isoOrDate === "string" ? new Date(isoOrDate) : isoOrDate;
  if (Number.isNaN(date.getTime())) return "";

  try {
    return new Intl.DateTimeFormat("en-US", {
      timeZone,
      hour: "numeric",
      minute: "2-digit",
    }).format(date);
  } catch {
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }
}

export function toDatetimeLocalInput(
  isoString: string | null | undefined,
  timeZone = "Asia/Kolkata"
): string {
  if (!isoString) return "";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";

  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).formatToParts(date);

    const get = (type: string) =>
      parts.find((p) => p.type === type)?.value ?? "00";
    const hour = get("hour") === "24" ? "00" : get("hour");
    return `${get("year")}-${get("month")}-${get("day")}T${hour}:${get("minute")}`;
  } catch {
    return date.toISOString().slice(0, 16);
  }
}

export function fromLocalDateTimeWithTimezone(
  localValue: string,
  timeZone = "Asia/Kolkata"
): string {
  if (!localValue) return new Date().toISOString();
  // If value already includes timezone offset or Z, parse directly
  if (/[zZ]|[+-]\d{2}:\d{2}$/.test(localValue)) {
    return new Date(localValue).toISOString();
  }

  // Treat localValue (YYYY-MM-DDTHH:mm) as wall-clock time in `timeZone`
  const [datePart, timePart = "00:00"] = localValue.split("T");
  const [year, month, day] = datePart.split("-").map(Number);
  const [hour, minute] = timePart.split(":").map(Number);

  const utcGuess = Date.UTC(year, (month || 1) - 1, day || 1, hour || 0, minute || 0, 0);
  try {
    const d = new Date(utcGuess);
    const invDate = new Date(
      d.toLocaleString("en-US", { timeZone: "UTC" })
    );
    const tzDate = new Date(
      d.toLocaleString("en-US", { timeZone })
    );
    const offsetMs = tzDate.getTime() - invDate.getTime();
    return new Date(utcGuess - offsetMs).toISOString();
  } catch {
    return new Date(localValue).toISOString();
  }
}
