export function grossRevenue(
  rate: { value: number; low: number; high: number },
  days: number,
  occupancy: number,
) {
  const booked = days * occupancy / 100;
  return { booked, value: booked * rate.value, low: booked * rate.low, high: booked * rate.high };
}
