import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['src/tests/**/*.test.ts'],
    // Executa arquivos de teste sequencialmente para evitar conflitos no banco de dados
    fileParallelism: false,
  },
});
