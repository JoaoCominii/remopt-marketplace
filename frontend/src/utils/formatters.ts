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

/**
 * Obtém o preço em centavos, priorizando o valor inteiro fornecido pela API.
 * O fallback mantém compatibilidade com respostas que tragam apenas `price`.
 */
export function getPriceCents(price: number | string, priceCents?: number): number {
  if (Number.isSafeInteger(priceCents) && (priceCents as number) >= 0) {
    return priceCents as number;
  }

  const numericPrice = typeof price === "string" ? Number(price) : price;
  if (!Number.isFinite(numericPrice) || numericPrice < 0) {
    return 0;
  }

  return Math.round(numericPrice * 100);
}

/** Formata um valor inteiro em centavos como moeda brasileira. */
export function formatCentsBRL(cents: number): string {
  return formatCurrencyBRL(cents / 100);
}
