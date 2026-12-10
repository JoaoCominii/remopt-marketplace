import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import app from '../app';
import sequelize from '../config/database';
import { runMigrations } from '../config/migrator';
import { Order, OrderItem, Product } from '../models';

/**
 * Testes de integração da rota `POST /orders` e `GET /orders`.
 *
 * Pré-requisito: PostgreSQL rodando (ex: via `docker compose up db -d`).
 * Cada teste limpa e recria os dados necessários em `beforeEach` para garantir
 * isolamento total (um teste nunca depende do estado deixado por outro).
 */
describe('Orders API (POST /orders & GET /orders)', () => {
  beforeAll(async () => {
    await sequelize.authenticate();
    await runMigrations();
  });

  beforeEach(async () => {
    // Limpa na ordem correta por causa das Foreign Keys
    await OrderItem.destroy({ where: {} });
    await Order.destroy({ where: {} });
    await Product.destroy({ where: {} });
  });

  afterAll(async () => {
    await sequelize.close();
  });

  it('deve realizar uma compra com sucesso e diminuir o estoque dos produtos', async () => {
    const p1 = await Product.create({ name: 'Café', priceCents: 2000, stock: 10 });
    const p2 = await Product.create({ name: 'Leite', priceCents: 1000, stock: 5 });

    const response = await request(app)
      .post('/orders')
      .send({
        items: [
          { productId: p1.id, quantity: 2 },
          { productId: p2.id, quantity: 1 },
        ],
      });

    expect(response.status).toBe(201);
    expect(response.body.totalCents).toBe(5000); // 2 * 2000 + 1 * 1000
    expect(response.body.total).toBe(50);
    expect(response.body.items).toHaveLength(2);

    // Verifica no banco se o estoque diminuiu exatamente pela quantidade comprada
    const updatedP1 = await Product.findByPk(p1.id);
    const updatedP2 = await Product.findByPk(p2.id);
    expect(updatedP1?.stock).toBe(8);
    expect(updatedP2?.stock).toBe(4);
  });

  it('deve recusar compra por falta de estoque sem alterar nada no banco (tudo ou nada)', async () => {
    const p1 = await Product.create({ name: 'Produto A', priceCents: 1500, stock: 5 });
    const p2 = await Product.create({ name: 'Produto B', priceCents: 3000, stock: 1 });

    // Produto A tem estoque, mas Produto B pede 2 (só tem 1)
    const response = await request(app)
      .post('/orders')
      .send({
        items: [
          { productId: p1.id, quantity: 2 },
          { productId: p2.id, quantity: 2 },
        ],
      });

    expect(response.status).toBe(409);
    expect(response.body.error).toContain('Produto B');

    // Nenhum pedido pode ter sido criado e nenhum estoque pode ter mudado
    const ordersCount = await Order.count();
    const unchangedP1 = await Product.findByPk(p1.id);
    const unchangedP2 = await Product.findByPk(p2.id);

    expect(ordersCount).toBe(0);
    expect(unchangedP1?.stock).toBe(5);
    expect(unchangedP2?.stock).toBe(1);
  });

  it('deve recusar compra com dados inválidos (carrinho vazio, quantidade <= 0, produto inexistente)', async () => {
    const p1 = await Product.create({ name: 'Produto Válido', priceCents: 500, stock: 10 });

    // Carrinho vazio
    const emptyRes = await request(app).post('/orders').send({ items: [] });
    expect(emptyRes.status).toBe(400);

    // Quantidade zero
    const zeroRes = await request(app)
      .post('/orders')
      .send({ items: [{ productId: p1.id, quantity: 0 }] });
    expect(zeroRes.status).toBe(400);

    // Quantidade negativa
    const negRes = await request(app)
      .post('/orders')
      .send({ items: [{ productId: p1.id, quantity: -3 }] });
    expect(negRes.status).toBe(400);

    // Produto inexistente
    const notFoundRes = await request(app)
      .post('/orders')
      .send({ items: [{ productId: 999999, quantity: 1 }] });
    expect(notFoundRes.status).toBe(404);

    expect(await Order.count()).toBe(0);
  });

  it('deve calcular valores monetários sem erro de arredondamento (0,10 + 0,20 = 0,30)', async () => {
    const bala = await Product.create({ name: 'Bala', priceCents: 10, stock: 10 });
    const pacoca = await Product.create({ name: 'Paçoca', priceCents: 20, stock: 10 });

    const response = await request(app)
      .post('/orders')
      .send({
        items: [
          { productId: bala.id, quantity: 1 },
          { productId: pacoca.id, quantity: 1 },
        ],
      });

    expect(response.status).toBe(201);
    expect(response.body.totalCents).toBe(30);
    expect(response.body.total).toBe(0.3);
  });

  it('não deve deixar estoque negativo quando duas compras simultâneas disputam a última unidade', async () => {
    const lastUnit = await Product.create({ name: 'Última Unidade', priceCents: 1000, stock: 1 });

    const [res1, res2] = await Promise.all([
      request(app).post('/orders').send({ items: [{ productId: lastUnit.id, quantity: 1 }] }),
      request(app).post('/orders').send({ items: [{ productId: lastUnit.id, quantity: 1 }] }),
    ]);

    const statuses = [res1.status, res2.status].sort();
    expect(statuses).toEqual([201, 409]);

    const finalProduct = await Product.findByPk(lastUnit.id);
    expect(finalProduct?.stock).toBe(0);
    expect(await Order.count()).toBe(1);
  });
});
