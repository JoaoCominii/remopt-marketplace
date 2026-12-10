import { Umzug, SequelizeStorage } from 'umzug';
import sequelize from './database';
import * as createTablesMigration from '../migrations/001-create-tables';

/**
 * Configura o Umzug (executor oficial de migrações do Sequelize).
 *
 * Por que usar Umzug em vez de `sequelize.sync()`?
 * - `sync()` é prático para protótipos, mas perigoso em produção e difícil de versionar.
 * - Com migrações explícitas via Umzug, o Sequelize registra na tabela `SequelizeMeta`
 *   quais migrações já rodaram, garantindo execução idempotente e automática na subida.
 */
const migrator = new Umzug({
  migrations: [
    {
      name: '001-create-tables',
      up: createTablesMigration.up,
      down: createTablesMigration.down,
    },
  ],
  context: sequelize.getQueryInterface(),
  storage: new SequelizeStorage({ sequelize }),
  logger: console,
});

export async function runMigrations(): Promise<void> {
  const executed = await migrator.up();
  if (executed.length > 0) {
    console.log(
      `[Migrations] ${executed.length} migração(ões) aplicada(s):`,
      executed.map((m) => m.name)
    );
  } else {
    console.log('[Migrations] Banco já está atualizado.');
  }
}

export default migrator;
