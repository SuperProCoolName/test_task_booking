import { cookies } from "next/headers";
import BookingForm from "@/components/BookingForm";
import CancelBookingButton from "@/components/CancelBookingButton";
import DatePicker from "@/components/DatePicker";
import QuickSlotButton from "@/components/QuickSlotButton";
import { getRoomsScheduleForDate } from "@/lib/bookings";
import { VISITOR_COOKIE_NAME } from "@/lib/config";
import {
  formatOfficeTime,
  maxBookingDateISO,
  todayOfficeISO,
} from "@/lib/time";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type HomePageProps = {
  searchParams: Promise<{
    date?: string;
  }>;
};

export default async function HomePage({ searchParams }: HomePageProps) {
  const params = await searchParams;
  const cookieStore = await cookies();

  const visitorSecret = cookieStore.get(VISITOR_COOKIE_NAME)?.value;

  const { date: selectedDate, rooms } = await getRoomsScheduleForDate(
    params.date,
  );

  const minDate = todayOfficeISO();
  const maxDate = maxBookingDateISO();

  return (
    <main className="page">
      <header className="header">
        <h1>Переговорки</h1>
        <p>Выберите комнату и время или используйте быстрый слот.</p>
      </header>

      <section className="toolbar">
        <div className="date-picker">
          <DatePicker
            selectedDate={selectedDate}
            minDate={minDate}
            maxDate={maxDate}
          />
        </div>
      </section>

      {/* Собираем все брони пользователя */}
      {(() => {
        const myBookings = rooms
          .flatMap((room) =>
            room.bookings
              .filter((booking) => booking.userSecret === visitorSecret)
              .map((booking) => ({
                ...booking,
                roomName: room.name,
              })),
          )
          .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());

        if (myBookings.length === 0) return null;

        return (
          <section className="my-bookings">
            <h2>Мои брони</h2>
            <ul>
              {myBookings.map((booking) => (
                <li key={booking.id} className="my-booking-item">
                  <div className="my-booking-info">
                    <strong>{booking.roomName}</strong>
                    <span>
                      {formatOfficeTime(booking.startsAt)}–
                      {formatOfficeTime(booking.endsAt)}
                    </span>
                  </div>
                  <CancelBookingButton bookingId={booking.id} />
                </li>
              ))}
            </ul>
          </section>
        );
      })()}

      <section className="rooms">
        {rooms.map((room) => (
          <article key={room.id} className="room">
            <img className="room-photo" src={room.photoUrl} alt={room.name} />

            <div className="room-content">
              <div className="room-header">
                <h2>{room.name}</h2>

                <div className="room-status">
                  {room.isBusyNow && room.busyUntil ? (
                    <span className="status-badge status-busy">
                      Занято до {formatOfficeTime(room.busyUntil)}
                    </span>
                  ) : (
                    <span className="status-badge status-free">Свободно</span>
                  )}
                </div>
              </div>

              <div className="quick">
                <QuickSlotButton
                  roomId={room.id}
                  selectedDate={selectedDate}
                  minutes={15}
                />
                <QuickSlotButton
                  roomId={room.id}
                  selectedDate={selectedDate}
                  minutes={30}
                />
                <QuickSlotButton
                  roomId={room.id}
                  selectedDate={selectedDate}
                  minutes={60}
                />
              </div>

              <h3>Расписание</h3>

              <ul className="schedule">
                {room.bookings.length === 0 ? (
                  <li className="empty">Свободно</li>
                ) : null}

                {room.bookings.map((booking) => {
                  const isMine = Boolean(
                    visitorSecret && booking.userSecret === visitorSecret,
                  );

                  const slotClasses = [
                    "slot",
                    isMine ? "mine" : "",
                    booking.isHappeningNow ? "happening-now" : "",
                  ]
                    .filter(Boolean)
                    .join(" ");

                  return (
                    <li key={booking.id} className={slotClasses}>
                      <div className="slot-time">
                        {formatOfficeTime(booking.startsAt)}–
                        {formatOfficeTime(booking.endsAt)}
                        {booking.isHappeningNow ? (
                          <span className="now-indicator">Сейчас</span>
                        ) : null}
                      </div>

                      <div className="slot-title">
                        {booking.userName}
                        {booking.title ? ` · ${booking.title}` : ""}
                      </div>

                      {isMine ? (
                        <CancelBookingButton bookingId={booking.id} />
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            </div>
          </article>
        ))}
      </section>

      <section className="form-card" id="booking-form">
        <h2>Новая бронь</h2>

        <BookingForm
          rooms={rooms.map((room) => ({
            id: room.id,
            name: room.name,
          }))}
          selectedDate={selectedDate}
          minDate={minDate}
          maxDate={maxDate}
        />
      </section>
    </main>
  );
}
