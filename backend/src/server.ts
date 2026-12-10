import dotenv from 'dotenv';
import app from './app';
import sequelize from './config/database';

// Carrega variáveis de ambiente do arquivo .env (quando existir localmente)
dotenv.config();

const PORT = Number(process.env.PORT) || 3001;

/**
 * Inicializa a conexão com o banco de dados e sobe o servidor HTTP.
 *
 * Se a conexão com o PostgreSQL falhar na subida, encerramos o processo com
 * código 1 (fail-fast) para que o Docker / orquestrador saiba que houve erro
 * e possa reiniciar o container corretamente.
 */
async function startServer(): Promise<void> {
  try {
    await sequelize.authenticate();
    console.log('[Database] Conexão com PostgreSQL estabelecida com sucesso.');

    app.listen(PORT, () => {
      console.log(`[Backend] Servidor rodando em http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('[Startup] Não foi possível conectar ao banco de dados:', error);
    process.exit(1);
  }
}

startServer();
