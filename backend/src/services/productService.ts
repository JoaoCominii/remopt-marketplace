import { Op, WhereOptions } from 'sequelize';
import { Product } from '../models';
import { AppError } from './orderService';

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

export interface UpsertProductInput {
  name?: unknown;
  priceCents?: unknown;
  price?: unknown;
  stock?: unknown;
}

/**
 * Converte `priceCents` ou `price` (em reais) para centavos inteiros válidos.
 * Usa `Math.round(price * 100)` para evitar imprecisões de ponto flutuante.
 */
function parsePriceCents(priceCents: unknown, price: unknown): number | undefined {
  if (priceCents !== undefined) {
    if (!Number.isInteger(priceCents) || (priceCents as number) < 0) {
      throw new AppError('priceCents deve ser um inteiro maior ou igual a zero.', 400);
    }
    return priceCents as number;
  }

  if (price !== undefined) {
    if (typeof price !== 'number' || Number.isNaN(price) || price < 0) {
      throw new AppError('price deve ser um número maior ou igual a zero.', 400);
    }
    return Math.round(price * 100);
  }

  return undefined;
}

/**
 * Cria um novo produto no catálogo.
 */
export async function createProduct(input: UpsertProductInput): Promise<ProductDTO> {
  if (typeof input.name !== 'string' || input.name.trim().length === 0) {
    throw new AppError('O nome do produto é obrigatório.', 400);
  }

  const parsedPriceCents = parsePriceCents(input.priceCents, input.price);
  if (parsedPriceCents === undefined) {
    throw new AppError('O preço do produto (priceCents ou price) é obrigatório.', 400);
  }

  const stock = input.stock ?? 0;
  if (!Number.isInteger(stock) || (stock as number) < 0) {
    throw new AppError('stock deve ser um número inteiro maior ou igual a zero.', 400);
  }

  const product = await Product.create({
    name: input.name.trim(),
    priceCents: parsedPriceCents,
    stock: stock as number,
  });

  return toProductDTO(product);
}

/**
 * Atualiza um produto existente pelo ID.
 */
export async function updateProduct(id: number, input: UpsertProductInput): Promise<ProductDTO> {
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError('ID de produto inválido.', 400);
  }

  const product = await Product.findByPk(id);
  if (!product) {
    throw new AppError(`Produto com ID ${id} não encontrado.`, 404);
  }

  const updates: { name?: string; priceCents?: number; stock?: number } = {};

  if (input.name !== undefined) {
    if (typeof input.name !== 'string' || input.name.trim().length === 0) {
      throw new AppError('O nome do produto não pode ser vazio.', 400);
    }
    updates.name = input.name.trim();
  }

  const parsedPriceCents = parsePriceCents(input.priceCents, input.price);
  if (parsedPriceCents !== undefined) {
    updates.priceCents = parsedPriceCents;
  }

  if (input.stock !== undefined) {
    if (!Number.isInteger(input.stock) || (input.stock as number) < 0) {
      throw new AppError('stock deve ser um número inteiro maior ou igual a zero.', 400);
    }
    updates.stock = input.stock as number;
  }

  await product.update(updates);
  return toProductDTO(product);
}
