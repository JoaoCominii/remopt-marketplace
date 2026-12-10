import { Router } from 'express';
import { postOrder } from '../controllers/orderController';

const router = Router();

// POST /orders -> finaliza compra com transação tudo-ou-nada
router.post('/', postOrder);

export default router;
