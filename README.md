# REMOPT Marketplace

Marketplace desenvolvido como teste técnico, com **Next.js, React, TypeScript e Material UI** no frontend, **Node.js, Express, Sequelize e PostgreSQL** no backend e **Docker Compose** para execução integrada.

## Acessos

- **Loja:** http://localhost:3000
- **Administração de produtos:** http://localhost:3000/admin
- **API:** http://localhost:3001
- **Health check:** http://localhost:3001/health

## Executar com Docker Compose

Na raiz do repositório, execute:

```bash
docker compose up --build
```

Aguarde os serviços iniciarem e abra a loja no navegador. Na inicialização, o backend aplica as migrações e executa um seeder idempotente com 12 produtos de exemplo, caso a tabela `products` esteja vazia.

Para encerrar os serviços, use `Ctrl+C` e, se necessário, `docker compose down`. Os dados do PostgreSQL ficam no volume `pgdata` e são mantidos entre reinicializações. **`docker compose down -v` remove esse volume e apaga os dados do banco.**

### Variáveis do banco

O Compose aceita estas variáveis, com os valores padrão abaixo:

| Variável | Padrão |
| --- | --- |
| `DB_USER` | `postgres` |
| `DB_PASS` | `postgres` |
| `DB_NAME` | `remopt_marketplace` |

O frontend usa `NEXT_PUBLIC_API_URL`, configurada pelo Compose como `http://localhost:3001` para que o navegador acesse a API no host.

## Funcionalidades do frontend

### Loja

- Catálogo carregado de `GET /products`, em cards com nome, preço em reais e estoque.
- Busca local de produtos pelo nome.
- Seletor de quantidade limitado ao estoque; produtos esgotados não podem ser adicionados.
- Carrinho com adição, ajuste e remoção de itens, subtotais e total.
- O estado do carrinho persiste no `localStorage` após atualizar a página. Os dados salvos são validados e quantidades limitadas ao estoque armazenado.
- Checkout por `POST /orders`. Durante o envio, os controles ficam desabilitados para evitar alterações ou pedidos duplicados. Em caso de sucesso, o carrinho é limpo, o estoque é atualizado e o histórico é recarregado; em caso de falha, os itens permanecem no carrinho e a mensagem da API é exibida.
- Histórico com data/hora, total, produtos, quantidades e preços registrados no momento da compra. O botão **Histórico** no cabeçalho rola até essa seção.

### Administração

A página `/admin` permite cadastrar produtos e editar nome, preço e estoque. O preço informado em reais é convertido para centavos antes do envio. Após salvar, a tabela administrativa é recarregada e a vitrine é notificada para atualizar o catálogo.

> **Atenção:** a administração e os endpoints de escrita não possuem autenticação/autorização. Esta implementação é para demonstração local; proteja as operações antes de disponibilizar o sistema em produção.

## Executar e gerenciar tudo com Docker

Não é necessário instalar Node.js, dependências do projeto ou PostgreSQL na máquina host. Na raiz do repositório, construa as imagens e inicie banco, backend e frontend:

```bash
docker compose up --build -d
```

Confira o estado dos serviços e acompanhe os logs, se necessário:

```bash
docker compose ps
docker compose logs -f
```

Acesse a loja em http://localhost:3000, a administração em http://localhost:3000/admin e a API em http://localhost:3001. Para encerrar os containers sem apagar os dados persistidos:

```bash
docker compose down
```

### Apagar todos os dados do banco para recomeçar os testes

Se quiser zerar o banco, inclusive produtos, pedidos e itens de pedidos, remova também o volume do PostgreSQL:

```bash
docker compose down -v
docker compose up --build -d
```

O primeiro comando apaga permanentemente o volume `pgdata`; o segundo recria os serviços e o banco vazio. Na inicialização, o backend aplica as migrações e insere novamente os 12 produtos de exemplo. **Use essa opção apenas quando puder perder todos os dados atuais.**

Para reconstruir após alterações no código, execute novamente `docker compose up --build -d`. A configuração da API do frontend já é fornecida pelo Compose via `NEXT_PUBLIC_API_URL`.

## Testes e validações

### Frontend

Na pasta `frontend`:

```bash
npm test
npm run lint
npm run build
```

`npm test` executa Jest e React Testing Library. Os testes cobrem produto esgotado, cálculo monetário em centavos, persistência do carrinho e fluxos de checkout bem-sucedido e com erro. Para executar os testes novamente ao salvar arquivos:

```bash
npm run test:watch
```

### Backend

Com o PostgreSQL disponível, na pasta `backend`:

```bash
npm install
npm test
npm run build
```

Os testes do backend cobrem compras bem-sucedidas, estoque insuficiente, validação de payload, precisão monetária e concorrência.

## API

### `GET /health`

Verifica a disponibilidade da API e a conexão com o banco.

### `GET /products`

Lista produtos. Aceita os parâmetros opcionais `search`, `page` e `limit`.

### `POST /products`

Cadastra um produto. Exemplo de corpo:

```json
{
  "name": "Produto de exemplo",
  "priceCents": 1500,
  "stock": 10
}
```

O backend também aceita `price` em reais no lugar de `priceCents`.

### `PUT /products/:id`

Atualiza campos do produto identificado pelo ID. Aceita `name`, `priceCents` ou `price` e `stock`.

### `POST /orders`

Finaliza uma compra. Exemplo de corpo:

```json
{
  "items": [
    { "productId": 1, "quantity": 2 }
  ]
}
```

O backend recalcula o preço, valida o estoque e registra o pedido atomicamente. Responde `201` em caso de sucesso; erros de validação, produto inexistente e estoque insuficiente usam, respectivamente, `400`, `404` e `409`.

### `GET /orders`

Lista o histórico de compras da mais recente para a mais antiga, com os preços unitários registrados na compra.

## Decisões técnicas

- Valores monetários são armazenados e calculados em centavos inteiros para evitar imprecisão de ponto flutuante.
- O backend usa transação e bloqueio das linhas de produto para validar e descontar estoque atomicamente.
- Os itens da compra guardam um snapshot do preço unitário para preservar o histórico mesmo após mudanças no catálogo.
- As tabelas são criadas por migrações Umzug; o seeder só popula `products` quando não há registros.
- O carrinho usa Context API e `localStorage`; a persistência não substitui a validação de estoque do servidor durante o checkout.
