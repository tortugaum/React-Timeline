const compareItems = (a, b) => {
  if (a.__startDay !== b.__startDay) {
    return a.__startDay - b.__startDay;
  }
  if (a.__endDay !== b.__endDay) {
    return a.__endDay - b.__endDay;
  }
  return (a.id ?? 0) - (b.id ?? 0);
};

export function assignLanes(items) {
  console.log(items);
  const sortedItems = [...(items || [])].sort(compareItems);
  const laneEndDays = [];
  const itemsWithLanes = [];

  for (const item of sortedItems) {
    const availableLaneIndex = laneEndDays.findIndex(
      (lastDayInLane) => lastDayInLane < item.__startDay
    );

    const laneIndex =
      availableLaneIndex === -1 ? laneEndDays.length : availableLaneIndex;

    laneEndDays[laneIndex] = item.__endDay;
    itemsWithLanes.push({ ...item, laneIndex });
  }

  return { items: itemsWithLanes, laneCount: laneEndDays.length };
}
