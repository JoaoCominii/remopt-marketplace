import { Router } from 'express';
import { getProducts, postProduct, putProduct } from '../controllers/productController';

const router = Router();

// GET /products -> lista produtos (com busca e paginação opcionais)
router.get('/', getProducts);

// POST /products -> cadastra novo produto
router.post('/', postProduct);

// PUT /products/:id -> atualiza produto existente
router.put('/:id', putProduct);

export default router;
