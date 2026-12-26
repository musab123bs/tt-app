/**
 * Date helpers for HTML date inputs.
 *
 * `<input type="date">` only accepts the `YYYY-MM-DD` value format. A full
 * ISO timestamp such as `1995-07-20T00:00:00.000Z` is rejected by the browser
 * and the field renders empty, which makes a saved date of birth look like it
 * was lost. These helpers convert between the stored `Date` and the value the
 * input expects, always in UTC so the calendar day never shifts.
 */

/** Formats a stored date as the `YYYY-MM-DD` string a date input expects. */
export function formatDateInput(value: Date | string | null | undefined): string | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString().slice(0, 10);
}

/**
 * Normalises any incoming date-of-birth value into the `YYYY-MM-DD` format.
 * Values that are already in that format are returned unchanged so the
 * calendar day is never shifted by a timezone conversion.
 */
export function normalizeDateInput(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  return formatDateInput(trimmed);
}
