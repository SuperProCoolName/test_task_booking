"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";

type RoomOption = {
  id: number;
  name: string;
};

type BookingFormProps = {
  rooms: RoomOption[];
  selectedDate: string;
  minDate: string;
  maxDate: string;
};

type PrefillDetail = {
  roomId: number;
  date: string;
  start: string;
  end: string;
};

export default function BookingForm({
  rooms,
  selectedDate,
  minDate,
  maxDate,
}: BookingFormProps) {
  const router = useRouter();

  const [form, setForm] = useState({
    roomId: rooms[0]?.id ? String(rooms[0].id) : "",
    date: selectedDate,
    start: "",
    end: "",
    userName: "",
    title: "",
  });

  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setForm((prev) => ({
      ...prev,
      date: selectedDate,
    }));
  }, [selectedDate]);

  useEffect(() => {
    function handlePrefill(event: Event) {
      const customEvent = event as CustomEvent<PrefillDetail>;

      if (!customEvent.detail) {
        return;
      }

      setForm((prev) => ({
        ...prev,
        roomId: String(customEvent.detail.roomId),
        date: customEvent.detail.date,
        start: customEvent.detail.start,
        end: customEvent.detail.end,
      }));
    }

    window.addEventListener("prefill-booking", handlePrefill);

    return () => {
      window.removeEventListener("prefill-booking", handlePrefill);
    };
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setInfo("");
    setLoading(true);

    try {
      const response = await fetch("/api/bookings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          roomId: Number(form.roomId),
          date: form.date,
          start: form.start,
          end: form.end,
          userName: form.userName,
          title: form.title,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "Не удалось создать бронь");
        return;
      }

      setInfo("Бронь создана");

      setForm((prev) => ({
        ...prev,
        start: "",
        end: "",
        title: "",
      }));

      router.push(`/?date=${encodeURIComponent(form.date)}`);
    } catch {
      setError("Ошибка сети. Попробуйте еще раз.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      {error ? <div className="alert error">{error}</div> : null}
      {info ? <div className="alert info">{info}</div> : null}

      <form onSubmit={handleSubmit} className="grid">
        <label>
          Комната
          <select
            name="roomId"
            value={form.roomId}
            onChange={(event) =>
              setForm((prev) => ({
                ...prev,
                roomId: event.target.value,
              }))
            }
            required
          >
            {rooms.map((room) => (
              <option key={room.id} value={room.id}>
                {room.name}
              </option>
            ))}
          </select>
        </label>

        <label>
          Дата
          <input
            type="date"
            name="date"
            value={form.date}
            min={minDate}
            max={maxDate}
            onChange={(event) =>
              setForm((prev) => ({
                ...prev,
                date: event.target.value,
              }))
            }
            required
          />
        </label>

        <label>
          Начало
          <input
            type="time"
            name="start"
            step={300}
            value={form.start}
            onChange={(event) =>
              setForm((prev) => ({
                ...prev,
                start: event.target.value,
              }))
            }
            required
          />
        </label>

        <label>
          Конец
          <input
            type="time"
            name="end"
            step={300}
            value={form.end}
            onChange={(event) =>
              setForm((prev) => ({
                ...prev,
                end: event.target.value,
              }))
            }
            required
          />
        </label>

        <label>
          Ваше имя
          <input
            type="text"
            name="userName"
            value={form.userName}
            maxLength={80}
            placeholder="Иван Петров"
            onChange={(event) =>
              setForm((prev) => ({
                ...prev,
                userName: event.target.value,
              }))
            }
            required
          />
        </label>

        <label>
          Тема встречи
          <input
            type="text"
            name="title"
            value={form.title}
            maxLength={120}
            placeholder="Обсуждение проекта"
            onChange={(event) =>
              setForm((prev) => ({
                ...prev,
                title: event.target.value,
              }))
            }
          />
        </label>

        <div className="form-actions">
          <button type="submit" className="primary" disabled={loading}>
            {loading ? "Бронируем..." : "Забронировать"}
          </button>
        </div>
      </form>
    </div>
  );
}
