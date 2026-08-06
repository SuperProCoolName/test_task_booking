import { Prisma } from "@prisma/client/extension";
import { DateTime } from "luxon";
import { prisma } from "./prisma";
import {
  APP_TIMEZONE,
  BOOKING_HORIZON_DAYS,
  MAX_DURATION_MINUTES,
  MIN_DURATION_MINUTES,
  SLOT_STEP_MINUTES,
  getBufferMinutes,
} from "./config";
import {
  addMinutes,
  ceilToStep,
  diffMinutes,
  getOfficeDayRangeUtc,
  maxBookingDateISO,
  nowUtc,
  parseOfficeDateTime,
  safeOfficeDateISO,
  todayOfficeISO,
} from "./time";
import type { CreateBookingInput } from "./validation";

export class BookingError extends Error {
  statusCode: number;

  constructor(statusCode: number, message: string) {
    super(message);
    this.name = "BookingError";
    this.statusCode = statusCode;
  }
}

export function isBookingError(error: unknown): error is BookingError {
  return error instanceof BookingError;
}

export async function getRoomsScheduleForDate(rawDate?: string) {
  const date = safeOfficeDateISO(rawDate);

  const { startUtc, endUtc } = getOfficeDayRangeUtc(date);

  const rooms = await prisma.room.findMany({
    orderBy: {
      id: "asc",
    },
  });

  const bookings = await prisma.booking.findMany({
    where: {
      status: "ACTIVE",
      startsAt: {
        lt: endUtc,
      },
      blockedEnd: {
        gt: startUtc,
      },
    },
    orderBy: {
      startsAt: "asc",
    },
  });

  const roomsWithBookings = rooms.map((room) => ({
    ...room,
    bookings: bookings.filter((booking) => booking.roomId === room.id),
  }));

  return {
    date,
    rooms: roomsWithBookings,
  };
}

export async function createBooking(
  input: CreateBookingInput,
  visitorSecret: string,
) {
  let startsAt: Date;
  let endsAt: Date;

  try {
    startsAt = parseOfficeDateTime(input.date, input.start);
    endsAt = parseOfficeDateTime(input.date, input.end);
  } catch {
    throw new BookingError(400, "Некорректная дата или время");
  }

  const now = nowUtc();

  if (startsAt.getTime() <= now.getTime()) {
    throw new BookingError(400, "Нельзя бронировать прошедшее время");
  }

  if (endsAt.getTime() <= startsAt.getTime()) {
    throw new BookingError(
      400,
      "Время окончания должно быть позже времени начала",
    );
  }

  const durationMinutes = diffMinutes(startsAt, endsAt);

  if (durationMinutes < MIN_DURATION_MINUTES) {
    throw new BookingError(
      400,
      `Минимальная длительность брони — ${MIN_DURATION_MINUTES} минут`,
    );
  }

  if (durationMinutes > MAX_DURATION_MINUTES) {
    throw new BookingError(
      400,
      `Максимальная длительность брони — ${MAX_DURATION_MINUTES / 60} часов`,
    );
  }

  const startLocal = DateTime.fromJSDate(startsAt).setZone(APP_TIMEZONE);
  const todayLocal = DateTime.now().setZone(APP_TIMEZONE).startOf("day");
  const maxLocal = todayLocal.plus({ days: BOOKING_HORIZON_DAYS }).endOf("day");

  if (startLocal.toMillis() < todayLocal.toMillis()) {
    throw new BookingError(400, "Нельзя бронировать на прошедший день");
  }

  if (startLocal.toMillis() > maxLocal.toMillis()) {
    throw new BookingError(
      400,
      `Бронировать можно не более чем на ${BOOKING_HORIZON_DAYS} дней вперед`,
    );
  }

  const room = await prisma.room.findUnique({
    where: {
      id: input.roomId,
    },
  });

  if (!room) {
    throw new BookingError(404, "Комната не найдена");
  }

  const bufferMinutes = getBufferMinutes();
  const blockedEnd = addMinutes(endsAt, bufferMinutes);

  try {
    return await prisma.$transaction(
      async (tx) => {
        // Блокируем строку комнаты, чтобы параллельные запросы
        // не смогли одновременно проверить и вставить пересекающиеся брони.
        await tx.$queryRaw`SELECT id FROM "Room" WHERE id = ${input.roomId} FOR UPDATE`;

        const conflict = await tx.booking.findFirst({
          where: {
            roomId: input.roomId,
            status: "ACTIVE",
            startsAt: {
              lt: blockedEnd,
            },
            blockedEnd: {
              gt: startsAt,
            },
          },
          select: {
            id: true,
          },
        });

        if (conflict) {
          throw new BookingError(
            409,
            "Это время уже занято. Выберите другой слот",
          );
        }

        return await tx.booking.create({
          data: {
            roomId: input.roomId,
            userName: input.userName,
            userSecret: visitorSecret,
            title: input.title,
            startsAt,
            endsAt,
            bufferMinutes,
            blockedEnd,
            status: "ACTIVE",
          },
        });
      },
      {
        timeout: 15_000,
      },
    );
  } catch (error) {
    if (isBookingError(error)) {
      throw error;
    }

    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      // P2010 может возникнуть, если позже добавим exclusion constraint
      // на уровне PostgreSQL и база сама отклонит пересечение.
      if (error.code === "P2010" || error.code === "P2002") {
        throw new BookingError(
          409,
          "Это время уже занято. Выберите другой слот",
        );
      }
    }

    throw error;
  }
}

export async function cancelBooking(bookingId: number, visitorSecret: string) {
  const result = await prisma.booking.updateMany({
    where: {
      id: bookingId,
      userSecret: visitorSecret,
      status: "ACTIVE",
    },
    data: {
      status: "CANCELED",
    },
  });

  if (result.count === 0) {
    throw new BookingError(400, "Бронь не найдена или недоступна для отмены");
  }
}

export async function findNextSlot(
  rawRoomId: number,
  rawDate: string | undefined,
  rawMinutes: number,
) {
  const roomId = Number(rawRoomId);

  if (!Number.isInteger(roomId) || roomId <= 0) {
    throw new BookingError(400, "Некорректная переговорка");
  }

  const room = await prisma.room.findUnique({
    where: {
      id: roomId,
    },
  });

  if (!room) {
    throw new BookingError(404, "Комната не найдена");
  }

  const date = safeOfficeDateISO(rawDate);
  const today = todayOfficeISO();
  const maxDate = maxBookingDateISO();

  if (date < today) {
    throw new BookingError(400, "Дата уже прошла");
  }

  if (date > maxDate) {
    throw new BookingError(400, "Дата слишком далеко");
  }

  const parsedMinutes = Number.isFinite(rawMinutes)
    ? Math.round(rawMinutes)
    : 30;

  const durationMinutes = Math.min(
    Math.max(parsedMinutes, MIN_DURATION_MINUTES),
    MAX_DURATION_MINUTES,
  );

  const { startUtc, endUtc } = getOfficeDayRangeUtc(date);
  const bufferMinutes = getBufferMinutes();

  const dayEndWithBuffer = addMinutes(endUtc, bufferMinutes);

  const existingBookings = await prisma.booking.findMany({
    where: {
      roomId,
      status: "ACTIVE",
      startsAt: {
        lt: dayEndWithBuffer,
      },
      blockedEnd: {
        gt: startUtc,
      },
    },
    select: {
      startsAt: true,
      blockedEnd: true,
    },
  });

  const dayStartDt = DateTime.fromJSDate(startUtc);
  const dayEndDt = DateTime.fromJSDate(endUtc);

  let candidate = dayStartDt;

  if (date === today) {
    const nowDt = DateTime.fromJSDate(nowUtc()).plus({ minutes: 1 });

    if (nowDt.toMillis() > candidate.toMillis()) {
      candidate = nowDt;
    }
  }

  candidate = ceilToStep(candidate, SLOT_STEP_MINUTES);

  while (
    candidate.plus({ minutes: durationMinutes }).toMillis() <=
    dayEndDt.toMillis()
  ) {
    const startsAt = candidate.toJSDate();
    const endsAt = candidate.plus({ minutes: durationMinutes }).toJSDate();
    const blockedEnd = addMinutes(endsAt, bufferMinutes);

    const hasConflict = existingBookings.some((booking) => {
      return (
        booking.startsAt.getTime() < blockedEnd.getTime() &&
        booking.blockedEnd.getTime() > startsAt.getTime()
      );
    });

    if (!hasConflict) {
      const startLocal = candidate.setZone(APP_TIMEZONE);
      const endLocal = candidate
        .plus({ minutes: durationMinutes })
        .setZone(APP_TIMEZONE);

      return {
        date,
        start: startLocal.toFormat("HH:mm"),
        end: endLocal.toFormat("HH:mm"),
      };
    }

    candidate = candidate.plus({ minutes: SLOT_STEP_MINUTES });
  }

  throw new BookingError(404, "Свободных слотов на этот день больше нет");
}
