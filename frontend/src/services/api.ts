import { Product } from "@/types/product";

/**
 * URL base da API backend.
 * Em ambiente Docker ou produção, é injetada via variável NEXT_PUBLIC_API_URL.
 */
const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

/**
 * Busca a lista de produtos disponíveis no catálogo.
 * Lança erro caso a resposta HTTP não seja bem-sucedida.
 */
export async function fetchProducts(): Promise<Product[]> {
  const response = await fetch(`${API_BASE_URL}/products`, {
    // Evita cache estático para sempre exibir o estoque atualizado
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`Erro ao carregar produtos (status ${response.status}).`);
  }

  const data: Product[] | { products?: Product[] } = await response.json();

  // O backend retorna { products: [...] }; mantém fallback caso retorne array direto
  return Array.isArray(data) ? data : (data.products ?? []);
}
