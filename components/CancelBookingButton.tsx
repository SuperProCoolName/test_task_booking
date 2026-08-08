"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type CancelBookingButtonProps = {
  bookingId: number;
};

export default function CancelBookingButton({
  bookingId,
}: CancelBookingButtonProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState("");

  async function handleCancel() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`/api/bookings/${bookingId}/cancel`, {
        method: "POST",
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "Не удалось отменить бронь");
        setConfirming(false);
        return;
      }

      router.refresh();
    } catch {
      setError("Ошибка сети");
      setConfirming(false);
    } finally {
      setLoading(false);
    }
  }

  // Режим подтверждения
  if (confirming) {
    return (
      <div className="cancel-confirm">
        <span className="cancel-confirm-text">Отменить?</span>

        <button
          type="button"
          className="danger"
          onClick={handleCancel}
          disabled={loading}
        >
          {loading ? "..." : "Да"}
        </button>

        <button
          type="button"
          onClick={() => {
            setConfirming(false);
            setError("");
          }}
          disabled={loading}
        >
          Нет
        </button>

        {error ? <span className="cancel-error">{error}</span> : null}
      </div>
    );
  }

  // Обычный режим
  return (
    <div className="cancel-wrapper">
      <button
        type="button"
        className="danger"
        onClick={() => setConfirming(true)}
      >
        Отменить
      </button>

      {error ? <span className="cancel-error">{error}</span> : null}
    </div>
  );
}
