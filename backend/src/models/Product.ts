import { DataTypes, Model, Optional } from 'sequelize';
import sequelize from '../config/database';

/**
 * Atributos da tabela `products`.
 *
 * IMPORTANTE Regras de negócio:
 * Armazenado o preço em centavos (`priceCents` -> `price_cents` no banco) como
 * número INTEIRO em vez de FLOAT/DOUBLE.
 * Por quê? Em ponto flutuante (IEEE 754), `0.1 + 0.2 === 0.30000000000000004`.
 * Trabalhando com centavos inteiros (`10 + 20 === 30`), elimina 100% dos
 * erros de arredondamento financeiro.
 */
export interface ProductAttributes {
  id: number;
  name: string;
  priceCents: number;
  stock: number;
  createdAt?: Date;
  updatedAt?: Date;
}

export type ProductCreationAttributes = Optional<ProductAttributes, 'id' | 'createdAt' | 'updatedAt'>;

class Product extends Model<ProductAttributes, ProductCreationAttributes> implements ProductAttributes {
  public id!: number;
  public name!: string;
  public priceCents!: number;
  public stock!: number;
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;
}

Product.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    name: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    priceCents: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: 'price_cents',
      validate: {
        min: 0,
        isInt: true,
      },
    },
    stock: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
      validate: {
        min: 0,
        isInt: true,
      },
    },
  },
  {
    sequelize,
    tableName: 'products',
    underscored: true, // Mapeia camelCase (createdAt) para snake_case (created_at)
  }
);

export default Product;
