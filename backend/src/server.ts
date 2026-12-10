import dotenv from 'dotenv';
import app from './app';
import sequelize from './config/database';
import { runMigrations } from './config/migrator';
import { seedProducts } from './seeders/seedProducts';
// Importa os modelos para garantir que as associações sejam registradas na inicialização
import './models';

// Carrega variáveis de ambiente do arquivo .env (quando existir localmente)
dotenv.config();

const PORT = Number(process.env.PORT) || 3001;

/**
 * Inicializa a conexão com o banco de dados, executa migrações pendentes
 * e sobe o servidor HTTP.
 */
async function startServer(): Promise<void> {
  try {
    await sequelize.authenticate();
    console.log('[Database] Conexão com PostgreSQL estabelecida com sucesso.');

    await runMigrations();
    await seedProducts();

    app.listen(PORT, () => {
      console.log(`[Backend] Servidor rodando em http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('[Startup] Falha ao iniciar o servidor:', error);
    process.exit(1);
  }
}

startServer();
