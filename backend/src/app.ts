import express, { Request, Response } from 'express';
import cors from 'cors';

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
 * Usada pelo Docker, balanceadores de carga e monitoramento para verificar
 * se a aplicação está viva e respondendo.
 */
app.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({
    status: 'ok',
    timestamp: new Date().toISOString(),
  });
});

export default app;
