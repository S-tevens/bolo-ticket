// Fare rules shared by the kiosk (browser) and the API server, so both always compute the same fare.
// Pure and dependency-free: the server imports this file directly with Node's TypeScript support.

export interface FareClass {
  base: number;
  perKm: number;
}

export interface FareTable {
  classes: Record<string, FareClass>;
  childFactor: number;
}

export interface Fare {
  perAdult: number;
  perChild: number;
  total: number;
}

const roundTo5 = (n: number) => Math.max(5, Math.round(n / 5) * 5);

/** Demo fare from the fictional per-km formula. Children pay `childFactor` of the adult fare. */
export function computeFare(table: FareTable, cls: string, km: number, adults: number, children: number): Fare {
  const c = table.classes[cls] ?? table.classes.GEN;
  const perAdult = roundTo5(c.base + c.perKm * km);
  const perChild = roundTo5(perAdult * table.childFactor);
  return { perAdult, perChild, total: perAdult * adults + perChild * children };
}
