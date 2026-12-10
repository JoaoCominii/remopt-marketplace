import { Transaction } from 'sequelize';
import sequelize from '../config/database';
import { Order, OrderItem, Product } from '../models';

/**
 * Erro de domínio com status HTTP explícito.
 * Permite que o service sinalize 400 (dados inválidos), 404 (não encontrado)
 * ou 409 (conflito de estoque) sem acoplar o service ao Express.
 */
export class AppError extends Error {
  public readonly statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
    this.name = 'AppError';
  }
}

export interface CreateOrderItemInput {
  productId: number;
  quantity: number;
}

export interface OrderItemDTO {
  productId: number;
  productName: string;
  quantity: number;
  unitPriceCents: number;
  unitPrice: number;
  subtotalCents: number;
  subtotal: number;
}

export interface OrderDTO {
  id: number;
  totalCents: number;
  total: number;
  createdAt: Date;
  items: OrderItemDTO[];
}

/**
 * Valida e consolida os itens do pedido.
 * Se o mesmo `productId` vier repetido no array, somamos as quantidades
 * para garantir que a checagem de estoque considere o total real pedido.
 */
function normalizeAndValidateItems(rawItems: unknown): Map<number, number> {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    throw new AppError('O carrinho não pode estar vazio.', 400);
  }

  const consolidated = new Map<number, number>();

  for (const item of rawItems) {
    if (!item || typeof item !== 'object') {
      throw new AppError('Formato de item inválido.', 400);
    }

    const { productId, quantity } = item as { productId: unknown; quantity: unknown };

    if (!Number.isInteger(productId) || (productId as number) <= 0) {
      throw new AppError('productId deve ser um número inteiro positivo.', 400);
    }

    if (!Number.isInteger(quantity) || (quantity as number) <= 0) {
      throw new AppError('A quantidade de cada item deve ser um inteiro maior que zero.', 400);
    }

    const pid = productId as number;
    const qty = quantity as number;
    consolidated.set(pid, (consolidated.get(pid) ?? 0) + qty);
  }

  return consolidated;
}

/**
 * Cria uma nova compra seguindo a regra "tudo ou nada":
 * 1. Valida o payload.
 * 2. Abre uma transação no PostgreSQL.
 * 3. Faz LOCK.UPDATE nas linhas dos produtos ordenados por ID (evita deadlock e race condition).
 * 4. Confere existência e estoque de todos os itens.
 * 5. Calcula preços e total exclusivamente no backend (em centavos inteiros).
 * 6. Registra `orders`, `order_items` e decrementa `products.stock`.
 *
 * Se qualquer etapa falhar, o Sequelize faz ROLLBACK automático da transação.
 */
export async function createOrder(rawItems: unknown): Promise<OrderDTO> {
  const itemMap = normalizeAndValidateItems(rawItems);
  // Ordenar os IDs garante que transações concorrentes adquiram locks na mesma ordem, evitando deadlocks
  const productIds = Array.from(itemMap.keys()).sort((a, b) => a - b);

  return sequelize.transaction(async (transaction: Transaction) => {
    // SELECT ... FOR UPDATE: trava as linhas até o fim da transação
    const products = await Product.findAll({
      where: { id: productIds },
      order: [['id', 'ASC']],
      lock: Transaction.LOCK.UPDATE,
      transaction,
    });

    const productById = new Map<number, Product>(products.map((p) => [p.id, p]));

    // 1. Verifica se todos os produtos existem e têm estoque suficiente
    let totalCents = 0;
    const preparedItems: Array<{
      product: Product;
      quantity: number;
      unitPriceCents: number;
      subtotalCents: number;
    }> = [];

    for (const productId of productIds) {
      const product = productById.get(productId);
      const quantity = itemMap.get(productId)!;

      if (!product) {
        throw new AppError(`Produto com ID ${productId} não encontrado.`, 404);
      }

      if (product.stock < quantity) {
        throw new AppError(
          `Estoque insuficiente para o produto "${product.name}". Disponível: ${product.stock}, solicitado: ${quantity}.`,
          409
        );
      }
      // Calculo do preço exclusivamente no backend
      const unitPriceCents = product.priceCents;
      const subtotalCents = unitPriceCents * quantity;
      totalCents += subtotalCents;

      preparedItems.push({
        product,
        quantity,
        unitPriceCents,
        subtotalCents,
      });
    }

    // 2. Cria o registro da compra
    const order = await Order.create(
      { totalCents },
      { transaction }
    );

    // 3. Cria os itens da compra e decrementa o estoque de cada produto
    const orderItemsPayload = preparedItems.map((item) => ({
      orderId: order.id,
      productId: item.product.id,
      quantity: item.quantity,
      unitPriceCents: item.unitPriceCents,
    }));

    await OrderItem.bulkCreate(orderItemsPayload, { transaction });

    for (const item of preparedItems) {
      await item.product.update(
        { stock: item.product.stock - item.quantity },
        { transaction }
      );
    }

    return {
      id: order.id,
      totalCents: order.totalCents,
      total: Number((order.totalCents / 100).toFixed(2)),
      createdAt: order.createdAt,
      items: preparedItems.map((item) => ({
        productId: item.product.id,
        productName: item.product.name,
        quantity: item.quantity,
        unitPriceCents: item.unitPriceCents,
        unitPrice: Number((item.unitPriceCents / 100).toFixed(2)),
        subtotalCents: item.subtotalCents,
        subtotal: Number((item.subtotalCents / 100).toFixed(2)),
      })),
    };
  });
}

/**
 * Lista todas as compras realizadas, ordenadas da mais recente para a mais antiga.
 *
 * Usa `unitPriceCents` gravado em `order_items` (snapshot do momento da compra)
 * e faz eager loading (`include`) dos itens e do nome do produto.
 */
export async function listOrders(): Promise<OrderDTO[]> {
  const orders = await Order.findAll({
    order: [['createdAt', 'DESC']],
    include: [
      {
        model: OrderItem,
        as: 'items',
        include: [
          {
            model: Product,
            as: 'product',
            attributes: ['id', 'name'],
          },
        ],
      },
    ],
  });

  return orders.map((order) => {
    const rawItems = (order.get('items') as Array<OrderItem & { product?: Product }>) || [];

    return {
      id: order.id,
      totalCents: order.totalCents,
      total: Number((order.totalCents / 100).toFixed(2)),
      createdAt: order.createdAt,
      items: rawItems.map((item) => {
        const subtotalCents = item.unitPriceCents * item.quantity;
        return {
          productId: item.productId,
          productName: item.product?.name ?? `Produto #${item.productId}`,
          quantity: item.quantity,
          unitPriceCents: item.unitPriceCents,
          unitPrice: Number((item.unitPriceCents / 100).toFixed(2)),
          subtotalCents,
          subtotal: Number((subtotalCents / 100).toFixed(2)),
        };
      }),
    };
  });
}
