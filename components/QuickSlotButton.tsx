"use client";

import { useState } from "react";

type QuickSlotButtonProps = {
  roomId: number;
  selectedDate: string;
  minutes: number;
};

export default function QuickSlotButton({
  roomId,
  selectedDate,
  minutes,
}: QuickSlotButtonProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleClick() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        `/api/next-slot?roomId=${roomId}&date=${selectedDate}&minutes=${minutes}`,
      );

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "Не удалось найти свободный слот");
        return;
      }

      window.dispatchEvent(
        new CustomEvent("prefill-booking", {
          detail: {
            roomId,
            date: data.date,
            start: data.start,
            end: data.end,
          },
        }),
      );

      document.getElementById("booking-form")?.scrollIntoView({
        behavior: "smooth",
      });
    } catch {
      setError("Ошибка сети");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="quick-slot-wrapper">
      <button type="button" onClick={handleClick} disabled={loading}>
        {loading ? "..." : `${minutes} мин`}
      </button>
      {error ? <span className="quick-slot-error">{error}</span> : null}
    </div>
  );
}
