import { Request, Response } from 'express';
import { AppError } from '../services/orderService';
import { createProduct, listProducts, updateProduct } from '../services/productService';

/**
 * Controller responsável por `GET /products`.
 *
 * Aceita query params opcionais:
 * - `search`: filtra produtos pelo nome (case-insensitive)
 * - `page` e `limit`: ativa paginação
 */
export async function getProducts(req: Request, res: Response): Promise<void> {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search : undefined;
    const page = req.query.page ? Number(req.query.page) : undefined;
    const limit = req.query.limit ? Number(req.query.limit) : undefined;

    const result = await listProducts({
      search,
      page: page && !Number.isNaN(page) ? page : undefined,
      limit: limit && !Number.isNaN(limit) ? limit : undefined,
    });

    res.status(200).json(result);
  } catch (error) {
    console.error('[ProductController] Erro ao listar produtos:', error);
    res.status(500).json({ error: 'Erro interno ao listar produtos.' });
  }
}

/**
 * Controller responsável por `POST /products`.
 */
export async function postProduct(req: Request, res: Response): Promise<void> {
  try {
    const product = await createProduct(req.body ?? {});
    res.status(201).json(product);
  } catch (error) {
    if (error instanceof AppError) {
      res.status(error.statusCode).json({ error: error.message });
      return;
    }
    console.error('[ProductController] Erro ao criar produto:', error);
    res.status(500).json({ error: 'Erro interno ao criar produto.' });
  }
}

/**
 * Controller responsável por `PUT /products/:id`.
 */
export async function putProduct(req: Request, res: Response): Promise<void> {
  try {
    const id = Number(req.params.id);
    const product = await updateProduct(id, req.body ?? {});
    res.status(200).json(product);
  } catch (error) {
    if (error instanceof AppError) {
      res.status(error.statusCode).json({ error: error.message });
      return;
    }
    console.error('[ProductController] Erro ao atualizar produto:', error);
    res.status(500).json({ error: 'Erro interno ao atualizar produto.' });
  }
}
