import { Request, Response } from 'express';
import { AppError, createOrder } from '../services/orderService';

/**
 * Controller responsável por `POST /orders` (finalizar compra).
 * Recebe `{ items: [{ productId, quantity }] }` e delega a transação ao service.
 */
export async function postOrder(req: Request, res: Response): Promise<void> {
  try {
    const order = await createOrder(req.body?.items);
    res.status(201).json(order);
  } catch (error) {
    if (error instanceof AppError) {
      res.status(error.statusCode).json({ error: error.message });
      return;
    }

    console.error('[OrderController] Erro inesperado ao finalizar compra:', error);
    res.status(500).json({ error: 'Erro interno ao processar a compra.' });
  }
}
