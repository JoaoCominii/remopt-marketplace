import { Request, Response } from 'express';
import { AppError, createOrder, listOrders } from '../services/orderService';

/**
 * Controller responsável por `GET /orders` (histórico de compras).
 */
export async function getOrders(_req: Request, res: Response): Promise<void> {
  try {
    const orders = await listOrders();
    res.status(200).json({ orders });
  } catch (error) {
    console.error('[OrderController] Erro ao listar compras:', error);
    res.status(500).json({ error: 'Erro interno ao listar compras.' });
  }
}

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
