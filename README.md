# REMOPT Marketplace — Teste Técnico

Pequeno mercado online desenvolvido com **Node.js + TypeScript + Express + Sequelize + PostgreSQL** no backend, **Next.js + React + TypeScript + MUI** no frontend e **Docker Compose** para orquestração.

## Endereços

- **Frontend (Tela):** `http://localhost:3000` *(em construção)*
- **Backend (API):** `http://localhost:3001`
- **Health Check:** `GET http://localhost:3001/health`

## Como rodar o projeto

Na raiz do repositório, execute:

```bash
docker compose up --build
```

Na primeira subida, o backend executa automaticamente as migrações (`Umzug`) e o seeder idempotente com 12 produtos de exemplo (incluindo produto esgotado).

## Como rodar os testes (Backend)

Com o banco PostgreSQL rodando (por exemplo, via Docker):

```bash
docker compose up db -d
cd backend
npm test
```

Os testes cobrem:
- Compra com sucesso reduzindo o estoque
- Compra recusada por falta de estoque sem alterar nada no banco (tudo ou nada)
- Validação de dados inválidos (carrinho vazio, quantidade `<= 0`, produto inexistente)
- Precisão financeira sem erro de ponto flutuante (`0,10 + 0,20 = 0,30`)
- Concorrência (duas compras simultâneas disputando a última unidade)

## Rotas da API

### `GET /health`
Verifica se a API e o banco PostgreSQL estão saudáveis.
- **Resposta `200 OK`:** `{ "status": "ok", "database": "connected", "timestamp": "..." }`

### `GET /products`
Lista os produtos cadastrados.
- **Query params opcionais:** `search` (busca por nome *case-insensitive*), `page` e `limit` (paginação).
- **Resposta `200 OK`:**
```json
{
  "products": [
    { "id": 1, "name": "Café Especial Torrado 250g", "priceCents": 2890, "price": 28.9, "stock": 15 }
  ]
}
```

### `POST /products`
Cadastra um novo produto.
- **Body:** `{ "name": "Produto", "priceCents": 1500, "stock": 10 }` (aceita `priceCents` ou `price`).
- **Resposta `201 Created`:** retorna o produto criado.

### `PUT /products/:id`
Atualiza um produto existente.
- **Body:** `{ "name": "...", "priceCents": 1990, "stock": 5 }` (campos parciais).
- **Resposta `200 OK`:** retorna o produto atualizado (ou `404` se não existir).

### `POST /orders`
Finaliza uma compra (regra tudo ou nada).
- **Body:**
```json
{
  "items": [
    { "productId": 1, "quantity": 2 }
  ]
}
```
- **Resposta `201 Created`:** retorna a compra registrada com `id`, `totalCents`, `total`, `createdAt` e `items`.
- **Erros:** `400` (dados inválidos/carrinho vazio), `404` (produto não encontrado), `409` (estoque insuficiente).

### `GET /orders`
Lista o histórico de compras da mais recente para a mais antiga.
- **Resposta `200 OK`:** `{ "orders": [ ... ] }`

## Decisões Técnicas

- **Valores monetários em centavos inteiros (`priceCents`, `totalCents`):** evita erros de arredondamento de ponto flutuante (ex: `0.1 + 0.2 !== 0.3`).
- **Transação atômica + `LOCK.UPDATE`:** em `POST /orders`, as linhas dos produtos são travadas com `SELECT ... FOR UPDATE` ordenadas por `id` (prevenindo *race conditions* e *deadlocks*). Se qualquer item falhar, ocorre rollback completo.
- **Snapshot de preço em `order_items`:** `unit_price_cents` é gravado no momento da compra para preservar o histórico mesmo se o preço do produto mudar depois.
- **Migrações com Umzug:** garante criação idempotente das tabelas e constraints (`CHECK stock >= 0`, `CHECK quantity > 0`) na subida do container.
