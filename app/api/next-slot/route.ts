import { NextRequest, NextResponse } from "next/server";
import { findNextSlot, isBookingError } from "@/lib/bookings";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const url = new URL(request.url);

    const roomId = Number(url.searchParams.get("roomId") ?? "");
    const date = url.searchParams.get("date") ?? undefined;
    const minutes = Number(url.searchParams.get("minutes") ?? "30");

    const slot = await findNextSlot(roomId, date, minutes);

    return NextResponse.json(slot);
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
