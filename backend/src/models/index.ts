import Product from './Product';
import Order from './Order';
import OrderItem from './OrderItem';

/**
 * Centraliza as associações entre os modelos do Sequelize.
 *
 * - Um pedido (Order) possui vários itens (OrderItem).
 * - Cada item pertence a um pedido (Order) e referencia um produto (Product).
 */
Order.hasMany(OrderItem, {
  foreignKey: 'orderId',
  as: 'items',
  onDelete: 'CASCADE',
});

OrderItem.belongsTo(Order, {
  foreignKey: 'orderId',
  as: 'order',
});

Product.hasMany(OrderItem, {
  foreignKey: 'productId',
  as: 'orderItems',
});

OrderItem.belongsTo(Product, {
  foreignKey: 'productId',
  as: 'product',
});

export { Product, Order, OrderItem };
