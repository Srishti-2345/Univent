const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const parseDateRange = (startValue, endValue) => {
  const parseDate = (value) => {
    if (value === undefined) return null;
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      throw new Error("Dates must use YYYY-MM-DD format");
    }
    const date = new Date(`${value}T00:00:00.000Z`);
    if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
      throw new Error("A date filter is invalid");
    }
    return date;
  };

  const start = parseDate(startValue);
  const end = parseDate(endValue);
  if (start && end && start > end) {
    throw new Error("The start date must not be after the end date");
  }

  const range = {};
  if (start) range.$gte = start;
  if (end) {
    const endExclusive = new Date(end);
    endExclusive.setUTCDate(endExclusive.getUTCDate() + 1);
    range.$lt = endExclusive;
  }
  return Object.keys(range).length ? range : null;
};

export { escapeRegex, parseDateRange };
