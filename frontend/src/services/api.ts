import { Product } from "@/types/product";

/**
 * URL base da API backend.
 * Em ambiente Docker ou produção, é injetada via variável NEXT_PUBLIC_API_URL.
 */
const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

/** Payload aceito pelo endpoint de finalização de compra. */
export interface CreateOrderPayload {
  items: Array<{ productId: number; quantity: number }>;
}

/** Item registrado no histórico com o preço praticado no momento da compra. */
export interface OrderItem {
  productId: number;
  productName: string;
  quantity: number;
  unitPriceCents: number;
  unitPrice: number;
  subtotalCents: number;
  subtotal: number;
}

/** Representação de um pedido retornado pelo endpoint de histórico. */
export interface Order {
  id: number;
  totalCents: number;
  total: number;
  createdAt: string;
  items: OrderItem[];
}

/** Campos usados para cadastrar ou atualizar um produto pela área administrativa. */
export interface ProductPayload {
  name: string;
  priceCents: number;
  stock: number;
}

/** Erro HTTP que preserva a mensagem de domínio retornada pela API. */
export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/** Lê a mensagem de erro da API e mantém um fallback para respostas inesperadas. */
async function getResponseError(response: Response): Promise<ApiError> {
  let message = `A solicitação falhou (status ${response.status}).`;

  try {
    const body: { error?: unknown; message?: unknown } = await response.json();
    if (typeof body.error === "string") message = body.error;
    else if (typeof body.message === "string") message = body.message;
  } catch {
    // Respostas sem JSON usam a mensagem padrão com o status HTTP.
  }

  return new ApiError(message, response.status);
}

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
    throw await getResponseError(response);
  }

  const data: Product[] | { products?: Product[] } = await response.json();

  // O backend retorna { products: [...] }; mantém fallback caso retorne array direto
  return Array.isArray(data) ? data : (data.products ?? []);
}

/** Cadastra um produto e retorna o registro criado pela API. */
export async function createProduct(payload: ProductPayload): Promise<Product> {
  const response = await fetch(`${API_BASE_URL}/products`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw await getResponseError(response);
  }

  return response.json();
}

/** Atualiza nome, preço e estoque de um produto existente. */
export async function updateProduct(
  productId: number,
  payload: ProductPayload
): Promise<Product> {
  const response = await fetch(`${API_BASE_URL}/products/${productId}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw await getResponseError(response);
  }

  return response.json();
}

/** Envia os itens do carrinho para a API e retorna o pedido criado. */
export async function createOrder(payload: CreateOrderPayload): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/orders`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw await getResponseError(response);
  }
}

/** Busca o histórico de compras mais recente primeiro. */
export async function fetchOrders(): Promise<Order[]> {
  const response = await fetch(`${API_BASE_URL}/orders`, {
    cache: "no-store",
  });

  if (!response.ok) {
    throw await getResponseError(response);
  }

  const data: { orders?: Order[] } | Order[] = await response.json();
  return Array.isArray(data) ? data : (data.orders ?? []);
}
