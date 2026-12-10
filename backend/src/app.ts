import express, { Request, Response } from 'express';
import cors from 'cors';
import sequelize from './config/database';
import productRoutes from './routes/productRoutes';
import orderRoutes from './routes/orderRoutes';

/**
 * Cria e configura a instância do Express.
 *
 * Separar a criação do `app` (app.ts) da inicialização do servidor (server.ts)
 * é uma prática padrão da indústria porque permite importar o `app`
 * diretamente nos testes automatizados (ex: Supertest) sem precisar abrir
 * uma porta de rede real.
 */
const app = express();

// Permite requisições de outras origens (ex: frontend Next.js em localhost:3000)
app.use(cors());

// Faz o parse automático de payloads JSON no body das requisições
app.use(express.json());

/**
 * Rota de Health Check.
 * Executa `sequelize.authenticate()` para confirmar que não apenas a API
 * está no ar, mas que a conexão com o PostgreSQL também está saudável.
 */
app.get('/health', async (_req: Request, res: Response) => {
  try {
    await sequelize.authenticate();
    res.status(200).json({
      status: 'ok',
      database: 'connected',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('[Health] Falha ao conectar no banco de dados:', error);
    res.status(503).json({
      status: 'error',
      database: 'disconnected',
      timestamp: new Date().toISOString(),
    });
  }
});

// Rotas de domínio da aplicação
app.use('/products', productRoutes);
app.use('/orders', orderRoutes);

export default app;
