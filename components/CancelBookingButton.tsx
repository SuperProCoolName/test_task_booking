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

  async function handleCancel() {
    if (!window.confirm("Отменить бронь?")) {
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`/api/bookings/${bookingId}/cancel`, {
        method: "POST",
      });

      const data = await response.json();

      if (!response.ok) {
        alert(data.error || "Не удалось отменить бронь");
        return;
      }

      router.refresh();
    } catch {
      alert("Ошибка сети");
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      className="danger"
      onClick={handleCancel}
      disabled={loading}
    >
      {loading ? "Отмена..." : "Отменить"}
    </button>
  );
}
