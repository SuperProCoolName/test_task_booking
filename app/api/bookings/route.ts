import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { ZodError } from "zod";
import { createBooking, isBookingError } from "@/lib/bookings";
import { createBookingInputSchema, getZodErrorMessage } from "@/lib/validation";
import { VISITOR_COOKIE_NAME } from "@/lib/config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const input = createBookingInputSchema.parse(body);

    const existingVisitor = request.cookies.get(VISITOR_COOKIE_NAME)?.value;

    let visitorSecret = existingVisitor;
    let shouldSetCookie = false;

    if (!visitorSecret) {
      visitorSecret = randomUUID();
      shouldSetCookie = true;
    }

    const booking = await createBooking(input, visitorSecret);

    const response = NextResponse.json(
      {
        ok: true,
        bookingId: booking.id,
      },
      {
        status: 201,
      },
    );

    if (shouldSetCookie) {
      response.cookies.set(VISITOR_COOKIE_NAME, visitorSecret, {
        httpOnly: true,
        sameSite: "lax",
        maxAge: 60 * 60 * 24 * 30,
        path: "/",
      });
    }

    return response;
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json(
        {
          ok: false,
          error: getZodErrorMessage(error),
        },
        {
          status: 400,
        },
      );
    }

    if (error instanceof SyntaxError) {
      return NextResponse.json(
        {
          ok: false,
          error: "Некорректный формат запроса",
        },
        {
          status: 400,
        },
      );
    }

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
