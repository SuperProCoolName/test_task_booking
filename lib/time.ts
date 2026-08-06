import { DateTime } from "luxon";
import {
  APP_TIMEZONE,
  BOOKING_HORIZON_DAYS,
  SLOT_STEP_MINUTES,
} from "./config";

export class TimeError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TimeError";
  }
}

export function nowUtc(): Date {
  return DateTime.utc().toJSDate();
}

export function todayOfficeISO(): string {
  return DateTime.now().setZone(APP_TIMEZONE).toISODate() ?? "";
}

export function maxBookingDateISO(): string {
  return (
    DateTime.now()
      .setZone(APP_TIMEZONE)
      .plus({ days: BOOKING_HORIZON_DAYS })
      .toISODate() ?? ""
  );
}

export function safeOfficeDateISO(value?: string): string {
  if (!value) {
    return todayOfficeISO();
  }

  const parsed = DateTime.fromISO(value, { zone: APP_TIMEZONE });

  if (!parsed.isValid) {
    return todayOfficeISO();
  }

  return parsed.toISODate() ?? todayOfficeISO();
}

export function parseOfficeDateTime(dateISO: string, timeHM: string): Date {
  const dateTime = DateTime.fromISO(`${dateISO}T${timeHM}`, {
    zone: APP_TIMEZONE,
  });

  if (!dateTime.isValid) {
    throw new TimeError("Некорректная дата или время");
  }

  return dateTime.toUTC().toJSDate();
}

export function getOfficeDayRangeUtc(dateISO: string): {
  startUtc: Date;
  endUtc: Date;
} {
  const start = DateTime.fromISO(dateISO, { zone: APP_TIMEZONE }).startOf(
    "day",
  );

  if (!start.isValid) {
    throw new TimeError("Некорректная дата");
  }

  const end = start.plus({ days: 1 });

  return {
    startUtc: start.toUTC().toJSDate(),
    endUtc: end.toUTC().toJSDate(),
  };
}

export function addMinutes(date: Date, minutes: number): Date {
  return DateTime.fromJSDate(date).plus({ minutes }).toJSDate();
}

export function diffMinutes(start: Date, end: Date): number {
  return Math.round((end.getTime() - start.getTime()) / 60_000);
}

export function ceilToStep(
  dateTime: DateTime,
  stepMinutes: number = SLOT_STEP_MINUTES,
): DateTime {
  const stepMs = stepMinutes * 60_000;
  const roundedTs = Math.ceil(dateTime.toMillis() / stepMs) * stepMs;

  return DateTime.fromMillis(roundedTs, { zone: dateTime.zone });
}

export function formatOfficeTime(date: Date): string {
  return DateTime.fromJSDate(date).setZone(APP_TIMEZONE).toFormat("HH:mm");
}
