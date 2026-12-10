import { Sequelize } from 'sequelize';
import dotenv from 'dotenv';

dotenv.config();

/**
 * Instância central do Sequelize para conexão com o PostgreSQL.
 *
 * Aceita DATABASE_URL (comum em ambientes cloud/Heroku/Render) ou
 * variáveis individuais (padrão no nosso docker-compose.yml e .env).
 */
const databaseUrl = process.env.DATABASE_URL;

const sequelize = databaseUrl
  ? new Sequelize(databaseUrl, {
      dialect: 'postgres',
      logging: false,
    })
  : new Sequelize(
      process.env.DB_NAME || 'remopt_marketplace',
      process.env.DB_USER || 'postgres',
      process.env.DB_PASS || 'postgres',
      {
        host: process.env.DB_HOST || 'localhost',
        port: Number(process.env.DB_PORT) || 5432,
        dialect: 'postgres',
        // Desativa logs SQL verbosos no console (em produção evita poluir stdout)
        logging: false,
      }
    );

export default sequelize;
