/**
 * El CPC se guarda siempre en dólares. `perUsd` son los euros que compra un
 * dólar; sin tipo de cambio (null) se muestra en dólares.
 */
export function formatCpc(
  usd: number | null | undefined,
  perUsd: number | null,
): string {
  if (usd == null) return "-";
  if (perUsd == null) return `$${usd.toFixed(2)}`;
  return `${(Math.round(usd * perUsd * 100) / 100).toFixed(2).replace(".", ",")} €`;
}

export function cpcHelpText(perUsd: number | null): string {
  return perUsd == null
    ? "Coste por clic en USD."
    : "Coste por clic en euros, convertido desde USD al último tipo de referencia del BCE.";
}
