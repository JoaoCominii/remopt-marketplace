/**
 * Formata um valor numérico (ou string numérica) para moeda brasileira (BRL).
 * Exemplo: 199.9 -> "R$ 199,90"
 */
export function formatCurrencyBRL(value: number | string): string {
  const numericValue = typeof value === "string" ? Number(value) : value;

  if (Number.isNaN(numericValue)) {
    return "R$ 0,00";
  }

  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(numericValue);
}
