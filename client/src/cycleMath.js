// Cycle length used for predictions.
// Fixed: the number of days entered.
// Variable: the usual length moved earlier or later by the days entered.
export function getEffectiveCycle({ cycleLength, cycleType, variationDirection, variationDays }) {
  const base = Number(cycleLength) || 28;

  let length = base;

  if (cycleType === "variable") {
    const days = Math.max(0, Math.min(15, Number(variationDays) || 0));
    length = variationDirection === "early" ? base - days : base + days;
  }

  return Math.min(60, Math.max(15, length));
}