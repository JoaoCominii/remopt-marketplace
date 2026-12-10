import { Router } from 'express';
import { getOrders, postOrder } from '../controllers/orderController';

const router = Router();

// GET /orders -> lista histórico de compras
router.get('/', getOrders);

// POST /orders -> finaliza compra com transação tudo-ou-nada
router.post('/', postOrder);

export default router;
