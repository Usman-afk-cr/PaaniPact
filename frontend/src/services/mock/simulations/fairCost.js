/**
 * FairCost – DEMO DATA (frontend calculation).
 * Formula from the PaaniPact proposal:
 *   farmer's share = (their hours ÷ total hours) × total cost
 *
 * The report component only displays { components, totalCost, totalHours, costPerHour, lines },
 * so a backend-generated report can replace this without UI changes.
 */
const money = (value) => Math.round(value * 100) / 100;

export function calculateFairCost({ components, usage }) {
  const totalCost = money(components.reduce((sum, c) => sum + Number(c.amount || 0), 0));
  const byFarmer = new Map();
  usage.forEach((u) => {
    const prev = byFarmer.get(u.farmerId) ?? { farmerId: u.farmerId, name: u.farmerName ?? u.name, hours: 0 };
    prev.hours += Number(u.hours || 0);
    byFarmer.set(u.farmerId, prev);
  });
  const totalHours = [...byFarmer.values()].reduce((sum, l) => sum + l.hours, 0);
  const lines = [...byFarmer.values()].map((line) => ({
    ...line,
    sharePct: totalHours ? money((line.hours / totalHours) * 100) : 0,
    amount: totalHours ? money((line.hours / totalHours) * totalCost) : 0,
  }));
  return {
    isDemo: true,
    components: components.map((c) => ({ label: c.label, amount: Number(c.amount) })),
    totalCost,
    totalHours,
    costPerHour: totalHours ? money(totalCost / totalHours) : 0,
    lines,
    formula: "Farmer's share = (their hours ÷ total hours) × total cost",
  };
}
