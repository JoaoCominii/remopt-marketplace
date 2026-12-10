import dotenv from 'dotenv';
import app from './app';

// Carrega variáveis de ambiente do arquivo .env (quando existir localmente)
dotenv.config();

const PORT = Number(process.env.PORT) || 3001;

/**
 * Ponto de entrada da aplicação.
 * Inicia o servidor HTTP na porta configurada.
 */
app.listen(PORT, () => {
  console.log(`[Backend] Servidor rodando em http://localhost:${PORT}`);
});
