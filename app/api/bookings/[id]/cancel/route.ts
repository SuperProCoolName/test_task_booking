import { NextRequest, NextResponse } from "next/server";
import { cancelBooking, isBookingError } from "@/lib/bookings";
import { VISITOR_COOKIE_NAME } from "@/lib/config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = {
  params: Promise<{
    id: string;
  }>;
};

export async function POST(request: NextRequest, context: Context) {
  try {
    const { id } = await context.params;

    const bookingId = Number(id);

    if (!Number.isInteger(bookingId) || bookingId <= 0) {
      return NextResponse.json(
        {
          ok: false,
          error: "Некорректный идентификатор брони",
        },
        {
          status: 400,
        },
      );
    }

    const visitorSecret = request.cookies.get(VISITOR_COOKIE_NAME)?.value;

    if (!visitorSecret) {
      return NextResponse.json(
        {
          ok: false,
          error: "Бронь не найдена или недоступна для отмены",
        },
        {
          status: 403,
        },
      );
    }

    await cancelBooking(bookingId, visitorSecret);

    return NextResponse.json({
      ok: true,
    });
  } catch (error) {
    if (isBookingError(error)) {
      return NextResponse.json(
        {
          ok: false,
          error: error.message,
        },
        {
          status: error.statusCode,
        },
      );
    }

    console.error(error);

    return NextResponse.json(
      {
        ok: false,
        error: "Внутренняя ошибка сервера",
      },
      {
        status: 500,
      },
    );
  }
}
