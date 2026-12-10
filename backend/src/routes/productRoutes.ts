import { Router } from 'express';
import { getProducts } from '../controllers/productController';

const router = Router();

// GET /products -> lista produtos (com busca e paginação opcionais)
router.get('/', getProducts);

export default router;
