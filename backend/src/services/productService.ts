import { Op, WhereOptions } from 'sequelize';
import { Product } from '../models';

export interface ListProductsParams {
  search?: string;
  page?: number;
  limit?: number;
}

export interface ProductDTO {
  id: number;
  name: string;
  priceCents: number;
  price: number;
  stock: number;
}

export interface ListProductsResult {
  products: ProductDTO[];
  pagination?: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

/**
 * Converte o model Product para o formato de resposta da API (DTO).
 * Retorna tanto `priceCents` (inteiro exato) quanto `price` (reais)
 * para facilitar o uso no frontend sem perder precisão.
 */
function toProductDTO(product: Product): ProductDTO {
  return {
    id: product.id,
    name: product.name,
    priceCents: product.priceCents,
    price: Number((product.priceCents / 100).toFixed(2)),
    stock: product.stock,
  };
}

/**
 * Lista produtos cadastrados com suporte opcional a busca por nome e paginação.
 */
export async function listProducts(params: ListProductsParams = {}): Promise<ListProductsResult> {
  const { search, page, limit } = params;

  const where: WhereOptions = {};
  if (search && search.trim().length > 0) {
    // Op.iLike faz busca case-insensitive nativa no PostgreSQL
    where.name = { [Op.iLike]: `%${search.trim()}%` };
  }

  // Se paginação foi solicitada, aplica limit/offset e retorna metadados
  if (page !== undefined && limit !== undefined) {
    const safePage = Math.max(1, page);
    const safeLimit = Math.min(100, Math.max(1, limit));
    const offset = (safePage - 1) * safeLimit;

    const { rows, count } = await Product.findAndCountAll({
      where,
      order: [['id', 'ASC']],
      limit: safeLimit,
      offset,
    });

    return {
      products: rows.map(toProductDTO),
      pagination: {
        total: count,
        page: safePage,
        limit: safeLimit,
        totalPages: Math.ceil(count / safeLimit),
      },
    };
  }

  // Sem paginação: retorna todos os produtos ordenados por ID
  const rows = await Product.findAll({
    where,
    order: [['id', 'ASC']],
  });

  return {
    products: rows.map(toProductDTO),
  };
}
