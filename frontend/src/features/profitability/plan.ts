export const example = {
  parts: 0, fuel: 0, services: 0,
  purchase: 150000, rate: 300, days: 240, loss: 15000,
  insurance: 6000, maintenance: 4000, tax: 700, other: 4300, variable: 0,
};

export function project(p: typeof example) {
  if (Object.values(p).some(n => !Number.isSafeInteger(n) || n < 0 || n > 1e9)
      || !p.purchase || p.days > 365 || p.loss > p.purchase) return null;
  const fixed = p.insurance + p.maintenance + p.tax + p.other + p.parts + p.fuel + p.services;
  const revenue = p.rate * p.days;
  const expenses = fixed + p.variable * p.days;
  const cash = revenue - expenses;
  const profit = cash - p.loss;
  const margin = p.rate - p.variable;
  const costs = fixed + p.loss;
  return {
    revenue, expenses, cash, profit, roi: profit / p.purchase,
    payback: cash > 0 ? p.purchase / cash : null,
    minRate: p.days ? Math.ceil(costs / p.days) + p.variable : null,
    minDays: !costs ? 0 : margin > 0 ? Math.ceil(costs / margin) : null,
  };
}
