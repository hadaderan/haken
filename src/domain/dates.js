// Dates as the app stores them. Pure: the date is passed in.

// YYYY-MM-DD in the device's local time zone. (In Israel, UTC+2/+3, a UTC date would change at 2–3 AM
// and count late-evening stickers on the wrong day.)
export function localIsoDate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}
