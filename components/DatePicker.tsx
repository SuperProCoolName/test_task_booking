"use client";

import { useRouter } from "next/navigation";

type DatePickerProps = {
  selectedDate: string;
  minDate: string;
  maxDate: string;
};

export default function DatePicker({
  selectedDate,
  minDate,
  maxDate,
}: DatePickerProps) {
  const router = useRouter();

  function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
    const newDate = event.target.value;

    if (!newDate) {
      return;
    }

    // Переходим на новую дату без перезагрузки страницы
    router.push(`/?date=${encodeURIComponent(newDate)}`);
  }

  return (
    <div className="date-picker-field">
      <label htmlFor="date-picker">Дата</label>
      <input
        id="date-picker"
        type="date"
        value={selectedDate}
        min={minDate}
        max={maxDate}
        onChange={handleChange}
      />
    </div>
  );
}
