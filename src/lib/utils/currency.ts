// Converts a peso amount (e.g. 1500.5) into integer centavos (150050)
export function pesosToCentavos(pesos: number): number {
  return Math.round(pesos * 100);
}

// Formats integer centavos as PHP currency, omitting .00 for whole pesos
export function formatPhpFromCentavos(centavos: number): string {
  const pesos = centavos / 100;
  const hasCentavos = centavos % 100 !== 0;
  return new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    minimumFractionDigits: hasCentavos ? 2 : 0,
    maximumFractionDigits: hasCentavos ? 2 : 0,
  }).format(pesos);
}
