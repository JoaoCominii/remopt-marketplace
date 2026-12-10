import { DataTypes, QueryInterface } from 'sequelize';

/**
 * Migração inicial: cria as tabelas `products`, `orders` e `order_items`.
 *
 * Além das validações no código (Sequelize/Express), adiciona constraints
 * diretamente no PostgreSQL (CHECK constraints) como última linha de defesa
 * para garantir que `stock` nunca seja negativo e `quantity` seja sempre > 0.
 */
export async function up({ context: queryInterface }: { context: QueryInterface }): Promise<void> {
  // 1. Tabela de produtos
  await queryInterface.createTable('products', {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    name: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    price_cents: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    stock: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    created_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    updated_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  });

  // Garante no banco que estoque e preço nunca sejam negativos
  await queryInterface.sequelize.query(
    'ALTER TABLE products ADD CONSTRAINT chk_products_stock_non_negative CHECK (stock >= 0);'
  );
  await queryInterface.sequelize.query(
    'ALTER TABLE products ADD CONSTRAINT chk_products_price_non_negative CHECK (price_cents >= 0);'
  );

  // 2. Tabela de compras (orders)
  await queryInterface.createTable('orders', {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    total_cents: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    created_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    updated_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  });

  await queryInterface.sequelize.query(
    'ALTER TABLE orders ADD CONSTRAINT chk_orders_total_non_negative CHECK (total_cents >= 0);'
  );

  // 3. Tabela de itens da compra (order_items)
  await queryInterface.createTable('order_items', {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    order_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'orders',
        key: 'id',
      },
      onUpdate: 'CASCADE',
      onDelete: 'CASCADE',
    },
    product_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'products',
        key: 'id',
      },
      onUpdate: 'CASCADE',
      onDelete: 'RESTRICT', // Impede apagar um produto que já possui compras registradas
    },
    quantity: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    unit_price_cents: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    created_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    updated_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  });

  // Garante no banco que a quantidade de um item comprado seja sempre > 0
  await queryInterface.sequelize.query(
    'ALTER TABLE order_items ADD CONSTRAINT chk_order_items_quantity_positive CHECK (quantity > 0);'
  );
}

export async function down({ context: queryInterface }: { context: QueryInterface }): Promise<void> {
  await queryInterface.dropTable('order_items');
  await queryInterface.dropTable('orders');
  await queryInterface.dropTable('products');
}
