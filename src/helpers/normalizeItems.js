const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

const parseUtcDate = (dateStr) => {
  return new Date(`${dateStr}T00:00:00Z`);
};

const getDayNumber = (date) => {
  return Math.floor(date.getTime() / MILLISECONDS_PER_DAY);
};

export const normalizeItems = (items) => {
  if (!items) {
    console.warn(
      "Input 'items' is null or undefined. Returning an empty array."
    );
    return [];
  }

  return items
    .filter((item) => {
      if (!item || !item.id || !item.start || !item.end) {
        console.warn('Skipping item: missing required properties', item);
        return false;
      }

      const startDate = parseUtcDate(item.start);
      const endDate = parseUtcDate(item.end);

      if (
        Number.isNaN(startDate.getTime()) ||
        Number.isNaN(endDate.getTime())
      ) {
        console.warn(`Skipping item ${item.id}: invalid date(s)`, item);
        return false;
      }

      if (endDate < startDate) {
        console.warn(
          `Skipping item ${item.id}: end date is before start date`,
          item
        );
        return false;
      }

      return true;
    })
    .map((item) => {
      const startDate = parseUtcDate(item.start);
      const endDate = parseUtcDate(item.end);

      return {
        ...item,
        __startDate: startDate,
        __endDate: endDate,
        __startDay: getDayNumber(startDate),
        __endDay: getDayNumber(endDate),
      };
    });
};
