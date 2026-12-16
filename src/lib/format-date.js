const dateFormatter = new Intl.DateTimeFormat(
  "en-GB",
  {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }
);

export function formatDate(value) {
  return dateFormatter.format(
    new Date(value)
  );
}