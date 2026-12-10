import { DataTypes, Model, Optional } from 'sequelize';
import sequelize from '../config/database';

/**
 * Atributos da tabela `orders` (compras finalizadas).
 *
 * `totalCents` é calculado exclusivamente no backend somando
 * `unitPriceCents * quantity` de cada item no momento da compra.
 */
export interface OrderAttributes {
  id: number;
  totalCents: number;
  createdAt?: Date;
  updatedAt?: Date;
}

export type OrderCreationAttributes = Optional<OrderAttributes, 'id' | 'createdAt' | 'updatedAt'>;

class Order extends Model<OrderAttributes, OrderCreationAttributes> implements OrderAttributes {
  declare id: number;
  declare totalCents: number;
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

Order.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    totalCents: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: 'total_cents',
      validate: {
        min: 0,
        isInt: true,
      },
    },
  },
  {
    sequelize,
    tableName: 'orders',
    underscored: true,
  }
);

export default Order;
