import { DateTime } from "luxon";

function resolveTimezone(): string {
  const zone = process.env.APP_TIMEZONE || "Europe/Moscow";

  if (DateTime.local().setZone(zone).isValid) {
    return zone;
  }

  return "UTC";
}

export const APP_TIMEZONE = resolveTimezone();

export const VISITOR_COOKIE_NAME = "visitorId";

export const MIN_DURATION_MINUTES = 5;
export const MAX_DURATION_MINUTES = 8 * 60;
export const MAX_ACTIVE_BOOKINGS_PER_USER = 5;
export const BOOKING_HORIZON_DAYS = 30;
export const SLOT_STEP_MINUTES = 5;

export function getBufferMinutes(): number {
  const raw = process.env.BUFFER_MINUTES;
  const parsed = Number(raw);

  if (!Number.isFinite(parsed)) {
    return 5;
  }

  const rounded = Math.round(parsed);

  if (rounded < 0) {
    return 0;
  }

  if (rounded > 60) {
    return 60;
  }

  return rounded;
}
