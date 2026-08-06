import { z } from "zod";

const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;

export const createBookingInputSchema = z.object({
  roomId: z.coerce.number().int().positive(),
  date: z.string().regex(dateRegex, "Некорректная дата"),
  start: z.string().regex(timeRegex, "Некорректное время начала"),
  end: z.string().regex(timeRegex, "Некорректное время окончания"),
  userName: z
    .string()
    .trim()
    .min(1, "Укажите имя")
    .max(80, "Имя слишком длинное"),
  title: z
    .string()
    .trim()
    .max(120, "Тема слишком длинная")
    .optional()
    .default(""),
});

export type CreateBookingInput = z.infer<typeof createBookingInputSchema>;

export function getZodErrorMessage(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Некорректные данные";
}
