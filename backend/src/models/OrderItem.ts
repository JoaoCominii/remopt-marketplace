import { DataTypes, Model, Optional } from 'sequelize';
import sequelize from '../config/database';

/**
 * Atributos da tabela `order_items` (itens de uma compra).
 *
 * Por que salvar `unitPriceCents` aqui se já existe `priceCents` em `products`?
 * Porque o preço de um produto pode mudar no futuro, mas o histórico de uma
 * compra já realizada precisa preservar exatamente quanto o cliente pagou
 * naquele momento (snapshot do preço).
 */
export interface OrderItemAttributes {
  id: number;
  orderId: number;
  productId: number;
  quantity: number;
  unitPriceCents: number;
  createdAt?: Date;
  updatedAt?: Date;
}

export type OrderItemCreationAttributes = Optional<
  OrderItemAttributes,
  'id' | 'createdAt' | 'updatedAt'
>;

class OrderItem
  extends Model<OrderItemAttributes, OrderItemCreationAttributes>
  implements OrderItemAttributes
{
  declare id: number;
  declare orderId: number;
  declare productId: number;
  declare quantity: number;
  declare unitPriceCents: number;
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

OrderItem.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    orderId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: 'order_id',
    },
    productId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: 'product_id',
    },
    quantity: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        min: 1,
        isInt: true,
      },
    },
    unitPriceCents: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: 'unit_price_cents',
      validate: {
        min: 0,
        isInt: true,
      },
    },
  },
  {
    sequelize,
    tableName: 'order_items',
    underscored: true,
  }
);

export default OrderItem;
